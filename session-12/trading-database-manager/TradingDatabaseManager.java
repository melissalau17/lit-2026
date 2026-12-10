import java.sql.*;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import java.util.TreeMap;
import java.util.Locale;
import java.util.Objects;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Comprehensive Trading Database Manager
 * Manages database operations for a trading system including portfolios, stocks, positions, and trades.
 */
public class TradingDatabaseManager {
    private final String dbUrl;
    private final String username;
    private final String password;
    
    // Constructor
    public TradingDatabaseManager(String dbUrl, String username, String password) {
        this.dbUrl = dbUrl;
        this.username = username;
        this.password = password;
    }
    
    // ============================================
    // 1. DATABASE TABLE CREATION
    // ============================================
    
    /**
     * Creates all required database tables for the trading system
     */
    public void createTables() throws SQLException {
        Connection conn = null;
        Statement stmt = null;
        
        try {
            conn = getConnection();
            stmt = conn.createStatement();
            
            // Create portfolios table
            String createPortfolios = """
                CREATE TABLE IF NOT EXISTS portfolios (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    user_id INT NOT NULL,
                    name VARCHAR(100) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    INDEX idx_user_id (user_id)
                ) ENGINE=InnoDB
                """;
            stmt.executeUpdate(createPortfolios);
            System.out.println("✓ Portfolios table created");
            
            // Create stocks table
            String createStocks = """
                CREATE TABLE IF NOT EXISTS stocks (
                    symbol VARCHAR(10) PRIMARY KEY,
                    name VARCHAR(100) NOT NULL,
                    sector VARCHAR(50),
                    industry VARCHAR(100),
                    INDEX idx_sector (sector)
                ) ENGINE=InnoDB
                """;
            stmt.executeUpdate(createStocks);
            System.out.println("✓ Stocks table created");
            
            // Create positions table
            String createPositions = """
                CREATE TABLE IF NOT EXISTS positions (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    portfolio_id INT NOT NULL,
                    stock_symbol VARCHAR(10) NOT NULL,
                    shares INT NOT NULL CHECK (shares > 0),
                    average_price DECIMAL(18,6) NOT NULL CHECK (average_price > 0),
                    current_price DECIMAL(10,2) NOT NULL CHECK (current_price > 0),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
                    FOREIGN KEY (stock_symbol) REFERENCES stocks(symbol),
                    UNIQUE KEY unique_position (portfolio_id, stock_symbol),
                    INDEX idx_portfolio (portfolio_id)
                ) ENGINE=InnoDB
                """;
            stmt.executeUpdate(createPositions);
            System.out.println("✓ Positions table created");
            
            // Create trades table
            String createTrades = """
                CREATE TABLE IF NOT EXISTS trades (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    portfolio_id INT NOT NULL,
                    stock_symbol VARCHAR(10) NOT NULL,
                    quantity INT NOT NULL CHECK (quantity > 0),
                    price DECIMAL(10,2) NOT NULL CHECK (price > 0),
                    trade_type ENUM('BUY', 'SELL') NOT NULL,
                    realized_profit_loss DECIMAL(25,6) NOT NULL DEFAULT 0,
                    trade_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
                    FOREIGN KEY (stock_symbol) REFERENCES stocks(symbol),
                    INDEX idx_portfolio_date (portfolio_id, trade_date),
                    INDEX idx_symbol (stock_symbol)
                ) ENGINE=InnoDB
                """;
            stmt.executeUpdate(createTrades);
            System.out.println("✓ Trades table created");
            
            System.out.println("\n✓ All tables created successfully!");
            
        } finally {
            closeResources(conn, stmt, null);
        }
    }
    
    // ============================================
    // 2. CRUD OPERATIONS - PORTFOLIOS
    // ============================================
    
    /**
     * Creates a new portfolio with validation
     */
    public int createPortfolio(int userId, String name) throws SQLException {
        // Data validation
        if (userId <= 0) {
            throw new IllegalArgumentException("User ID must be positive");
        }
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Portfolio name cannot be empty");
        }
        
