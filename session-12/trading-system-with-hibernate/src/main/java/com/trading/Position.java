package com.trading;
import jakarta.persistence.*;
import java.math.*;

@Entity
@Table(name="positions", uniqueConstraints=@UniqueConstraint(columnNames={"portfolio_id","stock_symbol"}))
public class Position {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="portfolio_id") Portfolio portfolio;
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="stock_symbol") Stock stock;
    @Column(nullable=false) int shares;
    @Column(nullable=false, precision=25, scale=8) BigDecimal averagePrice;
    protected Position() {}
    public Position(Portfolio p, Stock s, int shares, BigDecimal price) {
        this.portfolio=p; this.stock=s; this.shares=shares; this.averagePrice=price;
    }
    public BigDecimal getCurrentValue() { return stock.getCurrentPrice().multiply(BigDecimal.valueOf(shares)); }
    public BigDecimal getProfitLoss() { return getCurrentValue().subtract(averagePrice.multiply(BigDecimal.valueOf(shares))); }
    public void buy(int quantity, BigDecimal price) {
        int total=Math.addExact(shares,quantity);
        averagePrice=averagePrice.multiply(BigDecimal.valueOf(shares))
            .add(price.multiply(BigDecimal.valueOf(quantity)))
            .divide(BigDecimal.valueOf(total),8,RoundingMode.HALF_UP);
        shares=total;
    }
}
