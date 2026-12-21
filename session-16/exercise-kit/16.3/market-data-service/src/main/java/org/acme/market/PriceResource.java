package org.acme.market;

import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import org.jboss.resteasy.reactive.RestPath;

import java.math.BigDecimal;

@Path("/api/prices")
@Produces(MediaType.APPLICATION_JSON)
@Authenticated
public class PriceResource {

    public record Quote(String symbol, BigDecimal price) {}

    @Inject
    PriceBook priceBook;

    @GET
    @Path("/{symbol}")
    public Quote quote(@RestPath String symbol) {
        BigDecimal price = priceBook.priceOf(symbol)
                .orElseThrow(() -> new NotFoundException("Unknown symbol " + symbol));
        return new Quote(symbol.toUpperCase(), price);
    }
}
