class PortfolioManager {
    constructor() {
        this.stocks = [];
        this.initialInvestment = 0;
        this.cash = 0;
        this.realizedProfitLoss = 0;
    }

    // 1. Add a stock
    addStock(symbol, shares, purchasePrice) {
        if (
            !Number.isFinite(shares) ||
            !Number.isFinite(purchasePrice) ||
            shares <= 0 ||
            purchasePrice <= 0
        ) {
            throw new Error("Invalid shares or purchase price");
        }

        if (this.stocks.some(stock => stock.symbol === symbol)) {
            throw new Error("Stock already exists in portfolio");
        }

        let stock = {
            symbol: symbol,
            shares: shares,
            purchasePrice: purchasePrice,
            currentPrice: purchasePrice
        };

        this.stocks.push(stock);
        this.initialInvestment += shares * purchasePrice;
    }

    // 2. Remove (sell) a stock
    removeStock(symbol) {
        let index = this.stocks.findIndex(
            stock => stock.symbol === symbol
        );

        if (index === -1) {
            throw new Error("Stock not found");
        }

        let stock = this.stocks[index];

        this.cash += stock.shares * stock.currentPrice;
        this.realizedProfitLoss += this.calculateProfitLoss(stock);

        this.stocks.splice(index, 1);
    }

    // Update a stock's current market price
    updatePrice(symbol, newPrice) {
        if (!Number.isFinite(newPrice) || newPrice <= 0) {
            throw new Error("Invalid stock price");
        }

        let stock = this.stocks.find(
            stock => stock.symbol === symbol
        );

        if (!stock) {
            throw new Error("Stock not found");
        }

        stock.currentPrice = newPrice;
    }

    // 3. Calculate total value of held stocks
    calculateTotalValue() {
        let total = 0;

        for (let stock of this.stocks) {
            total += stock.shares * stock.currentPrice;
        }

        return total;
    }

    // 4. Calculate profit/loss for an individual stock
    calculateProfitLoss(stock) {
        return (
            stock.currentPrice - stock.purchasePrice
        ) * stock.shares;
    }

    // 5. Calculate overall portfolio performance
    calculatePerformance() {
        let stockValue = this.calculateTotalValue();
        let totalValue = stockValue + this.cash;
        let profitLoss = totalValue - this.initialInvestment;

        let returnPercentage = this.initialInvestment > 0
            ? (profitLoss / this.initialInvestment) * 100
            : 0;

        return {
            initialInvestment: this.initialInvestment,
            stockValue: stockValue,
            cash: this.cash,
            totalValue: totalValue,
            profitLoss: profitLoss,
            realizedProfitLoss: this.realizedProfitLoss,
            unrealizedProfitLoss: profitLoss - this.realizedProfitLoss,
            returnPercentage: returnPercentage
        };
    }

    // 6. Generate portfolio report
    generateReport() {
        let report = [];

        for (let stock of this.stocks) {
            report.push({
                symbol: stock.symbol,
                shares: stock.shares,
                purchasePrice: stock.purchasePrice,
                currentPrice: stock.currentPrice,
                marketValue: stock.shares * stock.currentPrice,
                profitLoss: this.calculateProfitLoss(stock)
            });
        }

        console.log("=== PORTFOLIO REPORT ===");
        console.table(report);

        let performance = this.calculatePerformance();

        console.log("Initial investment: $" +
            performance.initialInvestment.toFixed(2));

        console.log("Stock holdings: $" +
            performance.stockValue.toFixed(2));

        console.log("Cash: $" +
            performance.cash.toFixed(2));

        console.log("Total portfolio value: $" +
            performance.totalValue.toFixed(2));

        console.log("Profit/Loss: $" +
            performance.profitLoss.toFixed(2));

        console.log("Portfolio return: " +
            performance.returnPercentage.toFixed(2) + "%");
    }
}

// === Usage example ===

let portfolio = new PortfolioManager();

try {
    portfolio.addStock("AAPL", 10, 150);
    portfolio.addStock("GOOGL", 5, 100);
    portfolio.addStock("TSLA", 4, 200);

    portfolio.updatePrice("AAPL", 170);
    portfolio.updatePrice("GOOGL", 90);
    portfolio.updatePrice("TSLA", 220);

    portfolio.generateReport();

    // Sell GOOGL
    portfolio.removeStock("GOOGL");

    portfolio.generateReport();

} catch (error) {
    console.error("Error:", error.message);
}