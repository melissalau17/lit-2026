
package org.acme.entity;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Entity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

@Entity
public class Holding extends PanacheEntity {

    @NotBlank
    public String portfolioName;

    @NotBlank
    public String symbol;

    @Positive
    public int quantity;

    @NotNull
    @Positive
    public BigDecimal averagePrice;

    public static List<Holding> findByPortfolio(
        String portfolioName
    ) {
        return list("portfolioName", portfolioName);
    }

    public BigDecimal costBasis() {
        return averagePrice.multiply(
            BigDecimal.valueOf(quantity)
        );
    }
}
