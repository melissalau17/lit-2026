package org.acme.security;

import io.smallrye.jwt.build.Jwt;
import jakarta.enterprise.context.ApplicationScoped;
import java.time.Duration;
import java.util.stream.Collectors;
import org.eclipse.microprofile.config.inject.ConfigProperty;

@ApplicationScoped
public class TokenService {

    // Same value used to verify tokens, so issuing and checking always match
    @ConfigProperty(name = "mp.jwt.verify.issuer")
    String issuer;

    public String accessToken(TradingUser user) {
        return Jwt.issuer(issuer)
            .upn(user.username)                    // becomes the user name
            .groups(user.roles.stream()            // become the roles
                .map(Enum::name)
                .collect(Collectors.toSet()))
            .expiresIn(Duration.ofMinutes(15))     // short-lived
            .sign();                               // signed with the private key
    }
}
