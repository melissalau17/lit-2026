package org.acme.trading;

import jakarta.validation.constraints.Positive;

public record SystemConfig(
        @Positive int maxOrderSize,   // most shares allowed in one trade
        boolean tradingEnabled) {}
