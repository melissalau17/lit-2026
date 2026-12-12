
package org.acme.market;

import jakarta.enterprise.context.ApplicationScoped;
import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;
import java.util.Locale;

@ApplicationScoped
public class PriceBook {

    private static final Map<String, BigDecimal> PRICES = Map.of(
        "AAPL", new BigDecimal("189.45"),
        "MSFT", new BigDecimal("378.20"),
        "GOOG", new BigDecimal("141.80"),
        "TSLA", new BigDecimal("242.10")
    );

    public Optional<BigDecimal> priceOf(String symbol) {
        return Optional.ofNullable(
            PRICES.get(symbol.toUpperCase(Locale.ROOT))
        );
    }
}
