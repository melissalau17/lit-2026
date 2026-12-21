package org.acme.security;

import io.quarkus.elytron.security.common.BcryptUtil;
import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.Optional;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

@ApplicationScoped
public class AdminBootstrap {

    private static final Logger LOG = Logger.getLogger(AdminBootstrap.class);

    @ConfigProperty(name = "trading.admin.username", defaultValue = "admin")
    String username;

    // Dev: from application.properties. Prod: from the TRADING_ADMIN_PASSWORD environment variable
    @ConfigProperty(name = "trading.admin.password")
    Optional<String> password;

    @Inject
    PasswordPolicy passwordPolicy;

    @Transactional
    void onStart(@Observes StartupEvent event) {
        if (password.isEmpty()) {
            LOG.info("trading.admin.password is not set, so no admin user is created");
            return;
        }
        if (TradingUser.findByUsername(username).isPresent()) {
            return;   // created on an earlier start
        }
        if (!passwordPolicy.isStrong(password.get())) {
            throw new IllegalStateException("trading.admin.password is too weak");
        }
        TradingUser admin = new TradingUser();
        admin.username = username;
        admin.passwordHash = BcryptUtil.bcryptHash(password.get().toCharArray());
        admin.roles.add(TradingRole.ADMIN);
        admin.persist();
        LOG.infof("Admin user '%s' created", username);
    }
}
