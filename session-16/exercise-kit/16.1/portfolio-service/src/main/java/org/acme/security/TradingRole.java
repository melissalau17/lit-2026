package org.acme.security;

// Different user roles in a trading system
public enum TradingRole {
    TRADER,            // Can view portfolios and execute trades
    ANALYST,           // Can view data but not execute trades
    PORTFOLIO_MANAGER, // Can manage multiple portfolios
    RISK_OFFICER,      // Can view all positions and set risk limits
    ADMIN              // Full system access
}
