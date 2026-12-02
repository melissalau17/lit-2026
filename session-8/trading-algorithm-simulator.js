function simulateTradingAlgorithm() {
    const initialCapital = 10000;
    let capital = initialCapital;
    let shares = 0;
    let averagePrice = 0;
    let portfolioValues = [];
    let totalPrice = 0;

    let prices = generateDailyPrices(30);

    for (let day = 0; day < prices.length; day++) {
        const price = prices[day];

        // Calculate average price from previous days
        if (day > 0) {
            averagePrice = totalPrice / day;

            // Buy shares
            if (shouldBuy(price, averagePrice) && capital >= price) {
                let sharesToBuy = Math.floor(capital / price);

                shares += sharesToBuy;
                capital -= sharesToBuy * price;

            // Sell shares
            } else if (shouldSell(price, averagePrice) && shares > 0) {
                capital += shares * price;
                shares = 0;
            }
        }

        // Update total price for the next iteration
        totalPrice += price;

        // Track daily portfolio value
        portfolioValues.push(
            calculatePortfolioValue(capital, shares, price)
        );
    }

    const finalValue = calculatePortfolioValue(
        capital, shares, prices[prices.length - 1]
    );

    console.log("Final portfolio value:", finalValue.toFixed(2));
    console.log("Profit/Loss:", (finalValue - initialCapital).toFixed(2));

    return portfolioValues;
}

// Generate simulated daily prices
function generateDailyPrices(days) {
    let prices = [];
    let price = 100;

    for (let i = 0; i < days; i++) {
        let change = (Math.random() - 0.5) * 0.1;

        price = price * (1 + change);
        prices.push(price);
    }

    return prices;
}

// Decide whether to buy
function shouldBuy(price, averagePrice) {
    return price < averagePrice * 0.98;
}

// Decide whether to sell
function shouldSell(price, averagePrice) {
    return price > averagePrice * 1.03;
}

// Calculate portfolio value
function calculatePortfolioValue(capital, shares, price) {
    return capital + shares * price;
}

simulateTradingAlgorithm();