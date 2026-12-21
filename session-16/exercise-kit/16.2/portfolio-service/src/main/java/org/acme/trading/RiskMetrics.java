package org.acme.trading;

import java.math.BigDecimal;

public record RiskMetrics(
        BigDecimal totalExposure,   // cost basis of all holdings
        int openPositions) {}       // number of holdings
