package com.trading;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Entity
@Table(name="trading_accounts")
public class TradingAccount {
    public enum AccountType { INDIVIDUAL, CORPORATE, INSTITUTIONAL, DEMO }
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(name="account_name", nullable=false, unique=true, length=100) String accountName;
    @Enumerated(EnumType.STRING) AccountType accountType;
    @Column(nullable=false, precision=19, scale=2) BigDecimal balance;
    boolean isActive=true;
    LocalDateTime createdAt=LocalDateTime.now();
    @ManyToOne(fetch=FetchType.LAZY, optional=false) @JoinColumn(name="portfolio_id") Portfolio portfolio;
    @OneToMany(mappedBy="account") @BatchSize(size=20) List<Trade> trades=new ArrayList<>();
    protected TradingAccount() {}
    public TradingAccount(String name, BigDecimal balance, Portfolio portfolio) {
        this.accountName=name; this.balance=balance; this.portfolio=portfolio; this.accountType=AccountType.DEMO;
    }
}
