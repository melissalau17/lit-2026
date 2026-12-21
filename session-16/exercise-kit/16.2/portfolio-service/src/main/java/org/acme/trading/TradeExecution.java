package org.acme.trading;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TradeExecution(
        Long portfolioId,
        String symbol,
        String side,
        int quantity,
        BigDecimal totalCost,
        LocalDateTime executedAt) {}
