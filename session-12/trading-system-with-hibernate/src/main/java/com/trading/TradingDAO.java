package com.trading;

import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.*;
import org.hibernate.*;
import org.hibernate.stat.Statistics;
import java.math.*;
import java.time.*;
import java.util.*;
import java.util.function.Function;

public class TradingDAO {
    private final SessionFactory sf;
    public TradingDAO(SessionFactory sf) { this.sf=sf; }

    public <T> T transaction(Function<Session,T> work) {
        try (Session session=sf.openSession()) {
            Transaction tx=session.beginTransaction();
            try {
                T result=work.apply(session);
                tx.commit();
                return result;
            } catch (RuntimeException e) {
                try { if (tx.isActive()) tx.rollback(); }
                catch (RuntimeException rollback) { e.addSuppressed(rollback); }
                throw e;
            }
        }
    }
    public Long createAccount(TradingAccount a) {
        return transaction(s -> {s.persist(a); return a.id;});
    }
    public TradingAccount getAccount(long id) { return transaction(s -> s.get(TradingAccount.class,id)); }
    public void updateAccountBalance(long id, BigDecimal balance) {
        if (balance==null || balance.signum()<0) throw new IllegalArgumentException("Invalid balance");
        transaction(s -> { TradingAccount a=s.find(TradingAccount.class,id,LockModeType.PESSIMISTIC_WRITE);
            if(a==null) throw new IllegalArgumentException("Account not found");
            a.balance=balance.setScale(2,RoundingMode.UNNECESSARY); return null; });
    }
    // Restrict deletion to accounts with no trades or holdings, for demonstration.
    public void deleteEmptyAccount(long id) {
        transaction(s -> { TradingAccount a=s.find(TradingAccount.class,id,LockModeType.PESSIMISTIC_WRITE);
            if(a!=null) { if(!a.trades.isEmpty()) throw new IllegalArgumentException("Account has trade history"); s.remove(a); } return null; });
    }
    static BigDecimal money(BigDecimal value) {
        if(value==null || value.signum()<=0) throw new IllegalArgumentException("Price must be positive");
        return value.setScale(2,RoundingMode.UNNECESSARY);
    }

    // All account cash, position and trade changes are committed together.
    // Lock portfolio before account, including when a position does not exist yet.
    public long executeTrade(long accountId, String symbol, int quantity, BigDecimal price, Trade.TradeType type) {
        if(quantity<=0 || type==null || symbol==null) throw new IllegalArgumentException("Invalid trade");
        BigDecimal executionPrice=money(price);
        return transaction(s -> {
            Long pid=s.createQuery("select a.portfolio.id from TradingAccount a where a.id=:id",Long.class)
                .setParameter("id",accountId).uniqueResult();
            if(pid==null) throw new IllegalArgumentException("Account not found");
            Portfolio p=s.find(Portfolio.class,pid,LockModeType.PESSIMISTIC_WRITE);
            TradingAccount a=s.find(TradingAccount.class,accountId,LockModeType.PESSIMISTIC_WRITE);
            if(a==null || !a.isActive) throw new IllegalArgumentException("Account unavailable");
            Stock stock=s.get(Stock.class,symbol.trim().toUpperCase(Locale.ROOT));
            if(stock==null) throw new IllegalArgumentException("Unknown stock");
            Position pos=s.createQuery("from Position p where p.portfolio.id=:pid and p.stock.symbol=:symbol",Position.class)
                .setParameter("pid",pid).setParameter("symbol",stock.getSymbol()).uniqueResult();
            BigDecimal amount=executionPrice.multiply(BigDecimal.valueOf(quantity));
            BigDecimal pnl=BigDecimal.ZERO;
            if(type==Trade.TradeType.BUY) {
                if(a.balance.compareTo(amount)<0) throw new IllegalArgumentException("Insufficient cash");
                a.balance=a.balance.subtract(amount);
                if(pos==null) s.persist(new Position(p,stock,quantity,executionPrice));
                else pos.buy(quantity,executionPrice);
            } else {
                if(pos==null || pos.shares<quantity) throw new IllegalArgumentException("Insufficient shares");
                pnl=executionPrice.subtract(pos.averagePrice).multiply(BigDecimal.valueOf(quantity));
                a.balance=a.balance.add(amount);
                if(pos.shares==quantity) s.remove(pos); else pos.shares-=quantity;
            }
            Trade trade=new Trade(a,stock,quantity,executionPrice,type,pnl);
            s.persist(trade);
            return trade.id;
        });
    }