        String sql = "INSERT INTO portfolios (user_id, name) VALUES (?, ?)";
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            
            stmt.setInt(1, userId);
            stmt.setString(2, name.trim());
            
            int rowsAffected = stmt.executeUpdate();
            
            if (rowsAffected > 0) {
                ResultSet rs = stmt.getGeneratedKeys();
                if (rs.next()) {
                    int portfolioId = rs.getInt(1);
                    System.out.println("✓ Portfolio created with ID: " + portfolioId);
                    return portfolioId;
                }
            }
            
            throw new SQLException("Failed to create portfolio");
        }
    }
    
    /**
     * Retrieves a portfolio by ID
     */
    public Optional<Portfolio> getPortfolio(int portfolioId) throws SQLException {
        String sql = "SELECT id, user_id, name, created_at, updated_at FROM portfolios WHERE id = ?";
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setInt(1, portfolioId);
            ResultSet rs = stmt.executeQuery();
            
            if (rs.next()) {
                Portfolio portfolio = new Portfolio(
                    rs.getInt("id"),
                    rs.getInt("user_id"),
                    rs.getString("name"),
                    rs.getTimestamp("created_at").toLocalDateTime(),
                    rs.getTimestamp("updated_at").toLocalDateTime()
                );
                return Optional.of(portfolio);
            }
            
            return Optional.empty();
        }
    }
    
    /**
     * Updates portfolio name
     */
    public boolean updatePortfolioName(int portfolioId, String newName) throws SQLException {
        if (newName == null || newName.trim().isEmpty()) {
            throw new IllegalArgumentException("Portfolio name cannot be empty");
        }
        
        String sql = "UPDATE portfolios SET name = ? WHERE id = ?";
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, newName.trim());
            stmt.setInt(2, portfolioId);
            
            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;
        }
    }
    
    /**
     * Deletes a portfolio (cascades to positions and trades)
     */
    public boolean deletePortfolio(int portfolioId) throws SQLException {
        String sql = "DELETE FROM portfolios WHERE id = ?";
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setInt(1, portfolioId);
            int rowsAffected = stmt.executeUpdate();
            
            if (rowsAffected > 0) {
                System.out.println("✓ Portfolio deleted: " + portfolioId);
                return true;
            }
            return false;
        }
    }
    
    // ============================================
    // 3. CRUD OPERATIONS - STOCKS
    // ============================================
    
    /**
     * Creates a new stock entry
     */
    public boolean createStock(String symbol, String name, String sector, String industry) 
            throws SQLException {
        // Data validation
        if (symbol == null || symbol.trim().isEmpty()) {
            throw new IllegalArgumentException("Stock symbol cannot be empty");
        }
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Stock name cannot be empty");
        }
        
        String sql = "INSERT INTO stocks (symbol, name, sector, industry) VALUES (?, ?, ?, ?)";
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, normalizeSymbol(symbol));
            stmt.setString(2, name.trim());
            stmt.setString(3, sector != null ? sector.trim() : null);
            stmt.setString(4, industry != null ? industry.trim() : null);
            
            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;
        }
    }
    
    /**
     * Retrieves stock information
     */
    public Optional<Stock> getStock(String symbol) throws SQLException {
        String sql = "SELECT symbol, name, sector, industry FROM stocks WHERE symbol = ?";
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, normalizeSymbol(symbol));
            ResultSet rs = stmt.executeQuery();
            
            if (rs.next()) {
                Stock stock = new Stock(
                    rs.getString("symbol"),
                    rs.getString("name"),
                    rs.getString("sector"),
                    rs.getString("industry")
                );
                return Optional.of(stock);
            }
            
            return Optional.empty();
        }
    }
    
    // ============================================
    // 4. TRANSACTION SUPPORT - EXECUTE TRADE
    // ============================================
    
    /**
     * Executes a trade with full transaction support
     * Updates position and records trade in a single transaction
     */
    public boolean executeTrade(int portfolioId, String stockSymbol, int quantity,
                                double price, TradeType tradeType) throws SQLException {
        if (portfolioId <= 0 || quantity <= 0) {
            throw new IllegalArgumentException("Portfolio ID and quantity must be positive");
        }
        String symbol = normalizeSymbol(stockSymbol);
        BigDecimal executionPrice = money(price);
        Objects.requireNonNull(tradeType, "Trade type is required");

        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try {
                // Lock the portfolio row first, even if the position does not exist yet.
                try (PreparedStatement stmt = conn.prepareStatement(
                        "SELECT id FROM portfolios WHERE id = ? FOR UPDATE")) {
                    stmt.setInt(1, portfolioId);
                    try (ResultSet rs = stmt.executeQuery()) {
                        if (!rs.next()) throw new SQLException("Portfolio does not exist");
                    }
                }
                requireStock(conn, symbol);

                int oldShares = 0;
                BigDecimal average = BigDecimal.ZERO;
                try (PreparedStatement stmt = conn.prepareStatement("""
                        SELECT shares, average_price FROM positions
                        WHERE portfolio_id = ? AND stock_symbol = ? FOR UPDATE
                        """)) {
                    stmt.setInt(1, portfolioId);
                    stmt.setString(2, symbol);
                    try (ResultSet rs = stmt.executeQuery()) {
                        if (rs.next()) {
                            oldShares = rs.getInt("shares");
                            average = rs.getBigDecimal("average_price");
                        }
                    }
                }

                BigDecimal realized = BigDecimal.ZERO;
                int remaining;
                if (tradeType == TradeType.BUY) {
                    remaining = Math.addExact(oldShares, quantity);
                    average = average.multiply(BigDecimal.valueOf(oldShares))
                        .add(executionPrice.multiply(BigDecimal.valueOf(quantity)))
                        .divide(BigDecimal.valueOf(remaining), 6, RoundingMode.HALF_UP);
                } else {
                    if (quantity > oldShares) throw new SQLException("Insufficient shares to sell");
                    remaining = oldShares - quantity;
                    realized = executionPrice.subtract(average)
                        .multiply(BigDecimal.valueOf(quantity));
                }

                // Execute exactly one position mutation. Never store a zero-share row.
                if (remaining == 0) {
                    try (PreparedStatement stmt = conn.prepareStatement(
                            "DELETE FROM positions WHERE portfolio_id = ? AND stock_symbol = ?")) {
                        stmt.setInt(1, portfolioId);
                        stmt.setString(2, symbol);
                        stmt.executeUpdate();
                    }
                } else if (oldShares == 0) {
                    try (PreparedStatement stmt = conn.prepareStatement("""
                            INSERT INTO positions (portfolio_id, stock_symbol, shares, average_price, current_price)
                            VALUES (?, ?, ?, ?, ?)
                            """)) {
                        stmt.setInt(1, portfolioId);
                        stmt.setString(2, symbol);
                        stmt.setInt(3, remaining);
                        stmt.setBigDecimal(4, average);
                        stmt.setBigDecimal(5, executionPrice);
                        stmt.executeUpdate();
                    }
                } else {
                    try (PreparedStatement stmt = conn.prepareStatement("""
                            UPDATE positions SET shares = ?, average_price = ?, current_price = ?
                            WHERE portfolio_id = ? AND stock_symbol = ?
                            """)) {
                        stmt.setInt(1, remaining);
                        stmt.setBigDecimal(2, average);
                        stmt.setBigDecimal(3, executionPrice);
                        stmt.setInt(4, portfolioId);
                        stmt.setString(5, symbol);
                        stmt.executeUpdate();
                    }
                }

                try (PreparedStatement stmt = conn.prepareStatement("""
                        INSERT INTO trades (portfolio_id, stock_symbol, quantity, price, trade_type, realized_profit_loss)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """)) {
                    stmt.setInt(1, portfolioId);
                    stmt.setString(2, symbol);
                    stmt.setInt(3, quantity);
                    stmt.setBigDecimal(4, executionPrice);
                    stmt.setString(5, tradeType.name());
                    stmt.setBigDecimal(6, realized);
                    stmt.executeUpdate();
                }
                conn.commit();
                System.out.println("Trade executed: " + tradeType + " " + quantity + " " + symbol);
                return true;
            } catch (SQLException | RuntimeException e) {
                rollback(conn, e);
                throw e;
            }
        }
    }

    private static void rollback(Connection conn, Exception cause) {
        try {
            conn.rollback();
            System.err.println("Transaction rolled back: " + cause.getMessage());
        } catch (SQLException ex) {
            cause.addSuppressed(ex);
        }
    }

    private static String normalizeSymbol(String symbol) {
        if (symbol == null || !symbol.trim().toUpperCase(Locale.ROOT).matches("[A-Z0-9.\\-]{1,10}")) {
            throw new IllegalArgumentException("Invalid stock symbol");
        }
        return symbol.trim().toUpperCase(Locale.ROOT);
    }

    private static BigDecimal money(double price) {
        if (!Double.isFinite(price) || price <= 0) throw new IllegalArgumentException("Invalid price");
        BigDecimal value = BigDecimal.valueOf(price).setScale(2, RoundingMode.HALF_UP);
        if (value.signum() <= 0 || value.precision() > 10) throw new IllegalArgumentException("Price outside supported range");
        return value;
    }

    private static void requireStock(Connection conn, String symbol) throws SQLException {
        try (PreparedStatement stmt = conn.prepareStatement("SELECT symbol FROM stocks WHERE symbol = ?")) {
            stmt.setString(1, symbol);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) throw new SQLException("Unknown stock: " + symbol);
            }
        }
    }

    // ============================================
    // 5. REPORTING QUERIES
    // ============================================
    
    /**
     * Gets portfolio summary with all positions
     */
    public PortfolioSummary getPortfolioSummary(int portfolioId) throws SQLException {
        String sql = """
            SELECT 
                p.stock_symbol,
                s.name as stock_name,
                p.shares,
                p.average_price,
                p.current_price,
                (p.shares * p.current_price) as current_value,
                (p.shares * (p.current_price - p.average_price)) as profit_loss,
                ((p.current_price - p.average_price) / p.average_price * 100) as return_percent
            FROM positions p
            JOIN stocks s ON p.stock_symbol = s.symbol
            WHERE p.portfolio_id = ?
            ORDER BY current_value DESC
            """;
        
        List<PositionSummary> positions = new ArrayList<>();
        double totalValue = 0.0;
        double totalCost = 0.0;
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setInt(1, portfolioId);
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                PositionSummary pos = new PositionSummary(
                    rs.getString("stock_symbol"),
                    rs.getString("stock_name"),
                    rs.getInt("shares"),
                    rs.getDouble("average_price"),
                    rs.getDouble("current_price"),
                    rs.getDouble("current_value"),
                    rs.getDouble("profit_loss"),
                    rs.getDouble("return_percent")
                );
                positions.add(pos);
                totalValue += pos.currentValue;
                totalCost += pos.shares * pos.averagePrice;
            }
        }
        
        double totalProfitLoss = totalValue - totalCost;
        double totalReturnPercent = totalCost > 0 ? (totalProfitLoss / totalCost * 100) : 0;
        
        return new PortfolioSummary(positions, totalValue, totalProfitLoss, totalReturnPercent);
    }
    
    /**
     * Gets trade history with pagination
     */
    public List<TradeRecord> getTradeHistory(int portfolioId, int limit, int offset) 
            throws SQLException {
        if (limit <= 0 || offset < 0) throw new IllegalArgumentException("Invalid pagination");
        String sql = """
            SELECT 
                t.id, t.stock_symbol, s.name as stock_name,
                t.quantity, t.price, t.trade_type, t.trade_date
            FROM trades t
            JOIN stocks s ON t.stock_symbol = s.symbol
            WHERE t.portfolio_id = ?
            ORDER BY t.trade_date DESC, t.id DESC
            LIMIT ? OFFSET ?
            """;
        
        List<TradeRecord> trades = new ArrayList<>();
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setInt(1, portfolioId);
            stmt.setInt(2, limit);
            stmt.setInt(3, offset);
            
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                TradeRecord trade = new TradeRecord(
                    rs.getInt("id"),
                    rs.getString("stock_symbol"),
                    rs.getString("stock_name"),
                    rs.getInt("quantity"),
                    rs.getDouble("price"),
                    TradeType.valueOf(rs.getString("trade_type")),
                    rs.getTimestamp("trade_date").toLocalDateTime()
                );
                trades.add(trade);
            }
        }
        
        return trades;
    }
    
    /**
     * Gets top performing stocks in portfolio
     */
    public List<PositionSummary> getTopPerformers(int portfolioId, int limit) throws SQLException {
        if (limit <= 0) throw new IllegalArgumentException("Limit must be positive");
        String sql = """
            SELECT 
                p.stock_symbol,
                s.name as stock_name,
                p.shares,
                p.average_price,
                p.current_price,
                (p.shares * p.current_price) as current_value,
                (p.shares * (p.current_price - p.average_price)) as profit_loss,
                ((p.current_price - p.average_price) / p.average_price * 100) as return_percent
            FROM positions p
            JOIN stocks s ON p.stock_symbol = s.symbol
            WHERE p.portfolio_id = ?
            ORDER BY return_percent DESC
            LIMIT ?
            """;
        
        List<PositionSummary> topPerformers = new ArrayList<>();
        
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setInt(1, portfolioId);
            stmt.setInt(2, limit);
            
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                PositionSummary pos = new PositionSummary(
                    rs.getString("stock_symbol"),
                    rs.getString("stock_name"),
                    rs.getInt("shares"),
                    rs.getDouble("average_price"),
                    rs.getDouble("current_price"),
                    rs.getDouble("current_value"),
                    rs.getDouble("profit_loss"),
                    rs.getDouble("return_percent")
                );
                topPerformers.add(pos);
            }
        }
        
        return topPerformers;
    }
    
    // 6. Additional exercise features
    public List<Portfolio> getPortfoliosByUser(int userId) throws SQLException {
        if (userId <= 0) throw new IllegalArgumentException("Invalid user ID");
        List<Portfolio> result = new ArrayList<>();
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement("""
                 SELECT id, user_id, name, created_at, updated_at FROM portfolios
                 WHERE user_id = ? ORDER BY id
                 """)) {
            stmt.setInt(1, userId);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) result.add(new Portfolio(rs.getInt("id"), rs.getInt("user_id"),
                    rs.getString("name"), rs.getTimestamp("created_at").toLocalDateTime(),
                    rs.getTimestamp("updated_at").toLocalDateTime()));
            }
        }
        return result;
    }

    public record SectorAllocation(String sector, BigDecimal marketValue, double percent) {}

    public List<SectorAllocation> getSectorDiversification(int portfolioId) throws SQLException {
        Map<String, BigDecimal> values = new TreeMap<>();
        BigDecimal total = BigDecimal.ZERO;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement("""
                 SELECT COALESCE(s.sector, 'Unknown') AS sector,
                        SUM(p.shares * p.current_price) AS market_value
                 FROM positions p JOIN stocks s ON p.stock_symbol = s.symbol
                 WHERE p.portfolio_id = ? GROUP BY COALESCE(s.sector, 'Unknown')
                 """)) {
            stmt.setInt(1, portfolioId);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    BigDecimal value = rs.getBigDecimal("market_value");
                    values.put(rs.getString("sector"), value);
                    total = total.add(value);
                }
            }
        }
        List<SectorAllocation> result = new ArrayList<>();
        for (var entry : values.entrySet()) {
            double percent = total.signum() == 0 ? 0 : entry.getValue().doubleValue() / total.doubleValue() * 100;
            result.add(new SectorAllocation(entry.getKey(), entry.getValue(), percent));
        }
        return result;
    }

    public record DailyProfitLoss(LocalDate date, int buys, int sells, BigDecimal realizedProfitLoss) {}

    // Daily realized P/L only. Daily mark-to-market P/L requires historical prices.
    public DailyProfitLoss getDailyProfitLoss(int portfolioId, LocalDate date) throws SQLException {
        Objects.requireNonNull(date, "Date required");
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement("""
                 SELECT COALESCE(SUM(CASE WHEN trade_type = 'BUY' THEN 1 ELSE 0 END), 0) AS buys,
                        COALESCE(SUM(CASE WHEN trade_type = 'SELL' THEN 1 ELSE 0 END), 0) AS sells,
                        COALESCE(SUM(realized_profit_loss), 0) AS pnl
                 FROM trades WHERE portfolio_id = ? AND trade_date >= ? AND trade_date < ?
                 """)) {
            stmt.setInt(1, portfolioId);
            stmt.setTimestamp(2, Timestamp.valueOf(date.atStartOfDay()));
            stmt.setTimestamp(3, Timestamp.valueOf(date.plusDays(1).atStartOfDay()));
            try (ResultSet rs = stmt.executeQuery()) {
                rs.next();
                return new DailyProfitLoss(date, rs.getInt("buys"), rs.getInt("sells"), rs.getBigDecimal("pnl"));
            }
        }
    }

    // Update the market price of each symbol across all portfolios in one transaction.
    public int[] batchUpdatePrices(Map<String, Double> prices) throws SQLException {
        Objects.requireNonNull(prices, "Prices required");
        Map<String, BigDecimal> validated = new TreeMap<>();
        for (var entry : prices.entrySet()) {
            String symbol = normalizeSymbol(entry.getKey());
            BigDecimal price = money(entry.getValue());
            if (validated.putIfAbsent(symbol, price) != null)
                throw new IllegalArgumentException("Duplicate symbol: " + symbol);
        }
        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement stmt = conn.prepareStatement(
                    "UPDATE positions SET current_price = ? WHERE stock_symbol = ?")) {
                for (var entry : validated.entrySet()) {
                    requireStock(conn, entry.getKey());
                    stmt.setBigDecimal(1, entry.getValue());
                    stmt.setString(2, entry.getKey());
                    stmt.addBatch();
                }
                int[] results = stmt.executeBatch();
                conn.commit();
                return results;
            } catch (SQLException | RuntimeException e) {
                rollback(conn, e);
                throw e;
            }
        }
    }

    public boolean updateStock(String symbol, String name, String sector, String industry) throws SQLException {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("Stock name required");
        try (Connection conn = getConnection(); PreparedStatement stmt = conn.prepareStatement(
                "UPDATE stocks SET name = ?, sector = ?, industry = ? WHERE symbol = ?")) {
            stmt.setString(1, name.trim()); stmt.setString(2, sector); stmt.setString(3, industry);
            stmt.setString(4, normalizeSymbol(symbol)); return stmt.executeUpdate() > 0;
        }
    }

    public boolean deleteStock(String symbol) throws SQLException {
        try (Connection conn = getConnection(); PreparedStatement stmt = conn.prepareStatement(
                "DELETE FROM stocks WHERE symbol = ?")) {
            stmt.setString(1, normalizeSymbol(symbol)); return stmt.executeUpdate() > 0;
        }
    }

    public static void main(String[] args) throws SQLException {
        String password = System.getenv("TRADING_DB_PASSWORD");
        if (password == null) throw new IllegalArgumentException("Set TRADING_DB_PASSWORD first");
        TradingDatabaseManager manager = new TradingDatabaseManager(
            System.getenv().getOrDefault("TRADING_DB_URL", "jdbc:mysql://localhost:3306/trading_db"),
            System.getenv().getOrDefault("TRADING_DB_USER", "trading_user"), password);
        manager.createTables();
        String[][] stocks = {
            {"AAPL", "Apple", "Technology", "Consumer Electronics"},
            {"JPM", "JPMorgan Chase", "Financials", "Banking"},
            {"XOM", "Exxon Mobil", "Energy", "Oil and Gas"},
            {"JNJ", "Johnson & Johnson", "Healthcare", "Pharmaceuticals"},
            {"WMT", "Walmart", "Consumer Staples", "Retail"}
        };
        for (String[] stock : stocks) {
            if (manager.getStock(stock[0]).isEmpty()) manager.createStock(stock[0], stock[1], stock[2], stock[3]);
        }
        int id = manager.createPortfolio(1, "Investment Demo");
        manager.updatePortfolioName(id, "Diversified Portfolio");
        System.out.println("Portfolio: " + manager.getPortfolio(id).orElseThrow().name);
        manager.executeTrade(id, "AAPL", 10, 150, TradeType.BUY);
        manager.executeTrade(id, "AAPL", 5, 160, TradeType.BUY);
        manager.executeTrade(id, "JPM", 10, 200, TradeType.BUY);
        manager.executeTrade(id, "XOM", 20, 100, TradeType.BUY);
        manager.executeTrade(id, "JNJ", 10, 150, TradeType.BUY);
        manager.executeTrade(id, "WMT", 10, 90, TradeType.BUY);
        manager.executeTrade(id, "AAPL", 3, 170, TradeType.SELL);
        manager.executeTrade(id, "XOM", 5, 110, TradeType.SELL);
        // Test a complete liquidation without a zero-share update.
        manager.executeTrade(id, "WMT", 10, 95, TradeType.SELL);
        manager.executeTrade(id, "WMT", 10, 90, TradeType.BUY);
        int before = manager.getTradeHistory(id, 100, 0).size();
        double beforeValue = manager.getPortfolioSummary(id).totalValue;
        try {
            manager.executeTrade(id, "AAPL", 100, 170, TradeType.SELL);
            throw new AssertionError("Oversell unexpectedly succeeded");
        } catch (SQLException expected) {
            if (!"Insufficient shares to sell".equals(expected.getMessage())) throw expected;
            System.out.println("Expected error: " + expected.getMessage());
        }
        if (before != manager.getTradeHistory(id, 100, 0).size()
                || Double.compare(beforeValue, manager.getPortfolioSummary(id).totalValue) != 0)
            throw new AssertionError("Rollback failed");
        System.out.println("Rollback verified: history and holdings unchanged.");
        manager.batchUpdatePrices(Map.of("AAPL", 175.0, "JPM", 210.0, "XOM", 112.0, "JNJ", 145.0, "WMT", 95.0));
        manager.getPortfolioSummary(id).printSummary();
        System.out.println("Trade history:");
        manager.getTradeHistory(id, 20, 0).forEach(System.out::println);
        System.out.println("Top performers:");
        manager.getTopPerformers(id, 3).forEach(System.out::println);
        System.out.println("User portfolios: " + manager.getPortfoliosByUser(1).size());
        System.out.println("Sector diversification:");
        manager.getSectorDiversification(id).forEach(a -> System.out.printf("%s: $%s (%.2f%%)%n", a.sector(), a.marketValue(), a.percent()));
        System.out.println("Daily realized P/L: " + manager.getDailyProfitLoss(id, LocalDate.now()));
    }

    // ============================================
    // UTILITY METHODS
    // ============================================
    
    /**
     * Gets database connection
     */
    private Connection getConnection() throws SQLException {
        return DriverManager.getConnection(dbUrl, username, password);
    }
    
    /**
     * Closes database resources safely
     */
    private void closeResources(Connection conn, Statement stmt, ResultSet rs) {
        if (rs != null) {
            try {
                rs.close();
            } catch (SQLException e) {
                System.err.println("Error closing ResultSet: " + e.getMessage());
            }
        }
        if (stmt != null) {
            try {
                stmt.close();
            } catch (SQLException e) {
                System.err.println("Error closing Statement: " + e.getMessage());
            }
        }
        if (conn != null) {
            try {
                conn.close();
            } catch (SQLException e) {
                System.err.println("Error closing Connection: " + e.getMessage());
            }
        }
    }

