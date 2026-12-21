package org.acme.trading;

import static io.restassured.RestAssured.given;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

@QuarkusTest
class TradingResourceTest {

    static final String TRADE_JSON = """
        {"portfolioId":1,"symbol":"AAPL","quantity":10,"side":"BUY","price":180.00}
        """;

    @Test
    @TestSecurity(user = "trader1", roles = "TRADER")   // owner of portfolio 1
    void traderReadsOwnPortfolio() {
        given().when().get("/api/trading/portfolio/1")
            .then().statusCode(200);
    }

    @Test
    @TestSecurity(user = "analyst1", roles = "ANALYST") // logged in, wrong role
    void analystCannotTrade() {
        given().contentType(ContentType.JSON).body(TRADE_JSON)
            .when().post("/api/trading/trade")
            .then().statusCode(403);
    }

    @Test                                               // no user at all
    void anonymousGets401() {
        given().when().get("/api/trading/portfolio/1")
            .then().statusCode(401);
    }
}
