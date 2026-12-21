
package org.acme.graphql;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import org.eclipse.microprofile.graphql.Description;
import org.eclipse.microprofile.graphql.NonNull;

import java.math.BigDecimal;

@Description("Input for opening or adding to a holding")
public class HoldingInput {

    @NonNull
    @NotBlank
    public String portfolioName;

    @NonNull
    @NotBlank
    public String symbol;

    @Positive
    public int quantity;

    @NonNull
    @Positive
    public BigDecimal averagePrice;
}
