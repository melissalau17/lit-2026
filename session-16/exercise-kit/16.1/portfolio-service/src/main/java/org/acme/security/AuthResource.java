package org.acme.security;

import io.quarkus.elytron.security.common.BcryptUtil;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;
import java.time.LocalDateTime;
import java.util.Map;

@Path("/api/auth")
@PermitAll
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthResource {

    private static final int MAX_FAILED_ATTEMPTS = 5;

    @Inject
    TokenService tokens;

    @Inject
    PasswordPolicy passwordPolicy;

    @POST
    @Path("/register")
    @Transactional
    public Response register(@Valid RegisterRequest req) {
        if (!passwordPolicy.isStrong(req.password())) {
            return Response.status(Status.BAD_REQUEST)
                .entity(Map.of("error", "WEAK_PASSWORD"))
                .build();                                       // 400
        }
        if (TradingUser.findByUsername(req.username()).isPresent()) {
            return Response.status(Status.CONFLICT).build();    // 409
        }
        TradingUser u = new TradingUser();
        u.username = req.username();
        u.passwordHash = BcryptUtil.bcryptHash(req.password().toCharArray());
        u.roles.add(TradingRole.TRADER);   // new users start as TRADER
        u.persist();
        return Response.status(Status.CREATED).build();         // 201
    }

    @POST
    @Path("/login")
    @Transactional(dontRollbackOn = WebApplicationException.class)
    public TokenResponse login(@Valid LoginRequest req) {
        TradingUser u = TradingUser.findByUsername(req.username())
            .orElseThrow(() -> new NotAuthorizedException("Bearer"));

        if (!u.accountEnabled || (u.lockedUntil != null && u.lockedUntil.isAfter(LocalDateTime.now()))) {
            throw new NotAuthorizedException("Bearer");
        }
        if (u.lockedUntil != null) {
            // A completed lockout starts a fresh five-attempt window.
            u.lockedUntil = null;
            u.failedLoginAttempts = 0;
        }
        if (!BcryptUtil.matches(req.password().toCharArray(), u.passwordHash)) {
            if (++u.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
                u.lockedUntil = LocalDateTime.now().plusMinutes(30);
            }
            throw new NotAuthorizedException("Bearer");
        }
        u.failedLoginAttempts = 0;
        u.lockedUntil = null;
        u.lastLogin = LocalDateTime.now();
        return new TokenResponse(tokens.accessToken(u));
    }
}
