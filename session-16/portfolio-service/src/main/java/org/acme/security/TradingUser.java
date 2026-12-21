package org.acme.security;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

@Entity
@Table(name = "trading_users")
public class TradingUser extends PanacheEntity {

    @Column(unique = true, nullable = false)
    public String username;

    @Column(unique = true)
    public String email;

    // Never the password itself: only a bcrypt hash
    @Column(nullable = false)
    public String passwordHash;

    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    public Set<TradingRole> roles = new HashSet<>();

    public boolean accountEnabled = true;
    public LocalDateTime lastLogin;
    public LocalDateTime createdAt = LocalDateTime.now();

    // Security tracking for account lockout
    public int failedLoginAttempts;
    public LocalDateTime lockedUntil;

    public static Optional<TradingUser> findByUsername(String username) {
        return find("username", username).firstResultOptional();
    }
}
