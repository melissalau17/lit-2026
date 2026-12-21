package org.acme.security;

import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.jwt.Claims;
import org.eclipse.microprofile.jwt.JsonWebToken;

@Path("/api/me")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
public class MeResource {

    @Inject
    JsonWebToken jwt;

    @GET
    public MeResponse me() {
        Long expiresAt = jwt.getClaim(Claims.exp);   // may be null, see below
        return new MeResponse(jwt.getName(), jwt.getGroups(), expiresAt);
    }
}
