package org.acme.security;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class AuditService {

    // REQUIRES_NEW: the audit entry survives even if the caller's transaction rolls back
    @Transactional(Transactional.TxType.REQUIRES_NEW)
    public void log(String user, String action, boolean ok) {
        SecurityAuditLog e = new SecurityAuditLog();
        e.username = user;
        e.action = action;
        e.success = ok;
        e.persist();
    }

    public long recentFailedLogins(String username) {
        return SecurityAuditLog.count(
            "username = ?1 and action = 'FAILED_LOGIN' and timestamp > ?2",
            username, java.time.LocalDateTime.now().minusHours(1));
    }
}
