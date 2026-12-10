package com.trading;

import org.hibernate.SessionFactory;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public class TradingSystemManager {
    private final TradingDAO dao;
    public TradingSystemManager(SessionFactory sf) { dao=new TradingDAO(sf); }
    private static BigDecimal money(String value) { return new BigDecimal(value); }
    private record Demo(long portfolioId,long accountId,long lossAccountId,List<Long> accountIds,long userId) {}

    private Demo initializeTradingSystem() {
        return dao.transaction(s -> {
            Stock apple=s.get(Stock.class,"AAPL");
            if(apple==null) { apple=new Stock("AAPL","Apple Inc.","Technology","Electronics",money("150.25")); s.persist(apple); }
            Stock google=s.get(Stock.class,"GOOGL");
            if(google==null) { google=new Stock("GOOGL","Alphabet Inc.","Technology","Internet",money("2850.00")); s.persist(google); }
            Stock msft=s.get(Stock.class,"MSFT");
            if(msft==null) { msft=new Stock("MSFT","Microsoft","Technology","Software",money("310.50")); s.persist(msft); }
            String tag=UUID.randomUUID().toString().substring(0,8);
            Portfolio growth=new Portfolio("Growth "+tag,Portfolio.RiskLevel.MODERATE);
            Portfolio loss=new Portfolio("Loss demo "+tag,Portfolio.RiskLevel.AGGRESSIVE);
            s.persist(growth); s.persist(loss);
            TradingAccount account=new TradingAccount("John Doe "+tag,money("250000.00"),growth);
            TradingAccount negative=new TradingAccount("Negative return "+tag,money("50000.00"),loss);
            s.persist(account); s.persist(negative);
            List<Long> ids=new ArrayList<>(List.of(account.id,negative.id));
            for(int i=0;i<4;i++) {
                Portfolio p=new Portfolio("Extra "+i+" "+tag,Portfolio.RiskLevel.CONSERVATIVE); s.persist(p);
                TradingAccount a=new TradingAccount("Extra "+i+" "+tag,money("10000.00"),p); s.persist(a); ids.add(a.id);
            }
            User john=new User("john-"+tag), jane=new User("jane-"+tag);
            john.addPortfolio(growth); john.addPortfolio(loss); jane.addPortfolio(growth);
            WatchList watch=new WatchList("Tech Watch"); watch.addStock(apple); watch.addStock(google); john.addWatchList(watch);
            john.addAlert(new Alert(apple,money("170.00"),Alert.Direction.ABOVE));
            s.persist(john); s.persist(jane);
            System.out.println("Initialized stocks, portfolios, accounts, users, watchlist and alert.");
            return new Demo(growth.id,account.id,negative.id,List.copyOf(ids),john.id);
        });
    }
    private void executeSampleTrades(Demo demo) {
        long id=demo.accountId();
        dao.executeTrade(id,"AAPL",100,money("150.00"),Trade.TradeType.BUY);
        dao.executeTrade(id,"GOOGL",50,money("2800.00"),Trade.TradeType.BUY);
        dao.executeTrade(id,"AAPL",50,money("155.00"),Trade.TradeType.BUY);
        dao.executeTrade(id,"AAPL",20,money("170.00"),Trade.TradeType.SELL);
        dao.executeTrade(demo.lossAccountId(),"MSFT",10,money("350.00"),Trade.TradeType.BUY);
        System.out.println("Five BUY/SELL trades committed.");
        var before=dao.snapshot(id,"AAPL");
        try {
            dao.executeTrade(id,"AAPL",10000,money("170.00"),Trade.TradeType.SELL);
            throw new AssertionError("Oversell should have failed");
        } catch(IllegalArgumentException expected) {
            System.out.println("Expected oversell rollback: "+expected.getMessage());
        }
        if(!before.equals(dao.snapshot(id,"AAPL"))) throw new AssertionError("Oversell changed database");
        // Force an error after SQL has actually been flushed, then verify rollback.
        try {
            dao.transaction(s -> {
                TradingAccount account=s.get(TradingAccount.class,id);
                account.balance=account.balance.add(money("1.00"));
                s.flush();
                throw new IllegalStateException("Intentional failure after flush");
            });
            throw new AssertionError("Forced rollback should have failed");
        } catch(IllegalStateException expected) {
            if(!"Intentional failure after flush".equals(expected.getMessage())) throw expected;
        }
        if(!before.equals(dao.snapshot(id,"AAPL"))) throw new AssertionError("Rollback did not restore balance");
        System.out.println("Rollback verified: cash, holdings and trade count unchanged.");
    }
    private void batchDemo() {
        Map<String,BigDecimal> updates=new LinkedHashMap<>();
        dao.transaction(s -> {
            for(int i=1;i<=1100;i++) {
                String symbol=String.format(Locale.ROOT,"SIM%04d",i);
                if(s.get(Stock.class,symbol)==null) s.persist(new Stock(symbol,"Simulated stock "+i,"Simulation","Demo",money("100.00")));
                updates.put(symbol,BigDecimal.valueOf(10000L+i,2));
                if(i%50==0) { s.flush(); s.clear(); }
            }
            return null;
        });
        // Sample market quotes are fictional, not a live market feed.
        updates.put("AAPL",money("175.00")); updates.put("GOOGL",money("2850.00")); updates.put("MSFT",money("310.50"));
        long start=System.nanoTime();
        System.out.printf("Updated %d prices in %.2f ms%n",dao.batchUpdatePrices(updates),(System.nanoTime()-start)/1_000_000.0);
    }
    private void demonstrateCRUD(Demo demo) {
        long id=dao.transaction(s -> {
            Portfolio p=s.get(Portfolio.class,demo.portfolioId());
            TradingAccount a=new TradingAccount("Temporary "+UUID.randomUUID(),money("100.00"),p);
            s.persist(a); return a.id;
        });
        System.out.println("CRUD created account: "+dao.getAccount(id).accountName);
        dao.updateAccountBalance(id,money("200.00"));
        System.out.println("CRUD updated balance: "+dao.getAccount(id).balance);
        dao.deleteEmptyAccount(id);
        if(dao.getAccount(id)!=null) throw new AssertionError("Account deletion failed");
        System.out.println("CRUD read/update/delete verified.");
    }
    private void displayReports(Demo demo) {
        System.out.println("\n=== Portfolio summary ==="); dao.printPortfolio(demo.portfolioId());
        System.out.println("\n=== Top ten stocks by trade count ===");
        for(Object[] row:dao.topTradedStocks()) System.out.printf("%s: %s trades, %s shares%n",row[0],row[1],row[2]);
        System.out.println("\n=== Accounts linked to portfolios with negative unrealized returns ===");
        for(Object[] row:dao.accountsWithNegativeReturns()) {
            BigDecimal pnl=(BigDecimal)row[1], cost=(BigDecimal)row[2];
            System.out.printf("%s: P/L=%s, return=%.2f%%%n",row[0],pnl,pnl.multiply(money("100")).divide(cost,2,java.math.RoundingMode.HALF_UP));
        }
        System.out.println("\n=== Daily trading volume (UTC) ===");
        for(Object[] row:dao.dailyVolume(LocalDate.now(Clock.systemUTC()))) System.out.printf("%s: %s shares, $%s notional%n",row[0],row[1],row[2]);
        System.out.println("\n=== Criteria search: account, AAPL, BUY, minimum 50 shares ===");
        dao.searchTrades(new TradingDAO.TradeFilter(demo.accountId(),"AAPL",Trade.TradeType.BUY,null,null,50,null)).forEach(System.out::println);
        dao.transaction(s -> {
            User u=s.get(User.class,demo.userId());
            System.out.printf("User %s: %d portfolios, %d watchlists, %d alerts%n",u.username,u.portfolios.size(),u.watchLists.size(),u.alerts.size());
            for(Alert alert:u.alerts) System.out.printf("Alert for %s triggered: %s%n",alert.stock.getSymbol(),alert.isTriggered());
            return null;
        });
    }
    public static void main(String[] args) {
        try(SessionFactory sf=HibernateUtil.buildSessionFactory()) {
            TradingSystemManager manager=new TradingSystemManager(sf);
            Demo demo=manager.initializeTradingSystem();
            manager.demonstrateCRUD(demo);
            manager.executeSampleTrades(demo);
            manager.batchDemo();
            manager.displayReports(demo);
            System.out.println("\n=== Second-level cache benchmark ===");
            manager.dao.demonstrateCaching("AAPL");
            System.out.println("\n=== Fetch strategy comparison ===");
            manager.dao.compareFetchStrategies(demo.accountIds());
            System.out.println("\nHibernate trading demo completed.");
        }
    }
}
