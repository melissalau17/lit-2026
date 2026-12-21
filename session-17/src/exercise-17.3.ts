// Exercise 17.3: Advanced Trading Platform with Async Operations
// This is an educational simulator, not a live brokerage or price feed.
export interface StockPrice {
    symbol: string;
    price: number;
    timestamp: number;
    volume: number;
}

export interface Order {
    id: string;
    symbol: string;
    quantity: number;
    orderType: 'market' | 'limit';
    side: 'buy' | 'sell';
    limitPrice?: number;
    status: 'pending' | 'filled' | 'cancelled' | 'rejected';
    executionPrice?: number;
    rejectionReason?: string;
}

export interface Position {
    symbol: string;
    quantity: number;
    averageCost: number;
    currentPrice: number;
    unrealizedPnL: number;
}

export interface PortfolioPerformance {
    balance: number;
    positionsValue: number;
    totalValue: number;
    totalPnL: number;
    positions: Position[];
}

export interface PlatformOptions {
    priceIntervalMs?: number;
    executionDelayMs?: number;
    priceSource?: (symbol: string) => number;
}

type PriceCallback = (price: StockPrice) => void;
const roundMoney = (value: number): number => Math.round(value * 100) / 100;
const delay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

function normalizeSymbol(symbol: string): string {
    if (typeof symbol !== 'string' || !symbol.trim()) throw new Error('Symbol is required');
    return symbol.trim().toUpperCase();
}

export class AdvancedTradingPlatform {
    private balance: number;
    private positions = new Map<string, Position>();
    private orders = new Map<string, Order>();
    private priceCache = new Map<string, StockPrice>();
    private priceUpdateCallbacks = new Map<string, Set<PriceCallback>>();
    private priceStreams = new Map<string, ReturnType<typeof setInterval>>();
    private inFlight = new Set<string>();
    private nextOrderId = 1;
    private readonly priceIntervalMs: number;
    private readonly executionDelayMs: number;
    private readonly priceSource: (symbol: string) => number;

    constructor(initialBalance: number, options: PlatformOptions = {}) {
        if (!Number.isFinite(initialBalance) || initialBalance < 0) {
            throw new Error('Initial balance must be non-negative and finite');
        }
        this.balance = roundMoney(initialBalance);
        this.priceIntervalMs = options.priceIntervalMs ?? 1000;
        this.executionDelayMs = options.executionDelayMs ?? 100;
        this.priceSource = options.priceSource ?? (() => roundMoney(100 + Math.random() * 60));
        if (!Number.isFinite(this.priceIntervalMs) || this.priceIntervalMs <= 0 ||
            !Number.isFinite(this.executionDelayMs) || this.executionDelayMs < 0) {
            throw new Error('Invalid timing options');
        }
    }

    subscribeToPrice(symbol: string, callback: PriceCallback): () => void {
        symbol = normalizeSymbol(symbol);
        let callbacks = this.priceUpdateCallbacks.get(symbol);
        const startStream = !callbacks;
        if (!callbacks) {
            callbacks = new Set<PriceCallback>();
            this.priceUpdateCallbacks.set(symbol, callbacks);
        }
        // Each subscription has its own wrapper, so repeated callbacks can unsubscribe independently.
        const listener: PriceCallback = price => callback(price);
        callbacks.add(listener);
        if (startStream) this.startPriceStream(symbol);

        let active = true;
        return () => {
            if (!active) return;
            active = false;
            const current = this.priceUpdateCallbacks.get(symbol);
            if (!current) return;
            current.delete(listener);
            if (current.size === 0) {
                this.priceUpdateCallbacks.delete(symbol);
                this.stopPriceStream(symbol);
            }
        };
    }

    private startPriceStream(symbol: string): void {
        const tick = (): void => {
            try {
                const price = this.priceSource(symbol);
                void this.publishPrice(symbol, price, Math.floor(Math.random() * 1_000_000))
                    .catch(error => console.error('Price update failed:', error));
            } catch (error) {
                console.error('Price source failed:', error);
            }
        };
        this.priceStreams.set(symbol, setInterval(tick, this.priceIntervalMs));
        tick(); // Publish the first quote immediately.
    }

    private stopPriceStream(symbol: string): void {
        const stream = this.priceStreams.get(symbol);
        if (stream !== undefined) {
            clearInterval(stream);
            this.priceStreams.delete(symbol);
        }
    }

    // A manual quote is also useful for deterministic tests.
    async publishPrice(symbol: string, price: number, volume: number = 0): Promise<void> {
        symbol = normalizeSymbol(symbol);
        if (!Number.isFinite(price) || price <= 0) throw new Error('Invalid stock price');
        if (!Number.isSafeInteger(volume) || volume < 0) throw new Error('Invalid volume');
        const quote: StockPrice = { symbol, price, timestamp: Date.now(), volume };
        this.priceCache.set(symbol, quote);

        for (const callback of [...(this.priceUpdateCallbacks.get(symbol) ?? [])]) {
            try {
                callback({ ...quote });
            } catch (error) {
                console.error('Price subscriber failed:', error);
            }
        }
        await this.checkLimitOrders(symbol);
    }

