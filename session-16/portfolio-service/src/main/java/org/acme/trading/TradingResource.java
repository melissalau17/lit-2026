package org.acme.trading;

import io.quarkus.security.Authenticated;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;

@Path("/api/trading")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TradingResource {

    @Inject
    SecurityIdentity identity;

    @Inject
    TradingService service;

    @GET
    @Path("/portfolio/{id}")
    @RolesAllowed({"TRADER", "PORTFOLIO_MANAGER"})
    public Portfolio portfolio(@PathParam("id") Long id) {
        return service.portfolioFor(id, user(), isManager());
    }

    @POST
    @Path("/trade")
    @RolesAllowed({"TRADER", "PORTFOLIO_MANAGER"})
    public TradeExecution trade(@Valid TradeRequest req) {
        return service.execute(req, user(), isManager());
    }

    @GET
    @Path("/risk/metrics")
    @RolesAllowed("RISK_OFFICER")
    public RiskMetrics risk() {
        return service.riskMetrics();
    }

    @PUT
    @Path("/admin/config")
    @RolesAllowed("ADMIN")
    public void updateConfig(@Valid SystemConfig config) {
        service.updateConfig(config, user());
    }

    String user() {
        return identity.getPrincipal().getName();
    }

    // A portfolio manager may work on every portfolio, a trader only on their own
    boolean isManager() {
        return identity.hasRole("PORTFOLIO_MANAGER");
    }
}
