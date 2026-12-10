# Session 12 — Trading System with Hibernate

Educational Java 17+ / Maven / MySQL project. All prices are fictional. This project uses the session's Hibernate 6.3.1.Final and MySQL Connector/J 8.2.0 versions for course compatibility, with Jakarta Persistence, HikariCP and Caffeine JCache. These are course-era dependencies, not a current production stack.

## Run on macOS

1. Start MySQL: `brew services start mysql` (skip if running).
2. From the extracted project directory, run `mysql -u root -p < setup.sql`. This creates `trading_orm_db` and grants your existing `trading_user` access. It assumes that user already exists from the JDBC assignment. If not, create it first with a strong unique password. Do not delete or reuse `trading_db`.
3. Check `mvn -v` and `java -version`; if Maven is missing, run `brew install maven`. Java 17+ is required.
4. Test `mysql -h 127.0.0.1 -P 3306 -u trading_user -p trading_orm_db` and type `exit;` after logging in.
5. Set the same trading user password in the terminal (not root): `export TRADING_DB_PASSWORD='your_actual_password'`. Do not commit a password to the project. Alternatively, in zsh use `read -rs 'TRADING_DB_PASSWORD?MySQL trading_user password: '; export TRADING_DB_PASSWORD; echo`.
6. In the directory containing `pom.xml`, run `mvn clean compile exec:java`. Maven downloads all dependencies automatically. No manually copied JAR is necessary.
7. Optional verification: log in with the command from step 4, run `SHOW TABLES; SELECT * FROM trades; SELECT COUNT(*) FROM stocks;`.

## Features and implementation decisions

- Eight entities: User, WatchList, Alert, TradingAccount, Portfolio, Trade, Position and Stock. User/Portfolio and WatchList/Stock are many-to-many. All mappings use field access with protected no-arg constructors.
- CRUD: create/read/update/delete a temporary account; deletion is intentionally limited to accounts without trade history.
- Trades: account cash, weighted-average holdings and trade audit rows commit together. The transaction locks the portfolio and then the account, rejects insufficient funds or shares, and deletes a fully sold position. A forced exception after flush and an oversell both test rollback. Position holdings belong to portfolios; accounts sharing a portfolio share its holdings. The demo uses separate trading portfolios per account. No fees, deposits, withdrawals, short selling, or live brokerage connectivity.
- Market quotes live only on Stock, so positions always derive market value from the current stock price rather than duplicating price columns. Weighted cost is rounded to eight decimal places, execution prices to two. Realized profit is stored on each trade.
- HQL: top ten stocks by number of trades (includes share count), negative unrealized portfolio returns for associated accounts, daily gross BUY+SELL share and notional volume in UTC. Negative returns are linked portfolio mark-to-market returns, not account cash-flow-adjusted performance.
- Criteria: optional account, ticker, type, start/end timestamps, minimum shares and price. End timestamp is exclusive.
- Batch: creates 1,100 synthetic stocks with assigned symbols, updates 1,103 stock prices in one transaction, flushes and clears every 50 rows. Hibernate's JDBC batch size is 50. Existing simulation symbols are reused.
- Cache: Caffeine JCache second-level READ_WRITE entity caching for Stock with @Version; compares 100 separate transactions with CacheMode.IGNORE vs a warmed CacheMode.NORMAL and prints actual elapsed times, SQL statement counts and cache hits/misses. It is not a rigorous microbenchmark. Cache is local to this app, and out-of-band SQL writes can stale it; tune capacity/expiry for production.
- Fetch strategies: explicit per-account trade query baseline (N+1), @BatchSize(20) for account trades, and JOIN FETCH. Hibernate statistics report prepared statement counts and time for the same six accounts. SQL logging can be switched on in hibernate.cfg.xml.
- Schema uses hbm2ddl.auto=update against a dedicated database. Repeated runs create new demo users/accounts/portfolios and trades, so global HQL report counts accumulate. Stock price changes affect earlier demo portfolios too. Use a fresh dedicated schema for first-run results.

## Verification status

Project sources and XML were reviewed and packaged, but Maven dependencies could not be downloaded in the authoring environment and a MySQL server was not available there. Compilation and end-to-end execution must be verified on your Mac. The program prints actual measurements when run; no benchmark numbers are prefilled.
