
package org.acme.health;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.acme.market.MarketDataClient;

import org.eclipse.microprofile.health.HealthCheck;
import org.eclipse.microprofile.health.HealthCheckResponse;
import org.eclipse.microprofile.health.Readiness;
import org.eclipse.microprofile.rest.client.inject.RestClient;

@Readiness
@ApplicationScoped
public class MarketDataReadiness implements HealthCheck {

    @Inject
    @RestClient
    MarketDataClient client;

    @Override
    public HealthCheckResponse call() {

        try {
            client.quote("AAPL");

            return HealthCheckResponse.up("market-data");

        } catch (Exception e) {

            return HealthCheckResponse.down("market-data");
        }
    }
}