    public List<Object[]> topTradedStocks() {
        return transaction(s -> s.createQuery("""
            select t.stock.symbol, count(t.id), sum(t.quantity)
            from Trade t group by t.stock.symbol
            order by count(t.id) desc, t.stock.symbol
            """,Object[].class).setMaxResults(10).list());
    }
    // Return is the unrealized return of the account's associated portfolio.
    public List<Object[]> accountsWithNegativeReturns() {
        return transaction(s -> s.createQuery("""
            select a.accountName, sum(p.shares * (p.stock.currentPrice - p.averagePrice)),
                   sum(p.shares * p.averagePrice)
            from TradingAccount a join a.portfolio.positions p
            group by a.id, a.accountName
            having sum(p.shares * (p.stock.currentPrice - p.averagePrice)) < 0
            order by a.accountName
            """,Object[].class).list());
    }
    public List<Object[]> dailyVolume(LocalDate date) {
        return transaction(s -> s.createQuery("""
            select t.stock.symbol, sum(t.quantity), sum(t.price * t.quantity)
            from Trade t where t.tradeDate >= :start and t.tradeDate < :end
            group by t.stock.symbol order by sum(t.quantity) desc, t.stock.symbol
            """,Object[].class).setParameter("start",date.atStartOfDay())
            .setParameter("end",date.plusDays(1).atStartOfDay()).list());
    }
    public record TradeFilter(Long accountId, String symbol, Trade.TradeType type,
                              LocalDateTime from, LocalDateTime to, Integer minQuantity, BigDecimal minPrice) {}
    public List<Trade> searchTrades(TradeFilter f) {
        if(f.from()!=null && f.to()!=null && !f.from().isBefore(f.to())) throw new IllegalArgumentException("Invalid date range");
        return transaction(s -> {
            CriteriaBuilder cb=s.getCriteriaBuilder();
            CriteriaQuery<Trade> cq=cb.createQuery(Trade.class);
            Root<Trade> t=cq.from(Trade.class);
            List<Predicate> filters=new ArrayList<>();
            if(f.accountId()!=null) filters.add(cb.equal(t.get("account").get("id"),f.accountId()));
            if(f.symbol()!=null) filters.add(cb.equal(t.get("stock").get("symbol"),f.symbol().toUpperCase(Locale.ROOT)));
            if(f.type()!=null) filters.add(cb.equal(t.get("tradeType"),f.type()));
            if(f.from()!=null) filters.add(cb.greaterThanOrEqualTo(t.<LocalDateTime>get("tradeDate"),f.from()));
            if(f.to()!=null) filters.add(cb.lessThan(t.<LocalDateTime>get("tradeDate"),f.to()));
            if(f.minQuantity()!=null) filters.add(cb.ge(t.<Integer>get("quantity"),f.minQuantity()));
            if(f.minPrice()!=null) filters.add(cb.ge(t.<BigDecimal>get("price"),f.minPrice()));
            cq.select(t).where(filters.toArray(Predicate[]::new)).orderBy(cb.desc(t.get("tradeDate")),cb.desc(t.get("id")));
            return s.createQuery(cq).list();
        });
    }
    // A single transaction, batching managed UPDATE statements and bounding persistence-context size.
    public int batchUpdatePrices(Map<String,BigDecimal> updates) {
        SortedMap<String,BigDecimal> validated=new TreeMap<>();
        updates.forEach((symbol,price)->{
            String key=symbol.trim().toUpperCase(Locale.ROOT);
            if(validated.putIfAbsent(key,money(price))!=null) throw new IllegalArgumentException("Duplicate symbol: "+key);
        });
        return transaction(s -> {
            int count=0;
            for(var entry:validated.entrySet()) {
                Stock stock=s.get(Stock.class,entry.getKey());
                if(stock==null) throw new IllegalArgumentException("Unknown stock: "+entry.getKey());
                stock.updatePrice(entry.getValue());
                if(++count%50==0) { s.flush(); s.clear(); }
            }
            s.flush(); return count;
        });
    }
    public void printPortfolio(long id) {
        transaction(s -> {
            Portfolio p=s.createQuery("select distinct p from Portfolio p left join fetch p.positions pos left join fetch pos.stock where p.id=:id",Portfolio.class)
                .setParameter("id",id).uniqueResult();
            System.out.printf("%s: value=$%.2f, unrealized P/L=$%.2f%n",p.name,p.getTotalValue(),p.getTotalProfitLoss());
            for(Position pos:p.positions) System.out.printf("  %s %d shares, avg=$%.2f, market=$%.2f%n",pos.stock.getSymbol(),pos.shares,pos.averagePrice,pos.stock.getCurrentPrice());
            return null;
        });
    }
    public record AccountSnapshot(BigDecimal balance,long trades,int shares) {}
    public AccountSnapshot snapshot(long accountId,String symbol) {
        return transaction(s -> {
            TradingAccount a=s.get(TradingAccount.class,accountId);
            Long count=s.createQuery("select count(t.id) from Trade t where t.account.id=:id",Long.class).setParameter("id",accountId).uniqueResult();
            Integer qty=s.createQuery("select p.shares from Position p where p.portfolio.id=(select a.portfolio.id from TradingAccount a where a.id=:id) and p.stock.symbol=:symbol",Integer.class)
                .setParameter("id",accountId).setParameter("symbol",symbol).uniqueResult();
            return new AccountSnapshot(a.balance,count,qty==null?0:qty);
        });
    }

