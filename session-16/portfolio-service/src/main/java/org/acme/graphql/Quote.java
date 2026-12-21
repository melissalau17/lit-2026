
package org.acme.graphql;

import org.eclipse.microprofile.graphql.Description;

import java.math.BigDecimal;

@Description("A market price for a symbol")
public record Quote(
    String symbol,
    BigDecimal price
) {}
