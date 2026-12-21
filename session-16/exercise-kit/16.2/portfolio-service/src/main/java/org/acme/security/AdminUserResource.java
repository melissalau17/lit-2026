package org.acme.security;

import io.quarkus.elytron.security.common.BcryptUtil;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;
import java.util.Map;

@Path("/api/admin/users")
@RolesAllowed("ADMIN")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AdminUserResource {

    @Inject
    SecurityIdentity identity;

    @Inject
    PasswordPolicy passwordPolicy;

    @Inject
    AuditService audit;

    // Create a user with any roles, for example RISK_OFFICER or another ADMIN
    @POST
    @Transactional
    public Response create(@Valid CreateUserRequest req) {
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
        u.roles.addAll(req.roles());
        u.persist();
        audit.log(identity.getPrincipal().getName(), "USER_CREATED", true);
        return Response.status(Status.CREATED).entity(UserView.of(u)).build();   // 201
    }

    // Replace the roles of an existing user
    @PUT
    @Path("/{username}/roles")
    @Transactional
    public UserView setRoles(@PathParam("username") String username, @Valid RolesRequest req) {
        TradingUser u = TradingUser.findByUsername(username)
            .orElseThrow(NotFoundException::new);                               // 404
        u.roles.clear();
        u.roles.addAll(req.roles());
        audit.log(identity.getPrincipal().getName(), "ROLES_CHANGED", true);
        return UserView.of(u);
    }
}
