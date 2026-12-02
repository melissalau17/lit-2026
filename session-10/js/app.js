
class TradingDashboard {
    constructor() {
        this.watchlist = [];
        this.refreshInterval = null;
        this.refreshing = false;
        this.adding = false;
        this.storageKey = 'tradingWatchlist';
        this.storageWarning = '';
        this.lastRefresh = null;
        this.init();
    }

    async init() {
        this.loadWatchlist();
        this.renderWatchlist();
        this.attachEventListeners();
        await this.refreshPrices();
        this.startAutoRefresh();
    }

    // Handle user interactions
    attachEventListeners() {
        const form = document.getElementById('add-stock-form');

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const input = document.getElementById('stock-symbol');
            const added = await this.addToWatchlist(
                input.value.trim().toUpperCase()
            );

            if (added) form.reset();
        });

        document.getElementById('refresh-button')
            .addEventListener('click', () => this.refreshPrices());

        document.getElementById('stock-container')
            .addEventListener('click', (event) => {
                const button = event.target.closest('button[data-symbol]');

                if (button) {
                    this.removeFromWatchlist(button.dataset.symbol);
                }
            });
    }

    // Add a stock to the watchlist
    async addToWatchlist(symbol) {
        if (this.adding) return false;

        if (!/^[A-Z]{1,10}$/.test(symbol)) {
            this.setStatus('Enter a valid stock symbol, such as AAPL.', true);
            return false;
        }

        if (this.watchlist.some(stock => stock.symbol === symbol)) {
            this.setStatus(`${symbol} is already in your watchlist.`, true);
            return false;
        }

        this.adding = true;
        document.getElementById('add-button').disabled = true;
        this.setStatus(`Fetching ${symbol}…`);

        try {
            const priceData = await fetchStockPrice(symbol);

            this.watchlist.push(priceData);
            this.saveWatchlist();
            this.renderWatchlist();

            this.setStatus(`${symbol} added to your watchlist.`);
            return true;

        } catch (error) {
            this.setStatus(
                `Failed to add ${symbol}: ${error.message}`, true
            );
            return false;

        } finally {
            this.adding = false;
            document.getElementById('add-button').disabled = false;
        }
    }

    // Remove a stock from the watchlist
    removeFromWatchlist(symbol) {
        this.watchlist = this.watchlist.filter(
            stock => stock.symbol !== symbol
        );

        this.saveWatchlist();
        this.renderWatchlist();
        this.setStatus(`${symbol} removed.`);
    }

    // Fetch updated stock prices
    async refreshPrices() {
        if (this.refreshing) return;

        if (this.watchlist.length === 0) {
            this.setStatus('Add a stock to begin monitoring.');
            return;
        }

        this.refreshing = true;
        document.getElementById('refresh-button').disabled = true;
        this.setStatus('Refreshing stock prices…');

        try {
            const symbols = this.watchlist.map(stock => stock.symbol);

            // Fetch prices concurrently
            const results = await Promise.allSettled(
                symbols.map(symbol => fetchStockPrice(symbol))
            );

            const updates = {};
            const failed = [];

            results.forEach((result, index) => {
                if (result.status === 'fulfilled') {
                    updates[symbols[index]] = result.value;
                } else {
                    failed.push(symbols[index]);
                }
            });

            // Update existing stocks without losing newly added stocks
            this.watchlist = this.watchlist.map(stock => {
                const next = updates[stock.symbol];

                return next && next.timestamp >= stock.timestamp
                    ? next
                    : stock;
            });

            if (Object.keys(updates).length > 0) {
                this.lastRefresh = Date.now();
            }

            this.saveWatchlist();
            this.renderWatchlist();

            if (failed.length) {
                this.setStatus(
                    `Could not refresh ${failed.join(', ')}. Previous quotes retained.`,
                    true
                );
            } else {
                this.setStatus('Prices refreshed successfully.');
            }

        } catch (error) {
            this.setStatus(`Refresh failed: ${error.message}`, true);

        } finally {
            this.refreshing = false;
            document.getElementById('refresh-button').disabled = false;
        }
    }

    // Display stocks on the dashboard
    renderWatchlist() {
        const container = document.getElementById('stock-container');

        container.replaceChildren();

        if (this.watchlist.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty';

            const heading = document.createElement('strong');
            heading.textContent = 'Your watchlist is empty';

            empty.append(heading, 'Add a demo stock above to get started.');
            container.append(empty);
        }

        for (const stock of this.watchlist) {
            const card = document.createElement('article');
            card.className = 'stock-card';

            card.innerHTML = `
                <div class="card-top">
                    <div>
                        <h3></h3>
                        <p class="company"></p>
                    </div>
                    <button type="button" class="remove">
                        Remove
                    </button>
                </div>
                <p class="price"></p>
                <p class="change"></p>
                <p class="timestamp"></p>
            `;

            card.querySelector('h3').textContent = stock.symbol;
            card.querySelector('.company').textContent = stock.name;

            card.querySelector('.price').textContent =
                `$${stock.price.toFixed(2)}`;

            const change = card.querySelector('.change');

            change.classList.add(
                stock.change >= 0 ? 'positive' : 'negative'
            );

            const sign = stock.change >= 0 ? '+' : '';

            change.textContent =
                `${sign}${stock.change.toFixed(2)} (${sign}${stock.changePercent.toFixed(2)}%) vs. demo reference`;

            card.querySelector('.timestamp').textContent =
                `Updated: ${new Date(stock.timestamp).toLocaleString()}`;

            const remove = card.querySelector('.remove');

            remove.dataset.symbol = stock.symbol;
            remove.setAttribute('aria-label', `Remove ${stock.symbol}`);

            container.append(card);
        }

        // Update dashboard statistics
        document.getElementById('stock-count').textContent =
            this.watchlist.length;

        document.getElementById('market-count').textContent =
            `${this.watchlist.filter(s => s.change > 0).length} / ${this.watchlist.filter(s => s.change < 0).length}`;

        document.getElementById('last-refresh').textContent =
            this.lastRefresh
                ? new Date(this.lastRefresh).toLocaleTimeString()
                : '—';
    }

    // Load watchlist from local storage
    loadWatchlist() {
        try {
            const saved = localStorage.getItem(this.storageKey);
            const parsed = saved ? JSON.parse(saved) : [];

            if (!Array.isArray(parsed)) {
                throw new Error('Invalid saved watchlist');
            }

            this.watchlist = parsed.filter(stock =>
                stock &&
                typeof stock.symbol === 'string' &&
                typeof stock.name === 'string' &&
                Number.isFinite(stock.price) &&
                stock.price > 0 &&
                Number.isFinite(stock.change) &&
                Number.isFinite(stock.changePercent) &&
                Number.isFinite(stock.timestamp)
            );

        } catch (error) {
            this.watchlist = [];
            this.storageWarning = 'Saved watchlist could not be loaded.';
        }
    }

    // Save watchlist to local storage
    saveWatchlist() {
        try {
            localStorage.setItem(
                this.storageKey,
                JSON.stringify(this.watchlist)
            );

            this.storageWarning = '';

        } catch (error) {
            this.storageWarning =
                'Watchlist could not be saved on this device.';
        }
    }

    // Display status or error messages
    setStatus(message, isError = false) {
        const status = document.getElementById('status');

        status.textContent = [message, this.storageWarning]
            .filter(Boolean)
            .join(' ');

        status.classList.toggle(
            'error',
            Boolean(isError || this.storageWarning)
        );
    }

    // Automatically refresh every 30 seconds
    startAutoRefresh() {
        clearInterval(this.refreshInterval);

        this.refreshInterval = setInterval(() => {
            this.refreshPrices();
        }, 30000);
    }
}

// Initialize dashboard when HTML is ready
document.addEventListener('DOMContentLoaded', () => {
    new TradingDashboard();
});
