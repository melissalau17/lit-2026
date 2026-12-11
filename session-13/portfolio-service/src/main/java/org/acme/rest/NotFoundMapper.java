package org.acme.rest;

import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

@Provider
public class NotFoundMapper
        implements ExceptionMapper<NotFoundException> {

    public record ErrorBody(
        String error,
        String message
    ) {}

    @Override
    public Response toResponse(NotFoundException e) {

        return Response.status(404)
            .type(MediaType.APPLICATION_JSON)
            .entity(new ErrorBody(
                "NOT_FOUND",
                e.getMessage()
            ))
            .build();
    }
}