    async placeOrder(
        symbol: string,
        quantity: number,
        orderType: Order['orderType'],
        side: Order['side'],
        limitPrice?: number
    ): Promise<Order> {
        symbol = normalizeSymbol(symbol);
        if (!Number.isSafeInteger(quantity) || quantity <= 0) {
            throw new Error('Quantity must be a positive integer');
        }
        if (orderType !== 'market' && orderType !== 'limit') throw new Error('Invalid order type');
        if (side !== 'buy' && side !== 'sell') throw new Error('Invalid order side');
        if (orderType === 'limit' &&
            (limitPrice === undefined || !Number.isFinite(limitPrice) || limitPrice <= 0)) {
            throw new Error('Limit price must be positive and finite');
        }

        const order: Order = {
            id: 'ORD-' + this.nextOrderId++,
            symbol,
            quantity,
            orderType,
            side,
            limitPrice: orderType === 'limit' ? limitPrice : undefined,
            status: 'pending'
        };
        this.orders.set(order.id, order);
        const quote = this.priceCache.get(symbol);
        if (orderType === 'market' || (quote && this.canFill(order, quote.price))) {
            await this.executeOrder(order);
        }
        return { ...order };
    }

    getOrder(orderId: string): Order | undefined {
        const order = this.orders.get(orderId);
        return order ? { ...order } : undefined;
    }

    private canFill(order: Order, price: number): boolean {
        if (order.orderType === 'market') return true;
        const limit = order.limitPrice;
        if (limit === undefined) return false;
        return order.side === 'buy' ? price <= limit : price >= limit;
    }

    private reject(order: Order, reason: string): void {
        order.status = 'rejected';
        order.rejectionReason = reason;
    }

    private async executeOrder(order: Order): Promise<void> {
        if (order.status !== 'pending' || this.inFlight.has(order.id)) return;
        this.inFlight.add(order.id); // Lock the order before yielding to the event loop.
        try {
            await delay(this.executionDelayMs);
            // Cancellation and current market price must be checked again after waiting.
            if (order.status !== 'pending') return;

            const quote = this.priceCache.get(order.symbol);
            if (!quote) {
                this.reject(order, 'No price data');
                return;
            }
            if (!this.canFill(order, quote.price)) return;

            const totalCost = roundMoney(order.quantity * quote.price);
            if (!Number.isFinite(totalCost)) {
                this.reject(order, 'Trade cost is too large');
                return;
            }

            // No await between this funds/shares check and state update.
            // Concurrent executions cannot spend the same cash or shares twice.
            if (order.side === 'buy') {
                if (totalCost > this.balance) {
                    this.reject(order, 'Insufficient funds');
                    return;
                }
                this.balance = roundMoney(this.balance - totalCost);
                this.updatePosition(order.symbol, order.quantity, quote.price);
            } else {
                const position = this.positions.get(order.symbol);
                if (!position || position.quantity < order.quantity) {
                    this.reject(order, 'Insufficient shares');
                    return;
                }
                this.balance = roundMoney(this.balance + totalCost);
                this.updatePosition(order.symbol, -order.quantity, quote.price);
            }
            order.executionPrice = quote.price;
            order.status = 'filled';
        } finally {
            this.inFlight.delete(order.id);
        }
    }

    private async checkLimitOrders(symbol: string): Promise<void> {
        const quote = this.priceCache.get(symbol);
        if (!quote) return;
        const eligible = [...this.orders.values()].filter(order =>
            order.symbol === symbol && order.orderType === 'limit' &&
            order.status === 'pending' && this.canFill(order, quote.price)
        );
        await Promise.all(eligible.map(order => this.executeOrder(order)));
    }

    private updatePosition(symbol: string, quantityChange: number, price: number): void {
        const existing = this.positions.get(symbol);
        const quantity = (existing?.quantity ?? 0) + quantityChange;
        if (quantity === 0) {
            this.positions.delete(symbol);
            return;
        }
        const averageCost = !existing ? price : quantityChange > 0
            ? (existing.averageCost * existing.quantity + price * quantityChange) / quantity
            : existing.averageCost;
        this.positions.set(symbol, {
            symbol,
            quantity,
            averageCost,
            currentPrice: price,
            unrealizedPnL: roundMoney((price - averageCost) * quantity)
        });
    }

    async getPortfolioPerformance(): Promise<PortfolioPerformance> {
        const positions: Position[] = [...this.positions.values()].map(position => {
            const currentPrice = this.priceCache.get(position.symbol)?.price ?? position.currentPrice;
            return {
                ...position,
                currentPrice,
                unrealizedPnL: roundMoney((currentPrice - position.averageCost) * position.quantity)
            };
        });
        const positionsValue = roundMoney(positions.reduce((sum, p) => sum + p.currentPrice * p.quantity, 0));
        const totalPnL = roundMoney(positions.reduce((sum, p) => sum + p.unrealizedPnL, 0));
        return {
            balance: this.balance,
            positionsValue,
            totalValue: roundMoney(this.balance + positionsValue),
            totalPnL, // Unrealized P/L of open positions, not cumulative realized profit.
            positions
        };
    }

    cancelOrder(orderId: string): boolean {
        const order = this.orders.get(orderId);
        if (!order || order.status !== 'pending') return false;
        order.status = 'cancelled';
        return true;
    }

    dispose(): void {
        for (const symbol of this.priceStreams.keys()) this.stopPriceStream(symbol);
        this.priceUpdateCallbacks.clear();
        for (const order of this.orders.values()) {
            if (order.status === 'pending') this.cancelOrder(order.id);
        }
    }
}