// ============================================
// SUPPORTING CLASSES
// ============================================

public enum TradeType {
    BUY, SELL
}

public static class Portfolio {
    final int id;
    final int userId;
    final String name;
    final LocalDateTime createdAt;
    final LocalDateTime updatedAt;
    
    Portfolio(int id, int userId, String name, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
}

public static class Stock {
    final String symbol;
    final String name;
    final String sector;
    final String industry;
    
    Stock(String symbol, String name, String sector, String industry) {
        this.symbol = symbol;
        this.name = name;
        this.sector = sector;
        this.industry = industry;
    }
}

public static class PositionSummary {
    final String symbol;
    final String stockName;
    final int shares;
    final double averagePrice;
    final double currentPrice;
    final double currentValue;
    final double profitLoss;
    final double returnPercent;
    
    PositionSummary(String symbol, String stockName, int shares, double averagePrice,
                   double currentPrice, double currentValue, double profitLoss, double returnPercent) {
        this.symbol = symbol;
        this.stockName = stockName;
        this.shares = shares;
        this.averagePrice = averagePrice;
        this.currentPrice = currentPrice;
        this.currentValue = currentValue;
        this.profitLoss = profitLoss;
        this.returnPercent = returnPercent;
    }
    
    @Override
    public String toString() {
        return String.format("%s (%s): %d shares @ $%.2f | Current: $%.2f | P/L: $%.2f (%.2f%%)",
            symbol, stockName, shares, averagePrice, currentPrice, profitLoss, returnPercent);
    }
}

public static class PortfolioSummary {
    final List<PositionSummary> positions;
    final double totalValue;
    final double totalProfitLoss;
    final double totalReturnPercent;
    
