package org.acme.trading;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public record TradeRequest(
        @NotNull Long portfolioId,
        @NotBlank String symbol,
        @Positive int quantity,
        @NotNull @Pattern(regexp = "BUY|SELL") String side,
        @NotNull @Positive BigDecimal price) {}      // price per share
