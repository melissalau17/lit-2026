
package org.acme.market;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.faulttolerance.*;
import org.eclipse.microprofile.rest.client.inject.RestClient;
import org.jboss.logging.Logger;

import java.math.BigDecimal;
import java.time.temporal.ChronoUnit;

@ApplicationScoped
public class PriceService {

    private static final Logger LOG =
        Logger.getLogger(PriceService.class);

    @Inject
    @RestClient
    MarketDataClient client;

    @Timeout(value = 800, unit = ChronoUnit.MILLIS)
    @Retry(
        maxRetries = 2,
        delay = 200,
        delayUnit = ChronoUnit.MILLIS
    )
    @CircuitBreaker(
        requestVolumeThreshold = 6,
        failureRatio = 0.5,
        delay = 5000
    )
    @Fallback(fallbackMethod = "lastKnownPrice")
    public BigDecimal currentPrice(String symbol) {

        LOG.info("Requesting market price: " + symbol);

        return client.quote(symbol).price();
    }

    public BigDecimal lastKnownPrice(String symbol) {

        LOG.warn("Fallback activated for " + symbol);

        return BigDecimal.ZERO;
    }
}
