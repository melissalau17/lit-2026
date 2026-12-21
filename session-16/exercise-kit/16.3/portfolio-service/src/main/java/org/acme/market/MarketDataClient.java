package org.acme.market;

import io.quarkus.oidc.client.filter.OidcClientFilter;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.rest.client.inject.RegisterRestClient;
import org.jboss.resteasy.reactive.RestPath;

import java.math.BigDecimal;

@RegisterRestClient(configKey = "market-data")
@OidcClientFilter
@Path("/api/prices")
@Produces(MediaType.APPLICATION_JSON)
public interface MarketDataClient {

    record Quote(String symbol, BigDecimal price) {}

    @GET
    @Path("/{symbol}")
    Quote quote(@RestPath String symbol);
}
