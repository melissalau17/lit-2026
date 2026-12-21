package org.acme.servlet;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.LocalTime;

@WebServlet(
    name = "MarketStatusServlet",
    urlPatterns = "/market-status"
)
public class MarketStatusServlet extends HttpServlet {

    @Override
    protected void doGet(
        HttpServletRequest req,
        HttpServletResponse resp
    ) throws IOException {

        LocalTime now = LocalTime.now();

        boolean open =
            now.isAfter(LocalTime.of(9, 0)) &&
            now.isBefore(LocalTime.of(16, 0));

        resp.setContentType("text/plain");

        resp.getWriter().println(
            "Market is " + (open ? "OPEN" : "CLOSED")
        );
    }
}