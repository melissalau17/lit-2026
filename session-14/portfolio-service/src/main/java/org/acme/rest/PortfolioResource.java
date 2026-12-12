
package org.acme.rest;

import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;

import org.acme.entity.Holding;
import org.acme.market.PriceService;
import org.acme.report.PortfolioReportService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Path("/api/portfolios")
@Produces(MediaType.APPLICATION_JSON)
public class PortfolioResource {

    public record Valuation(
        String portfolio,
        BigDecimal totalValue,
        BigDecimal totalCost,
        String status
    ) {}

    @Inject
    PortfolioReportService reportService;

    @Inject
    PriceService priceService;

    @GET
    @Path("/{name}/cost-basis")
    public Map<String, Object> getCostBasis(
        @PathParam("name") String name
    ) {
        return Map.of(
            "portfolio", name,
            "costBasis", reportService.totalCostBasis(name)
        );
    }

    @GET
    @Path("/{name}/valuation")
    public Valuation valuation(
        @PathParam("name") String name
    ) {

        List<Holding> holdings =
            Holding.findByPortfolio(name);

        BigDecimal value = BigDecimal.ZERO;
        BigDecimal cost = BigDecimal.ZERO;

        boolean unavailable = false;

        for (Holding h : holdings) {

            BigDecimal price =
                priceService.currentPrice(h.symbol);

            if (price.signum() <= 0) {
                unavailable = true;
            }

            value = value.add(
                price.multiply(BigDecimal.valueOf(h.quantity))
            );

            cost = cost.add(h.costBasis());
        }

        return new Valuation(
            name,
            unavailable ? null : value,
            cost,
            unavailable ? "PRICE_UNAVAILABLE" : "OK"
        );
    }
}
