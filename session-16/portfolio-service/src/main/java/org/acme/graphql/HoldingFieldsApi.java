
package org.acme.graphql;

import jakarta.inject.Inject;

import org.acme.market.PriceService;
import org.acme.entity.Holding;
import org.eclipse.microprofile.graphql.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@GraphQLApi
public class HoldingFieldsApi {

    @Inject
    PriceService priceService;

    @Description("Latest market quote for each holding (batched)")
    public List<Quote> quote(
        @Source List<Holding> holdings
    ) {

        Map<String, BigDecimal> prices =
            holdings.stream()
                .map(h -> h.symbol)
                .distinct()
                .collect(Collectors.toMap(
                    s -> s,
                    priceService::currentPrice
                ));

        return holdings.stream()
            .map(h -> new Quote(
                h.symbol,
                prices.get(h.symbol)
            ))
            .toList();
    }
}