    public void demonstrateCaching(String symbol) {
        Statistics stats=sf.getStatistics();
        sf.getCache().evictEntityData(Stock.class);
        // Warm JVM/database and then populate the shared cache in separate sessions.
        readStock(symbol,CacheMode.IGNORE); readStock(symbol,CacheMode.NORMAL);
        for(CacheMode mode:List.of(CacheMode.IGNORE,CacheMode.NORMAL)) {
            stats.clear(); long start=System.nanoTime();
            for(int i=0;i<100;i++) readStock(symbol,mode);
            double ms=(System.nanoTime()-start)/1_000_000.0;
            System.out.printf("Cache %s: %.2f ms, SQL statements=%d, L2 hits=%d, misses=%d%n",mode,ms,stats.getPrepareStatementCount(),stats.getSecondLevelCacheHitCount(),stats.getSecondLevelCacheMissCount());
        }
    }
    private void readStock(String symbol,CacheMode mode) {
        transaction(s -> { s.setCacheMode(mode); s.get(Stock.class,symbol).getCurrentPrice(); return null; });
    }
    public void compareFetchStrategies(List<Long> ids) {
        Statistics stats=sf.getStatistics();
        for(String mode:List.of("N+1 baseline","Batch fetching","JOIN FETCH")) {
            stats.clear(); long start=System.nanoTime();
            long count=transaction(s -> {
                List<TradingAccount> accounts=s.createQuery(mode.equals("JOIN FETCH")
                    ? "select distinct a from TradingAccount a left join fetch a.trades where a.id in :ids"
                    : "from TradingAccount a where a.id in :ids",TradingAccount.class).setParameterList("ids",ids).list();
                long n=0;
                for(TradingAccount a:accounts) {
                    if(mode.equals("N+1 baseline")) n+=s.createQuery("from Trade t where t.account.id=:id",Trade.class).setParameter("id",a.id).list().size();
                    else n+=a.trades.size();
                }
                return n;
            });
            System.out.printf("%s: %d trades, %d SQL statements, %.2f ms%n",mode,count,stats.getPrepareStatementCount(),(System.nanoTime()-start)/1_000_000.0);
        }
    }
}
