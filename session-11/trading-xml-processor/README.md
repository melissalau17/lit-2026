# Trading XML Processor

**Exercise 11 — Java XML Processing and Performance Benchmarking**

A Java application that reads trading portfolio data using DOM, SAX, and StAX, validates XML files against an XSD schema, calculates portfolio metrics, and generates an XML report. The exercise compares the three XML parsing approaches on both a small sample and a dataset containing 100,000 positions.

## Features

- Parse trading portfolios with DOM, SAX, and StAX using a shared validation handler.
- Calculate current portfolio value, unrealized profit/loss, and position return percentage.
- Validate input and generated report XML against an XSD schema.
- Reject invalid position fields with descriptive error messages.
- Support strict parsing and recovery mode (skip invalid positions and collect warnings).
- Generate a large XML dataset automatically.
- Benchmark average parsing time and approximate JVM heap usage.
- Test validation behavior across all three parsers.

## Project structure

```text
trading-xml-processor/
├── TradingXMLProcessor.java    # Main application and parser implementations
├── ValidationCheck.java        # Automated validation regression checks
├── trading_data.xml           # Sample portfolio input
├── trading_data.xsd           # XML schema
├── .gitignore                  # Excludes build and generated files
└── README.md
```

The application generates `output_trading_data.xml` and `large_trading_data.xml` when executed.

## Requirements

- Java Development Kit (JDK) 17 or newer; Java 21 recommended.
- A terminal or IDE (for example, Visual Studio Code).
- No third-party dependencies. The program uses Java's built-in XML APIs.

Check your Java installation:

```bash
java -version
javac -version
```

## Getting started

From the project directory, compile and run:

```bash
javac TradingXMLProcessor.java ValidationCheck.java
java -Xmx512m TradingXMLProcessor
```

By default, the application reads `trading_data.xml` and `trading_data.xsd`. To use another input and schema:

```bash
java -Xmx512m TradingXMLProcessor custom_data.xml trading_data.xsd
```

The main program validates the input, parses and prints the portfolios with each parser, writes and validates the report, generates the 100,000-position dataset, validates it, and runs both benchmarks. Existing generated XML files are overwritten.

## Example input

```xml
<?xml version="1.0" encoding="UTF-8"?>
<TradingData>
    <Portfolio id="P001" owner="John Doe">
        <Position>
            <Symbol>AAPL</Symbol>
            <Shares>100</Shares>
            <AveragePrice>150.25</AveragePrice>
            <CurrentPrice>155.50</CurrentPrice>
        </Position>
        <Position>
            <Symbol>GOOGL</Symbol>
            <Shares>50</Shares>
            <AveragePrice>2850.00</AveragePrice>
            <CurrentPrice>2900.00</CurrentPrice>
        </Position>
    </Portfolio>
</TradingData>
```

Expected portfolio summary for all three parsers:

```text
P001 (John Doe): 2 positions, value=$160550.00, P/L=$3025.00
```

### Calculation formulas

- Current position value = shares × current price
- Unrealized profit/loss = shares × (current price − average price)
- Position return (%) = (current price / average price − 1) × 100

Portfolio totals are the sum of the corresponding position values.

## Parsing approaches

| Parser | Approach | Trade-off |
| --- | --- | --- |
| DOM | Builds a complete XML document tree in memory. | Convenient tree traversal, but higher memory overhead for large XML documents. |
| SAX | Pushes XML events to a callback-based handler. | Avoids holding a complete document tree, but requires event-driven state management. |
| StAX | Pulls XML events through a stream reader. | Avoids holding a complete document tree and gives the application control over iteration. |

All three implementations use the same position conversion and validation logic, reducing differences in business behavior. SAX and StAX still retain parsed portfolio and position objects in this implementation; they do not provide constant-memory end-to-end processing.

## Validation and testing

The application checks:

- Required fields are present and non-blank.
- Shares are valid Java integers greater than zero.
- Average and current prices are numeric, finite, and greater than zero.
- Calculated position values and cumulative portfolio totals do not overflow.
- Portfolio IDs are unique, and unexpected XML structure is rejected.
- External DTD/entity processing is restricted.

Example position-level error messages:

```text
P001 position 1: Symbol must not be blank
P001 position 1: Shares must be greater than zero: -2
P001 position 1: AveragePrice must be a number: abc
P001 position 1: CurrentPrice must be finite and greater than zero: NaN
```

