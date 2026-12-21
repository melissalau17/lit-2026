// Exercise 17.2: TypeScript Trading System
export type TradeSide = 'buy' | 'sell';

export interface Trade {
    id: number;
    symbol: string;
    quantity: number;
    price: number;
    type: TradeSide;
    timestamp: Date;
    totalCost: number;
}

export interface PortfolioHolding {
    quantity: number;
    currentPrice: number;
    value: number;
}

export interface PortfolioSummary {
    balance: number;
    holdings: Record<string, PortfolioHolding>;
    totalValue: number;
    totalTrades: number;
}

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

export class TypeScriptTradingCalculator {
    private balance: number;
    private trades: Trade[] = [];
    private portfolio = new Map<string, number>();

    constructor(initialBalance: number = 0) {
        if (!Number.isFinite(initialBalance) || initialBalance < 0) {
            throw new Error('Initial balance must be non-negative and finite');
        }
        this.balance = roundMoney(initialBalance);
    }

    executeTrade(symbol: string, quantity: number, price: number, type: TradeSide = 'buy'): Trade {
        if (typeof symbol !== 'string' || !symbol.trim()) {
            throw new Error('Symbol is required');
        }
        symbol = symbol.trim().toUpperCase();
        if (!Number.isSafeInteger(quantity) || quantity <= 0) {
            throw new Error('Quantity must be a positive integer');
        }
        if (!Number.isFinite(price) || price <= 0) {
            throw new Error('Price must be positive and finite');
        }
        if (type !== 'buy' && type !== 'sell') {
            throw new Error('Trade type must be buy or sell');
        }

        const totalCost = roundMoney(quantity * price);
        if (!Number.isFinite(totalCost)) throw new Error('Trade cost is too large');
        if (type === 'buy' && this.balance < totalCost) {
            throw new Error('Insufficient balance');
        }
        if (type === 'sell' && (this.portfolio.get(symbol) ?? 0) < quantity) {
            throw new Error('Insufficient shares');
        }

        this.balance = roundMoney(this.balance + (type === 'buy' ? -totalCost : totalCost));
        const trade: Trade = {
            id: this.trades.length + 1,
            symbol,
            quantity: type === 'buy' ? quantity : -quantity,
            price,
            type,
            timestamp: new Date(),
            totalCost
        };
        this.trades.push(trade);
        this.updatePortfolio(symbol, quantity, type);
        return trade;
    }

    private updatePortfolio(symbol: string, quantity: number, type: TradeSide): void {
        const currentQuantity = this.portfolio.get(symbol) ?? 0;
        const newQuantity = currentQuantity + (type === 'buy' ? quantity : -quantity);
        if (newQuantity === 0) this.portfolio.delete(symbol);
        else this.portfolio.set(symbol, newQuantity);
    }

    calculatePortfolioValue(currentPrices: Record<string, number>): number {
        return this.getPortfolioSummary(currentPrices).totalValue;
    }

    getPortfolioSummary(currentPrices: Record<string, number>): PortfolioSummary {
        const holdings: Record<string, PortfolioHolding> = {};
        let totalValue = this.balance;

        for (const [symbol, quantity] of this.portfolio) {
            const currentPrice = currentPrices[symbol];
            if (!Number.isFinite(currentPrice) || currentPrice < 0) {
                throw new Error('Missing or invalid market price for ' + symbol);
            }
            const value = roundMoney(quantity * currentPrice);
            Object.defineProperty(holdings, symbol, {
                value: { quantity, currentPrice, value }, enumerable: true
            });
            totalValue += value;
        }

        return {
            balance: this.balance,
            holdings,
            totalValue: roundMoney(totalValue),
            totalTrades: this.trades.length
        };
    }
}
