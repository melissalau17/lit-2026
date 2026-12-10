package com.trading;
import jakarta.persistence.*;
import java.util.*;

@Entity
@Table(name="watchlists")
public class WatchList {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(nullable=false) String name;
    @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="user_id") User owner;
    @ManyToMany
    @JoinTable(name="watchlist_stock",joinColumns=@JoinColumn(name="watchlist_id"),inverseJoinColumns=@JoinColumn(name="stock_symbol"))
    Set<Stock> stocks=new HashSet<>();
    protected WatchList() {}
    public WatchList(String name) { this.name=name; }
    public void addStock(Stock stock) { stocks.add(stock); }
}
