
package org.acme;

import io.quarkus.test.security.TestSecurity;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.CoreMatchers.is;
import static org.hamcrest.Matchers.greaterThan;

@TestSecurity(user = "test")
@QuarkusTest
class HoldingResourceTest {

    @Test
    void listReturnsSeedData() {

        given()
            .when().get("/api/holdings")
            .then()
            .statusCode(200)
            .body("size()", greaterThan(0));
    }

    @Test
    void createRejectsInvalidQuantity() {

        given()
            .contentType("application/json")
            .body("""
                {
                    "portfolioName": "growth",
                    "symbol": "AAPL",
                    "quantity": -5,
                    "averagePrice": 100
                }
                """)
            .when().post("/api/holdings")
            .then()
            .statusCode(400);
    }

    @Test
    void unknownHoldingIs404() {

        given()
            .when().get("/api/holdings/99999")
            .then()
            .statusCode(404)
            .body("error", is("NOT_FOUND"));
    }

    @Test
    void portfolioCostBasisIsCorrect() {

        given()
            .when()
            .get("/api/portfolios/growth/cost-basis")
            .then()
            .statusCode(200)
            .body("costBasis", is(15242.0f));
    }
}
