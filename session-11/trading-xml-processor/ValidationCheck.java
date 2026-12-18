import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.xml.sax.SAXException;

/**
 * Regression tests for position-level validation in DOM, SAX and StAX.
 * Calls the parser directly to exercise semantic validation independently of XSD.
 */
public class ValidationCheck {
    private static final String VALID_POSITION = """
            <Position>
                <Symbol>AAPL</Symbol>
                <Shares>100</Shares>
                <AveragePrice>150.25</AveragePrice>
                <CurrentPrice>155.50</CurrentPrice>
            </Position>
            """;

    private record TestCase(String name, String position, String expectedMessage) {}

    public static void main(String[] args) throws Exception {
        List<TestCase> cases = List.of(
                new TestCase("Blank symbol",
                        VALID_POSITION.replace("AAPL", " "),
                        "Symbol must not be blank"),
                new TestCase("Missing symbol",
                        VALID_POSITION.replace("<Symbol>AAPL</Symbol>", ""),
                        "Missing Symbol"),
                new TestCase("Non-numeric shares",
                        VALID_POSITION.replace("<Shares>100</Shares>", "<Shares>abc</Shares>"),
                        "Shares must be an integer in the 32-bit range: abc"),
                new TestCase("Out-of-range shares",
                        VALID_POSITION.replace("<Shares>100</Shares>", "<Shares>2147483648</Shares>"),
                        "Shares must be an integer in the 32-bit range: 2147483648"),
                new TestCase("Negative shares",
                        VALID_POSITION.replace("<Shares>100</Shares>", "<Shares>-2</Shares>"),
                        "Shares must be greater than zero: -2"),
                new TestCase("Zero shares",
                        VALID_POSITION.replace("<Shares>100</Shares>", "<Shares>0</Shares>"),
                        "Shares must be greater than zero: 0"),
                new TestCase("Invalid average price",
                        VALID_POSITION.replace("150.25", "abc"),
                        "AveragePrice must be a number: abc"),
                new TestCase("Zero average price",
                        VALID_POSITION.replace("150.25", "0"),
                        "AveragePrice must be finite and greater than zero: 0.0"),
                new TestCase("Invalid current price",
                        VALID_POSITION.replace("155.50", "abc"),
                        "CurrentPrice must be a number: abc"),
                new TestCase("Non-finite current price",
                        VALID_POSITION.replace("155.50", "NaN"),
                        "CurrentPrice must be finite and greater than zero: NaN"),
                new TestCase("Negative current price",
                        VALID_POSITION.replace("155.50", "-1.5"),
                        "CurrentPrice must be finite and greater than zero: -1.5"),
                new TestCase("Missing current price",
                        VALID_POSITION.replace("<CurrentPrice>155.50</CurrentPrice>", ""),
                        "Missing CurrentPrice"));

        TradingXMLProcessor processor = new TradingXMLProcessor();
        int passed = 0;
        for (TradingXMLProcessor.ParserType parser : TradingXMLProcessor.ParserType.values()) {
            for (TestCase test : cases) {
                Path file = Files.createTempFile("trading-validation-", ".xml");
                try {
                    Files.writeString(file, """
                            <TradingData>
                                <Portfolio id="P001" owner="Test">
                            """ + test.position() + VALID_POSITION + """
                                </Portfolio>
                            </TradingData>
                            """);

                    String expected = "P001 position 1: " + test.expectedMessage();
                    try {
                        processor.parsePortfolios(file.toString(), parser, false);
                        throw new AssertionError(parser + " accepted invalid position: " + test.name());
                    } catch (SAXException ex) {
                        check(expected.equals(ex.getMessage()),
                                parser + " unexpected error: " + ex.getMessage());
                    }
                    passed++;

                    TradingXMLProcessor.ParseResult recovered =
                            processor.parsePortfolios(file.toString(), parser, true);
                    check(recovered.warnings().equals(List.of(expected)),
                            parser + " unexpected recovery warnings: " + recovered.warnings());
                    check(recovered.portfolios().size() == 1,
                            parser + " should recover one portfolio");
                    TradingXMLProcessor.Portfolio portfolio = recovered.portfolios().get(0);
                    check(portfolio.getPositions().equals(List.of(
                            new TradingXMLProcessor.Position("AAPL", 100, 150.25, 155.50))),
                            parser + " should keep only the valid position");
                    check(portfolio.getTotalValue() == 15550.0 && portfolio.getProfitLoss() == 525.0,
                            parser + " incorrect totals after recovery");
                    passed++;
                    System.out.println("PASS " + parser + ": " + test.name()
                            + " (strict and recovery)");
                } finally {
                    Files.deleteIfExists(file);
                }
            }
        }
        int total = cases.size() * TradingXMLProcessor.ParserType.values().length * 2;
        System.out.printf("%n%d/%d validation checks passed.%n", passed, total);
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError(message);
        }
    }
}
