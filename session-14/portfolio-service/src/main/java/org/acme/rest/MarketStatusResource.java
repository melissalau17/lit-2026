package org.acme.rest;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import java.time.LocalTime;
import java.util.Map;

@Path("/api/market/status")
@Produces(MediaType.APPLICATION_JSON)
public class MarketStatusResource {

    @GET
    public Map<String, Object> getStatus() {

        LocalTime now = LocalTime.now();

        boolean open =
            now.isAfter(LocalTime.of(9, 0)) &&
            now.isBefore(LocalTime.of(16, 0));

        return Map.of(
            "status", open ? "OPEN" : "CLOSED",
            "open", open
        );
    }
}