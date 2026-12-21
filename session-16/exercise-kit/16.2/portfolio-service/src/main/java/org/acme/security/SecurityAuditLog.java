package org.acme.security;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Entity;
import java.time.LocalDateTime;

@Entity
public class SecurityAuditLog extends PanacheEntity {
    public String username;
    public String action;   // LOGIN, FAILED_LOGIN, DENIED, TRADE, CONFIG, USER_CREATED, ROLES_CHANGED
    public boolean success;
    public String ipAddress;
    public String details;
    public LocalDateTime timestamp = LocalDateTime.now();
}
