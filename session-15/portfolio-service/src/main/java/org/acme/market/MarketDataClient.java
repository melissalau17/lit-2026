
package org.acme.market;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import org.eclipse.microprofile.rest.client.inject.RegisterRestClient;

import java.math.BigDecimal;

@RegisterRestClient(configKey = "market-data")
@Path("/api/prices")
@Produces(MediaType.APPLICATION_JSON)
public interface MarketDataClient {

    record Quote(String symbol, BigDecimal price) {}

    @GET
    @Path("/{symbol}")
    Quote quote(@PathParam("symbol") String symbol);
}
