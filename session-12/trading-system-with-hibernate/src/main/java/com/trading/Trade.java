package com.trading;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name="trades", indexes={@Index(name="idx_trade_date",columnList="trade_date"),@Index(name="idx_stock",columnList="stock_symbol")})
public class Trade {
    public enum TradeType { BUY, SELL }
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="account_id") TradingAccount account;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="stock_symbol") Stock stock;
    @Column(nullable=false) int quantity;
    @Column(nullable=false,precision=19,scale=2) BigDecimal price;
    @Enumerated(EnumType.STRING) @Column(nullable=false) TradeType tradeType;
    @Column(name="trade_date",nullable=false) LocalDateTime tradeDate;
    @Column(nullable=false,precision=25,scale=8) BigDecimal realizedProfitLoss;
    protected Trade() {}
    public Trade(TradingAccount account, Stock stock, int quantity, BigDecimal price, TradeType type, BigDecimal pnl) {
        this.account=account; this.stock=stock; this.quantity=quantity; this.price=price;
        this.tradeType=type; this.realizedProfitLoss=pnl; this.tradeDate=LocalDateTime.now(java.time.Clock.systemUTC());
    }
    @Override public String toString() { return String.format("%s %d shares @ %s, id=%d",tradeType,quantity,price,id); }
}
