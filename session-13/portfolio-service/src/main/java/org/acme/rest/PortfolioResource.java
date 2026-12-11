package org.acme.rest;

import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import org.acme.report.PortfolioReportService;

import java.math.BigDecimal;
import java.util.Map;

@Path("/api/portfolios")
@Produces(MediaType.APPLICATION_JSON)
public class PortfolioResource {

    @Inject
    PortfolioReportService reportService;

    @GET
    @Path("/{name}/cost-basis")
    public Map<String, Object> getCostBasis(
        @PathParam("name") String name
    ) {

        BigDecimal cost =
            reportService.totalCostBasis(name);

        return Map.of(
            "portfolio", name,
            "costBasis", cost
        );
    }
}