
package org.acme.rest;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import org.acme.entity.Holding;

import java.net.URI;
import java.util.List;

@Path("/api/holdings")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class HoldingResource {

    // READ all holdings
    @GET
    public List<Holding> list(
        @QueryParam("portfolio") String portfolio
    ) {
        if (portfolio == null || portfolio.isBlank()) {
            return Holding.listAll();
        }

        return Holding.findByPortfolio(portfolio);
    }

    // READ one holding
    @GET
    @Path("/{id}")
    public Holding get(@PathParam("id") Long id) {

        Holding holding = Holding.findById(id);

        if (holding == null) {
            throw new NotFoundException(
                "Holding " + id + " not found"
            );
        }

        return holding;
    }

    // CREATE
    @POST
    @Transactional
    public Response create(@Valid @NotNull Holding holding) {

        holding.id = null;
        holding.persist();

        return Response.created(
            URI.create("/api/holdings/" + holding.id)
        ).entity(holding).build();
    }

    // UPDATE
    @PUT
    @Path("/{id}")
    @Transactional
    public Holding update(
        @PathParam("id") Long id,
        @Valid @NotNull Holding input
    ) {
        Holding existing = Holding.findById(id);

        if (existing == null) {
            throw new NotFoundException(
                "Holding " + id + " not found"
            );
        }

        existing.quantity = input.quantity;
        existing.averagePrice = input.averagePrice;

        return existing;
    }

    // DELETE
    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {

        boolean deleted = Holding.deleteById(id);

        if (!deleted) {
            throw new NotFoundException(
                "Holding " + id + " not found"
            );
        }

        return Response.noContent().build();
    }
}
