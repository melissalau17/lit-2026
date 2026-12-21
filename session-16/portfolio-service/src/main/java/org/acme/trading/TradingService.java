package org.acme.trading;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response.Status;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import org.acme.entity.Holding;
import org.acme.security.AuditService;

@ApplicationScoped
public class TradingService {

    @Inject
    AuditService audit;

    // Kept in memory for this exercise, so it resets on restart.
    // A real system stores it in the database.
    private volatile SystemConfig config = new SystemConfig(1000, true);

    public Portfolio portfolioFor(Long id, String username, boolean manager) {
        Portfolio p = Portfolio.findById(id);
        if (p == null) {
            throw new NotFoundException();
        }
        if (!manager && !p.owner.equals(username)) {
            audit.log(username, "DENIED", false);
            throw new ForbiddenException();
        }
        return p;
    }

    @Transactional
    public TradeExecution execute(TradeRequest req, String username, boolean manager) {
        if (!config.tradingEnabled()) {
            throw new WebApplicationException("Trading is disabled", Status.SERVICE_UNAVAILABLE);
        }
        if (req.quantity() > config.maxOrderSize()) {
            throw new BadRequestException("Order is larger than " + config.maxOrderSize() + " shares");
        }

        Portfolio p = portfolioFor(req.portfolioId(), username, manager);
        String symbol = req.symbol().toUpperCase();
        BigDecimal tradeValue = req.price().multiply(BigDecimal.valueOf(req.quantity()));
        Holding h = Holding.find("portfolioName = ?1 and symbol = ?2", p.name, symbol)
                .firstResult();

        if ("BUY".equals(req.side())) {
            if (h == null) {
                h = new Holding();
                h.portfolioName = p.name;
                h.symbol = symbol;
                h.quantity = 0;
                h.averagePrice = BigDecimal.ZERO;
            }
            // new average price = (old cost + new cost) / new quantity
            BigDecimal totalCost = h.costBasis().add(tradeValue);
            h.quantity += req.quantity();
            h.averagePrice = totalCost.divide(BigDecimal.valueOf(h.quantity), 2, RoundingMode.HALF_UP);
            h.persist();
        } else {
            if (h == null || h.quantity < req.quantity()) {
                throw new BadRequestException("Not enough " + symbol + " shares to sell");
            }
            h.quantity -= req.quantity();
            if (h.quantity == 0) {
                h.delete();
            }
        }

        audit.log(username, "TRADE", true);
        return new TradeExecution(p.id, symbol, req.side(), req.quantity(),
                tradeValue, LocalDateTime.now());
    }

    public RiskMetrics riskMetrics() {
        List<Holding> holdings = Holding.listAll();
        BigDecimal exposure = holdings.stream()
                .map(Holding::costBasis)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new RiskMetrics(exposure, holdings.size());
    }

    public void updateConfig(SystemConfig newConfig, String username) {
        config = newConfig;
        audit.log(username, "CONFIG", true);
    }
}
