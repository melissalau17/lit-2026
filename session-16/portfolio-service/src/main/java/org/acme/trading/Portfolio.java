package org.acme.trading;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;

@Entity
public class Portfolio extends PanacheEntity {

    // Same value as Holding.portfolioName from Session 13, for example "growth"
    @Column(unique = true, nullable = false)
    public String name;

    // Username of the trader who owns this portfolio
    @Column(nullable = false)
    public String owner;
}
