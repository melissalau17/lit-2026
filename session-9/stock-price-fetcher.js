class StockPriceFetcher {
    constructor() {
        this.cache = {};
        this.observers = [];
    }

    // 1. Fetch a single stock price
    async fetchPrice(symbol) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                const prices = {
                    AAPL: 155.30,
                    GOOGL: 150.00,
                    MSFT: 310.50,
                    TSLA: 250.00
                };

                if (!Object.hasOwn(prices, symbol)) {
                    reject(new Error("Stock symbol not found"));
                    return;
                }

                // Simulate price fluctuations
                let change = (Math.random() - 0.5) * 0.02;
                let price = prices[symbol] * (1 + change);

                const data = {
                    symbol: symbol,
                    price: Number(price.toFixed(2)),
                    timestamp: new Date()
                };

                this.cache[symbol] = data;

                resolve(data);

            }, Math.random() * 1000);
        });
    }

    // 2. Fetch multiple prices in parallel
    async fetchMultiplePrices(symbols) {
        try {
            const prices = await Promise.all(
                symbols.map(symbol => this.fetchPrice(symbol))
            );

            return prices;

        } catch (error) {
            console.error("Fetching error:", error.message);
            throw error;
        }
    }

    // 3. Subscribe an observer
    subscribe(observer) {
        this.observers.push(observer);
    }

    // Notify all observers
    notifyObservers(prices) {
        for (let observer of this.observers) {
            observer(prices);
        }
    }

    // 4. Start periodic updates
    startUpdates(symbols, interval = 5000) {
        let updating = false;
        let stopped = false;

        const update = async () => {
            if (updating || stopped) return;

            updating = true;

            try {
                const prices = await this.fetchMultiplePrices(symbols);

                if (!stopped) {
                    this.notifyObservers(prices);
                }

            } catch (error) {
                console.error("Update failed:", error.message);
            } finally {
                updating = false;
            }
        };

        // Fetch immediately
        update();

        // Continue fetching periodically
        const intervalId = setInterval(update, interval);

        // Return a function to stop updates
        return () => {
            stopped = true;
            clearInterval(intervalId);
        };
    }
}

// === Usage example ===

const fetcher = new StockPriceFetcher();

fetcher.subscribe(prices => {
    console.log("Latest stock prices:");
    console.table(prices);
});

const stopUpdates = fetcher.startUpdates(
    ["AAPL", "GOOGL", "TSLA"],
    5000
);

// Stop after 30 seconds
setTimeout(() => {
    stopUpdates();
    console.log("Stock price monitoring stopped.");
}, 30000);