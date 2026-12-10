package com.trading;
import jakarta.persistence.*;
import java.util.*;

@Entity
@Table(name="app_users")
public class User {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(nullable=false, unique=true, length=100) String username;
    @ManyToMany
    @JoinTable(name="user_portfolio", joinColumns=@JoinColumn(name="user_id"),
        inverseJoinColumns=@JoinColumn(name="portfolio_id"))
    Set<Portfolio> portfolios = new HashSet<>();
    @OneToMany(mappedBy="owner", cascade=CascadeType.ALL, orphanRemoval=true)
    List<WatchList> watchLists = new ArrayList<>();
    @OneToMany(mappedBy="owner", cascade=CascadeType.ALL, orphanRemoval=true)
    List<Alert> alerts = new ArrayList<>();
    protected User() {}
    public User(String username) { this.username = username; }
    public void addPortfolio(Portfolio p) { portfolios.add(p); p.users.add(this); }
    public void addWatchList(WatchList w) { watchLists.add(w); w.owner=this; }
    public void addAlert(Alert a) { alerts.add(a); a.owner=this; }
}
