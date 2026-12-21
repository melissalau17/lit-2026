package org.acme.security;

import java.util.Set;

// What the admin endpoint returns: never the password hash
public record UserView(String username, Set<TradingRole> roles) {

    static UserView of(TradingUser u) {
        return new UserView(u.username, Set.copyOf(u.roles));
    }
}
