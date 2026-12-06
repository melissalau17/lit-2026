
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import java.util.logging.Logger;
import java.util.logging.Level;

public class TradingSystem implements AutoCloseable {

    private static final Logger LOGGER =
        Logger.getLogger(TradingSystem.class.getName());

    // Immutable stock holding
    private record Position(int shares, double averagePrice) {}

    public record StockPosition(
        String symbol,
        int shares,
        double averagePrice,
        double currentPrice
    ) {
        public double currentValue() {
            return shares * currentPrice;
        }
    }

    public record PortfolioSummary(
        List<StockPosition> positions,
        double totalValue,
        double realizedProfitLoss
    ) {}

    // Shared portfolio data
    private final Map<String, Position> positions = new HashMap<>();
    private final Map<String, Double> marketPrices = new HashMap<>();

    // Synchronization mechanism
    private final ReentrantReadWriteLock lock =
        new ReentrantReadWriteLock();

    // Thread pools
    private final ExecutorService tradeExecutor =
        Executors.newFixedThreadPool(5);

    private final ExecutorService priceExecutor =
        Executors.newSingleThreadExecutor();

    private final ExecutorService valuationExecutor =
        Executors.newFixedThreadPool(2);

    private double realizedProfitLoss = 0;

    // 1. Buy stocks concurrently
    public CompletableFuture<Void> buy(
        String symbol, int quantity, double price
    ) {
        return runTask(tradeExecutor, "BUY " + symbol, () -> {

            String key = validateSymbol(symbol);
            validateTrade(quantity, price);

            withWriteLock(() -> {
                Position old = positions.get(key);

                if (old == null) {
                    positions.put(key, new Position(quantity, price));
                } else {
                    int total = Math.addExact(old.shares(), quantity);

                    double average = (
                        old.shares() * old.averagePrice()
                        + quantity * price
                    ) / total;

                    positions.put(key, new Position(total, average));
                }

                marketPrices.putIfAbsent(key, price);
            });
        });
    }

    // 2. Sell stocks concurrently
    public CompletableFuture<Void> sell(
        String symbol, int quantity, double price
    ) {
        return runTask(tradeExecutor, "SELL " + symbol, () -> {

            String key = validateSymbol(symbol);
            validateTrade(quantity, price);

            withWriteLock(() -> {
                Position old = positions.get(key);

                if (old == null || old.shares() < quantity) {
                    throw new IllegalArgumentException(
                        "Insufficient shares: " + key
                    );
                }

                realizedProfitLoss +=
                    (price - old.averagePrice()) * quantity;

                int remaining = old.shares() - quantity;

                if (remaining == 0) {
                    positions.remove(key);
                } else {
                    positions.put(
                        key,
                        new Position(remaining, old.averagePrice())
                    );
                }
            });
        });
    }

    // 3. Process incoming market price updates
    public CompletableFuture<Void> updatePrice(
        String symbol, double price
    ) {
        return runTask(priceExecutor, "PRICE " + symbol, () -> {

            String key = validateSymbol(symbol);
            validatePrice(price);

            withWriteLock(() -> marketPrices.put(key, price));
        });
    }

    // 4. Generate a consistent portfolio snapshot
    public PortfolioSummary getPortfolioSummary() {

        lock.readLock().lock();

        try {
            List<StockPosition> snapshot = new ArrayList<>();
            double total = 0;

            for (var entry : positions.entrySet()) {

                String symbol = entry.getKey();
                Position p = entry.getValue();

                double price = marketPrices.get(symbol);

                StockPosition stock = new StockPosition(
                    symbol,
                    p.shares(),
                    p.averagePrice(),
                    price
                );

                snapshot.add(stock);
                total += stock.currentValue();
            }

            snapshot.sort(
                Comparator.comparing(StockPosition::symbol)
            );

            return new PortfolioSummary(
                List.copyOf(snapshot),
                total,
                realizedProfitLoss
            );

        } finally {
            lock.readLock().unlock();
        }
    }

    // 5. Calculate portfolio value asynchronously
    public CompletableFuture<Double> calculatePortfolioValue() {

        return CompletableFuture.supplyAsync(
            () -> getPortfolioSummary().totalValue(),
            valuationExecutor
        );
    }

    // Helper: safely execute write operations
    private void withWriteLock(Runnable task) {

        lock.writeLock().lock();

        try {
            task.run();
        } finally {
            lock.writeLock().unlock();
        }
    }

    // 6. Error handling and logging
    private CompletableFuture<Void> runTask(
        ExecutorService executor,
        String description,
        Runnable task
    ) {
        return CompletableFuture.runAsync(() -> {
            try {
                task.run();

                LOGGER.info(
                    description + " completed on " +
                    Thread.currentThread().getName()
                );

            } catch (RuntimeException e) {
                LOGGER.log(
                    Level.WARNING,
                    description + " failed",
                    e
                );

                throw e;
            }
        }, executor);
    }

    // Input validation
    private static String validateSymbol(String symbol) {

        if (symbol == null || symbol.isBlank()) {
            throw new IllegalArgumentException("Symbol is required");
        }

        return symbol.trim().toUpperCase(Locale.ROOT);
    }

    private static void validatePrice(double price) {

        if (!Double.isFinite(price) || price <= 0) {
            throw new IllegalArgumentException(
                "Price must be finite and positive"
            );
        }
    }

    private static void validateTrade(int quantity, double price) {

        if (quantity <= 0) {
            throw new IllegalArgumentException(
                "Quantity must be positive"
            );
        }

        validatePrice(price);
    }

    // 7. Gracefully shut down all executors
    @Override
    public void close() {

        ExecutorService[] executors = {
            tradeExecutor,
            priceExecutor,
            valuationExecutor
        };

        for (ExecutorService executor : executors) {
            executor.shutdown();
        }

        try {
            for (ExecutorService executor : executors) {

                if (!executor.awaitTermination(5, TimeUnit.SECONDS)) {
                    executor.shutdownNow();
                }
            }

        } catch (InterruptedException e) {

            for (ExecutorService executor : executors) {
                executor.shutdownNow();
            }

            Thread.currentThread().interrupt();
        }
    }

    // Main program
    public static void main(String[] args) {

        try (TradingSystem system = new TradingSystem()) {

            // Submit multiple trades concurrently
            CompletableFuture.allOf(
                system.buy("AAPL", 10, 150),
                system.buy("AAPL", 5, 160),
                system.buy("MSFT", 8, 300)
            ).join();

            // Update market prices
            CompletableFuture<Void> prices =
                CompletableFuture.allOf(
                    system.updatePrice("AAPL", 170),
                    system.updatePrice("MSFT", 320)
                );

            // Calculate value concurrently with price updates
            CompletableFuture<Double> valuation =
                system.calculatePortfolioValue();

            CompletableFuture.allOf(prices, valuation).join();

            // Sell three shares
            system.sell("AAPL", 3, 170).join();

            // Generate final portfolio summary
            PortfolioSummary summary = system.getPortfolioSummary();

            for (StockPosition stock : summary.positions()) {

                System.out.printf(
                    "%s: %d shares, avg $%.2f, market $%.2f, value $%.2f%n",
                    stock.symbol(),
                    stock.shares(),
                    stock.averagePrice(),
                    stock.currentPrice(),
                    stock.currentValue()
                );
            }

            System.out.printf(
                "Total stock value: $%.2f%n",
                summary.totalValue()
            );

            System.out.printf(
                "Realized P/L: $%.2f%n",
                summary.realizedProfitLoss()
            );

        } catch (CompletionException e) {

            System.err.println(
                "Operation failed: " + e.getCause().getMessage()
            );
        }
    }
}
