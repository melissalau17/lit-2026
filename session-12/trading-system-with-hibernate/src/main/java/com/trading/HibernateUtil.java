package com.trading;

import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;
import org.hibernate.boot.registry.StandardServiceRegistry;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;

public final class HibernateUtil {
    private HibernateUtil() {}
    public static SessionFactory buildSessionFactory() {
        String password = System.getenv("TRADING_DB_PASSWORD");
        if (password == null || password.isBlank()) {
            throw new IllegalStateException("Set TRADING_DB_PASSWORD to your trading_user password first.");
        }
        Configuration config = new Configuration().configure();
        config.setProperty("hibernate.connection.password", password);
        for (Class<?> entity : new Class<?>[]{User.class, Portfolio.class,
                TradingAccount.class, Stock.class, Position.class, Trade.class,
                WatchList.class, Alert.class}) {
            config.addAnnotatedClass(entity);
        }
        StandardServiceRegistry registry = new StandardServiceRegistryBuilder()
                .applySettings(config.getProperties()).build();
        try {
            return config.buildSessionFactory(registry);
        } catch (RuntimeException e) {
            StandardServiceRegistryBuilder.destroy(registry);
            throw e;
        }
    }
}