Strict mode fails on an invalid position. Recovery mode skips invalid positions with field-validation errors and records a warning while retaining valid positions. Malformed XML and structural errors may still stop parsing. The main program runs XSD validation first, so schema errors may be reported before position-level checks; schema parsing errors also include the input filename, line, and column.

Run the automated regression checks:

```bash
java ValidationCheck
```

Expected result:

```text
72/72 validation checks passed.
```

The suite covers 12 invalid-position scenarios across three parsers in two modes (strict and recovery). It checks the error messages, recorded warnings, retained valid positions, and recovery totals. These 72 checks passed in the development verification environment; rerun them locally to confirm the result on your machine.

## Performance benchmark

### Test environment and methodology

- Machine: MacBook Air
- JVM maximum heap: 512 MiB (`-Xmx512m`)
- Warm-up: 5 parses per parser per dataset
- Small dataset: 2 positions, 30 measured runs per parser
- Large dataset: 100,000 positions, 5 measured runs per parser
- Time measurement: `System.nanoTime()`
- Heap measurement: `Runtime.totalMemory() - Runtime.freeMemory()` before and after each parse, averaged over the measured runs
- The timed section measures parsing and Java object construction, not schema validation, XML generation, or report writing.

### Small dataset — 2 positions

| Parser | Average time (ms) | Heap before (MiB) | Heap after (MiB) | Heap delta (MiB) |
| --- | ---: | ---: | ---: | ---: |
| DOM | 0.730 | 1.966 | 2.047 | 0.081 |
| SAX | 0.456 | 1.967 | 2.047 | 0.080 |
| StAX | 0.341 | 1.969 | 2.009 | 0.040 |

### Large dataset — 100,000 positions

| Parser | Average time (ms) | Heap before (MiB) | Heap after (MiB) | Heap delta (MiB) |
| --- | ---: | ---: | ---: | ---: |
| DOM | 200.488 | 1.989 | 157.489 | 155.500 |
| SAX | 89.724 | 1.989 | 84.989 | 83.000 |
| StAX | 82.838 | 1.993 | 84.993 | 83.000 |

These results are from the local MacBook Air benchmark. All three parsers processed all 100,000 generated positions successfully, and both the XML input and generated report passed schema validation.

### Analysis

- StAX recorded the lowest average parsing time in both datasets.
- For 100,000 positions, StAX was approximately 2.42× as fast as DOM (58.7% lower average parsing time).
- SAX and StAX each recorded a heap delta of 83.000 MiB, approximately 46.6% lower than DOM's 155.500 MiB.
- The results illustrate the trade-off between tree-based and streaming XML parsing for this particular implementation and workload.

Heap delta is an approximate observation rather than peak memory or exact retained memory. Garbage collection, JIT compilation, filesystem caching, the JVM, and hardware can affect these results. The benchmark is intended as an educational comparison rather than a rigorous microbenchmark.

## Generated files

- `output_trading_data.xml`: XML report containing positions and calculated portfolio totals.
- `large_trading_data.xml`: Automatically generated benchmark dataset with 100,000 positions.
- `*.class`: Compiled Java bytecode.

To verify the number of positions in the generated benchmark file:

```bash
grep -c '<Position>' large_trading_data.xml
```

Expected output: `100000`.

Generated XML and class files can be excluded from Git. Suggested `.gitignore` entries:

```gitignore
*.class
large_trading_data.xml
output_trading_data.xml
.DS_Store
```

Keep the original sample input, schema, Java source files, and documentation under version control.

## Limitations and future improvements

- Use `BigDecimal` instead of `double` for production financial calculations requiring decimal precision.
- Implement an aggregation-only streaming mode if very large datasets must be processed without retaining every position.
- Use JMH and JVM profiling tools for more rigorous performance and allocation measurements.
- Extend automated tests with schema-specific, malformed XML, and multi-portfolio cases.

## Conclusion

The project demonstrates Java XML parsing, schema validation, defensive field validation, XML report generation, and performance comparison. DOM, SAX, and StAX produced the same sample portfolio results and successfully parsed 100,000 positions. In the recorded benchmark, StAX achieved the lowest average parsing time, while both streaming parsers recorded lower heap deltas than DOM.
