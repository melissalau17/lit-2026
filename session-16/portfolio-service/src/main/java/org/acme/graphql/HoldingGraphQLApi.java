
package org.acme.graphql;

import jakarta.transaction.Transactional;
import jakarta.validation.Valid;

import org.acme.entity.Holding;
import org.eclipse.microprofile.graphql.*;

import java.util.List;

@GraphQLApi
public class HoldingGraphQLApi {

    @Query("holdings")
    @Description("List holdings, optionally filtered by portfolio name")
    public List<Holding> holdings(
        @Name("portfolio") String portfolio
    ) {

        if (portfolio == null || portfolio.isBlank()) {
            return Holding.listAll();
        }

        return Holding.findByPortfolio(portfolio);
    }

    @Query("holding")
    @Description("Find one holding by id")
    public Holding holding(
        @Name("id") @NonNull Long id
    ) {

        return Holding.findById(id);
    }

    @Mutation("openHolding")
    @Description("Create a new holding")
    @Transactional
    public Holding openHolding(
        @Name("input") @NonNull @Valid HoldingInput input
    ) {

        Holding h = new Holding();

        h.portfolioName = input.portfolioName;
        h.symbol = input.symbol;
        h.quantity = input.quantity;
        h.averagePrice = input.averagePrice;

        h.persist();

        return h;
    }

    @Mutation("closeHolding")
    @Description("Delete a holding")
    @Transactional
    public boolean closeHolding(
        @Name("id") @NonNull Long id
    ) {

        return Holding.deleteById(id);
    }
}
