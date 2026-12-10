package com.trading;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import java.math.BigDecimal;
import java.util.*;

@Entity
@Table(name="portfolios")
public class Portfolio {
    public enum RiskLevel { CONSERVATIVE, MODERATE, AGGRESSIVE, VERY_AGGRESSIVE }
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(nullable=false, length=100) String name;
    @Enumerated(EnumType.STRING) RiskLevel riskLevel;
    @ManyToMany(mappedBy="portfolios") Set<User> users = new HashSet<>();
    @OneToMany(mappedBy="portfolio", cascade=CascadeType.ALL, orphanRemoval=true)
    @BatchSize(size=20) List<Position> positions = new ArrayList<>();
    @OneToMany(mappedBy="portfolio") List<TradingAccount> accounts = new ArrayList<>();
    protected Portfolio() {}
    public Portfolio(String name, RiskLevel riskLevel) { this.name=name; this.riskLevel=riskLevel; }
    public BigDecimal getTotalValue() {
        return positions.stream().map(Position::getCurrentValue).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
    public BigDecimal getTotalProfitLoss() {
        return positions.stream().map(Position::getProfitLoss).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
