package com.trading;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name="alerts")
public class Alert {
    public enum Direction { ABOVE, BELOW }
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id") User owner;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="stock_symbol") Stock stock;
    @Column(nullable=false,precision=19,scale=2) BigDecimal targetPrice;
    @Enumerated(EnumType.STRING) @Column(nullable=false) Direction direction;
    boolean active=true;
    protected Alert() {}
    public Alert(Stock stock, BigDecimal targetPrice, Direction direction) { this.stock=stock; this.targetPrice=targetPrice; this.direction=direction; }
    public boolean isTriggered() {
        int comparison=stock.getCurrentPrice().compareTo(targetPrice);
        return active && (direction==Direction.ABOVE ? comparison>=0 : comparison<=0);
    }
}
