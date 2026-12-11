INSERT INTO Holding
(id, portfolioName, symbol, quantity, averagePrice)
VALUES (1, 'growth', 'AAPL', 50, 172.40);

INSERT INTO Holding
(id, portfolioName, symbol, quantity, averagePrice)
VALUES (2, 'growth', 'MSFT', 20, 331.10);

UPDATE Holding_SEQ SET next_val = 53;