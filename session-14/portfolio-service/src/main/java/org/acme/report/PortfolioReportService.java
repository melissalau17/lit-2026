
package org.acme.report;

import io.agroal.api.AgroalDataSource;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

@ApplicationScoped
public class PortfolioReportService {

    @Inject
    AgroalDataSource dataSource;

    public BigDecimal totalCostBasis(String portfolioName) {

        String sql = """
            SELECT COALESCE(SUM(quantity * averagePrice), 0)
            FROM Holding
            WHERE portfolioName = ?
            """;

        try (
            Connection conn = dataSource.getConnection();
            PreparedStatement ps = conn.prepareStatement(sql)
        ) {

            ps.setString(1, portfolioName);

            try (ResultSet rs = ps.executeQuery()) {

                return rs.next()
                    ? rs.getBigDecimal(1)
                    : BigDecimal.ZERO;
            }

        } catch (SQLException e) {
            throw new IllegalStateException(
                "Failed to calculate cost basis", e
            );
        }
    }
}
