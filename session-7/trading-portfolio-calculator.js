
 // 1. Store multiple stocks
let portfolio = [
    { symbol: "AAPL", shares: 100, buyPrice: 140.00, currentPrice: 150.25 },
    { symbol: "GOOGL", shares: 50, buyPrice: 2800.00, currentPrice: 2850.00 },
    { symbol: "MSFT", shares: 200, buyPrice: 300.00, currentPrice: 310.50 }
];

// 2. Variables for portfolio totals
let totalInvestment = 0;
let totalPortfolioValue = 0;

// Format numbers as US dollars
function formatMoney(amount) {
    return "$" + amount.toFixed(2);
}

console.log("=== TRADING PORTFOLIO REPORT ===");

// 3. Calculate performance for each stock
for (let stock of portfolio) {
    let investment = stock.shares * stock.buyPrice;
    let currentValue = stock.shares * stock.currentPrice;
    let profitLoss = currentValue - investment;
    let profitLossPercent = (profitLoss / investment) * 100;

    // Update portfolio totals
    totalInvestment += investment;
    totalPortfolioValue += currentValue;

    // Display individual stock performance
    console.log("----------------------------");
    console.log("Stock: " + stock.symbol);
    console.log("Shares: " + stock.shares);
    console.log("Investment: " + formatMoney(investment));
    console.log("Current Value: " + formatMoney(currentValue));
    console.log("Profit/Loss: " + formatMoney(profitLoss));
    console.log("Return: " + profitLossPercent.toFixed(2) + "%");
}

// 4. Calculate overall portfolio performance
let totalProfitLoss = totalPortfolioValue - totalInvestment;
let overallReturn = (totalProfitLoss / totalInvestment) * 100;

// 5. Display formatted summary
console.log("============================");
console.log("PORTFOLIO SUMMARY");
console.log("============================");
console.log("Total Investment: " + formatMoney(totalInvestment));
console.log("Total Portfolio Value: " + formatMoney(totalPortfolioValue));
console.log("Total Profit/Loss: " + formatMoney(totalProfitLoss));
console.log("Overall Return: " + overallReturn.toFixed(2) + "%");
