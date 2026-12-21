
package org.acme;

import io.quarkus.test.security.TestSecurity;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

@TestSecurity(user = "test")
@QuarkusTest
class HoldingGraphQLTest {

    @Test
    void queryReturnsOnlyRequestedFields() {

        String query = """
            {
              "query": "{ holdings(portfolio: \\"growth\\") { symbol quantity } }"
            }
            """;

        given()
            .contentType("application/json")
            .body(query)
        .when()
            .post("/graphql")
        .then()
            .statusCode(200)
            .body("errors", nullValue())
            .body("data.holdings", not(empty()))
            .body("data.holdings[0].symbol", notNullValue())
            .body("data.holdings[0]", not(hasKey("averagePrice")));
    }

    @Test
    void mutationCreatesHolding() {

        String mutation = """
            {
              "query": "mutation { openHolding(input: {portfolioName: \\"test\\", symbol: \\"NVDA\\", quantity: 3, averagePrice: 480.0}) { id symbol } }"
            }
            """;

        given()
            .contentType("application/json")
            .body(mutation)
        .when()
            .post("/graphql")
        .then()
            .statusCode(200)
            .body("errors", nullValue())
            .body("data.openHolding.id", notNullValue())
            .body("data.openHolding.symbol", is("NVDA"));
    }
}
