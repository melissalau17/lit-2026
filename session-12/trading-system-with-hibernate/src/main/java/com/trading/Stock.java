package com.trading;
import jakarta.persistence.*;
import org.hibernate.annotations.Cache;
import org.hibernate.annotations.CacheConcurrencyStrategy;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name="stocks")
@Cacheable
@Cache(usage=CacheConcurrencyStrategy.READ_WRITE)
public class Stock {
    @Id @Column(length=10) String symbol;
    @Column(nullable=false, length=200) String name;
    @Column(length=50) String sector;
    @Column(length=100) String industry;
    @Column(nullable=false, precision=19, scale=2) BigDecimal currentPrice;
    LocalDateTime lastUpdated;
    @Version long version;
    protected Stock() {}
    public Stock(String symbol, String name, String sector, String industry, BigDecimal price) {
        this.symbol=symbol; this.name=name; this.sector=sector; this.industry=industry; updatePrice(price);
    }
    public String getSymbol() { return symbol; }
    public BigDecimal getCurrentPrice() { return currentPrice; }
    public void updatePrice(BigDecimal price) { currentPrice=price; lastUpdated=LocalDateTime.now(); }
}