    PortfolioSummary(List<PositionSummary> positions, double totalValue, 
                    double totalProfitLoss, double totalReturnPercent) {
        this.positions = positions;
        this.totalValue = totalValue;
        this.totalProfitLoss = totalProfitLoss;
        this.totalReturnPercent = totalReturnPercent;
    }
    
    public void printSummary() {
        System.out.println("\n=== Portfolio Summary ===");
        System.out.printf("Total Value: $%.2f%n", totalValue);
        System.out.printf("Total P/L: $%.2f (%.2f%%)%n", totalProfitLoss, totalReturnPercent);
        System.out.println("\nPositions:");
        positions.forEach(System.out::println);
    }
}

public static class TradeRecord {
    final int id;
    final String symbol;
    final String stockName;
    final int quantity;
    final double price;
    final TradeType tradeType;
    final LocalDateTime tradeDate;
    
    TradeRecord(int id, String symbol, String stockName, int quantity, 
               double price, TradeType tradeType, LocalDateTime tradeDate) {
        this.id = id;
        this.symbol = symbol;
        this.stockName = stockName;
        this.quantity = quantity;
        this.price = price;
        this.tradeType = tradeType;
        this.tradeDate = tradeDate;
    }
    
    @Override
    public String toString() {
        return String.format("[%d] %s: %s %d shares of %s (%s) @ $%.2f",
            id, tradeDate, tradeType, quantity, symbol, stockName, price);
    }
}


}
