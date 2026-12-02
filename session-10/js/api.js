
// Simulated stock market data
const mockPrices = {
    AAPL: { name: 'Apple', base: 155.30 },
    GOOGL: { name: 'Alphabet', base: 150.00 },
    MSFT: { name: 'Microsoft', base: 310.50 },
    TSLA: { name: 'Tesla', base: 250.00 },
    AMZN: { name: 'Amazon', base: 180.00 }
};

// Simulate fetching stock prices from an API
async function fetchStockPrice(symbol) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {

            // Check whether the stock exists
            if (!Object.hasOwn(mockPrices, symbol)) {
                reject(
                    new Error(`Stock ${symbol} not found in the demo.`)
                );
                return;
            }

            const stock = mockPrices[symbol];

            // Simulate price fluctuations of approximately +/- 2%
            const price = Number(
                (
                    stock.base * (1 + (Math.random() - 0.5) * 0.04)
                ).toFixed(2)
            );

            // Calculate price change
            const change = Number(
                (price - stock.base).toFixed(2)
            );

            // Return stock information
            resolve({
                symbol: symbol,
                name: stock.name,
                price: price,
                change: change,
                changePercent: change / stock.base * 100,
                timestamp: Date.now()
            });

        }, 300 + Math.random() * 400);
    });
}
