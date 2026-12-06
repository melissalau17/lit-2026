import java.io.*;
import java.nio.file.*;
import java.util.*;
import javax.xml.XMLConstants;
import javax.xml.parsers.*;
import javax.xml.stream.*;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.SchemaFactory;
import org.w3c.dom.*;
import org.xml.sax.*;
import org.xml.sax.helpers.DefaultHandler;

public class TradingXMLProcessor {
    public enum ParserType { DOM, SAX, STAX }

    public record Position(String symbol, int shares,
                           double averagePrice, double currentPrice) {
        public Position {
            if (symbol == null || symbol.isBlank() || shares <= 0 ||
                !Double.isFinite(averagePrice) || averagePrice <= 0 ||
                !Double.isFinite(currentPrice) || currentPrice <= 0 ||
                !Double.isFinite(shares * currentPrice) ||
                !Double.isFinite(shares * averagePrice)) {
                throw new IllegalArgumentException("Invalid position");
            }
        }
        public double getCurrentValue() { return shares * currentPrice; }
        public double getProfitLoss() { return shares * (currentPrice - averagePrice); }
        public double getReturnPercent() { return (currentPrice / averagePrice - 1) * 100; }
    }

    public static final class Portfolio {
        private final String id, owner;
        private final List<Position> positions = new ArrayList<>();
        private double totalValue, totalProfitLoss;
        public Portfolio(String id, String owner) {
            if (id == null || id.isBlank() || owner == null || owner.isBlank())
                throw new IllegalArgumentException("Portfolio requires id and owner");
            this.id = id; this.owner = owner;
        }
        public void addPosition(Position p) {
            Objects.requireNonNull(p);
            double nextValue = totalValue + p.getCurrentValue();
            double nextProfit = totalProfitLoss + p.getProfitLoss();
            if (!Double.isFinite(nextValue) || !Double.isFinite(nextProfit))
                throw new IllegalArgumentException("Portfolio total overflow");
            positions.add(p);
            totalValue = nextValue;
            totalProfitLoss = nextProfit;
        }
        public String getId() { return id; }
        public String getOwner() { return owner; }
        public List<Position> getPositions() { return List.copyOf(positions); }
        public double getTotalValue() { return totalValue; }
        public double getProfitLoss() { return totalProfitLoss; }
        @Override public String toString() {
            return String.format(Locale.ROOT, "%s (%s): %d positions, value=$%.2f, P/L=$%.2f",
                id, owner, positions.size(), totalValue, totalProfitLoss);
        }
    }

    public record ParseResult(List<Portfolio> portfolios, List<String> warnings) {
        public ParseResult {
            portfolios = List.copyOf(portfolios);
            warnings = List.copyOf(warnings);
        }
    }

    public Portfolio parsePortfolio(String xmlPath, ParserType type) throws Exception {
        ParseResult result = parsePortfolios(xmlPath, type, false);
        if (result.portfolios().size() != 1)
            throw new IllegalArgumentException("Expected exactly one portfolio");
        return result.portfolios().get(0);
    }

    public ParseResult parsePortfolios(String xmlPath, ParserType type,
                                       boolean skipInvalidPositions) throws Exception {
        TradingHandler handler = new TradingHandler(skipInvalidPositions);
        switch (type) {
            case DOM -> parseDOM(xmlPath, handler);
            case SAX -> parseSAX(xmlPath, handler);
            case STAX -> parseStAX(xmlPath, handler);
        }
        return new ParseResult(handler.portfolios, handler.warnings);
    }

    // 1. DOM: construct a tree, then walk its nodes.
    private void parseDOM(String path, TradingHandler handler) throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        factory.setXIncludeAware(false);
        factory.setExpandEntityReferences(false);
        DocumentBuilder builder = factory.newDocumentBuilder();
        builder.setErrorHandler(handler);
        Document doc = builder.parse(new File(path));
        walkDOM(doc.getDocumentElement(), handler);
    }

    private void walkDOM(Element element, TradingHandler handler) throws SAXException {
        if (element.getNamespaceURI() != null) throw new SAXException("Unexpected namespace");
        handler.start(element.getTagName(), element.getAttribute("id"), element.getAttribute("owner"));
        NodeList children = element.getChildNodes();
        for (int i = 0; i < children.getLength(); i++) {
            Node child = children.item(i);
            if (child instanceof Element e) walkDOM(e, handler);
            else if (child instanceof Text) handler.text(child.getNodeValue());
        }
        handler.end(element.getTagName());
    }

    // 2. SAX: parser pushes events to the handler.
    private void parseSAX(String path, TradingHandler handler) throws Exception {
        SAXParserFactory factory = SAXParserFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setXIncludeAware(false);
        SAXParser parser = factory.newSAXParser();
        parser.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        parser.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        parser.parse(new File(path), handler);
    }

    // 3. StAX: application pulls events from a stream.
    private void parseStAX(String path, TradingHandler handler) throws Exception {
        XMLInputFactory factory = XMLInputFactory.newFactory();
        factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        factory.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        try (InputStream in = new BufferedInputStream(Files.newInputStream(Path.of(path)))) {
            XMLStreamReader reader = factory.createXMLStreamReader(in);
            try {
                while (reader.hasNext()) {
                    switch (reader.next()) {
                        case XMLStreamConstants.START_ELEMENT -> {
                            if (reader.getNamespaceURI() != null && !reader.getNamespaceURI().isEmpty())
                                throw new XMLStreamException("Unexpected namespace");
                            handler.start(reader.getLocalName(), reader.getAttributeValue(null, "id"),
                                reader.getAttributeValue(null, "owner"));
                        }
                        case XMLStreamConstants.CHARACTERS, XMLStreamConstants.CDATA,
                             XMLStreamConstants.SPACE -> handler.text(reader.getText());
                        case XMLStreamConstants.END_ELEMENT -> handler.end(reader.getLocalName());
                        case XMLStreamConstants.DTD -> throw new XMLStreamException("DOCTYPE is forbidden");
                    }
                }
            } finally { reader.close(); }
        }
    }

    // Shared conversion and semantic validation for all three parsers.
    private static final class TradingHandler extends DefaultHandler {
        private static final Set<String> FIELDS = Set.of("Symbol", "Shares", "AveragePrice", "CurrentPrice");
        private final boolean recover;
        private final List<Portfolio> portfolios = new ArrayList<>();
        private final List<String> warnings = new ArrayList<>();
        private final Deque<String> stack = new ArrayDeque<>();
        private final Set<String> ids = new HashSet<>();
        private final Map<String, String> fields = new HashMap<>();
        private final StringBuilder buffer = new StringBuilder();
        private Portfolio portfolio;
        private int positionNumber;
        TradingHandler(boolean recover) { this.recover = recover; }

        void start(String name, String id, String owner) throws SAXException {
            String parent = stack.peek();
            boolean allowed = parent == null ? name.equals("TradingData") :
                switch (parent) {
                    case "TradingData" -> name.equals("Portfolio");
                    case "Portfolio" -> name.equals("Position");
                    case "Position" -> FIELDS.contains(name);
                    default -> false;
                };
            if (!allowed) throw new SAXException("Unexpected element: " + name);
            if (name.equals("Portfolio")) {
                try { portfolio = new Portfolio(id, owner); }
                catch (IllegalArgumentException ex) { throw new SAXException(ex); }
                if (!ids.add(id)) throw new SAXException("Duplicate portfolio id: " + id);
                positionNumber = 0;
            } else if (name.equals("Position")) {
                fields.clear(); positionNumber++;
            } else if (FIELDS.contains(name)) {
                if (fields.containsKey(name)) throw new SAXException("Duplicate field: " + name);
                buffer.setLength(0);
            }
            stack.push(name);
        }

        void text(String value) throws SAXException {
            if (!stack.isEmpty() && FIELDS.contains(stack.peek())) {
                if (buffer.length() + (long) value.length() > 4096)
                    throw new SAXException("Field text too long");
                buffer.append(value);
            } else if (!value.isBlank()) throw new SAXException("Unexpected text");
        }

        void end(String name) throws SAXException {
            if (stack.isEmpty() || !stack.pop().equals(name))
                throw new SAXException("Unexpected closing element: " + name);
            if (FIELDS.contains(name)) fields.put(name, buffer.toString().trim());
            else if (name.equals("Position")) {
                try {
                    portfolio.addPosition(new Position(required("Symbol"),
                        Integer.parseInt(required("Shares")),
                        Double.parseDouble(required("AveragePrice")),
                        Double.parseDouble(required("CurrentPrice"))));
                } catch (IllegalArgumentException ex) {
                    String message = portfolio.getId() + " position " + positionNumber + ": " + ex.getMessage();
                    if (!recover) throw new SAXException(message, ex);
                    warnings.add(message);
                }
            } else if (name.equals("Portfolio")) {
                portfolios.add(portfolio); portfolio = null;
            }
        }

        private String required(String key) {
            String value = fields.get(key);
            if (value == null || value.isBlank()) throw new IllegalArgumentException("Missing " + key);
            return value;
        }
        @Override public void startElement(String uri, String local, String qName, Attributes a) throws SAXException {
            if (!uri.isEmpty()) throw new SAXException("Unexpected namespace");
            start(local, a.getValue("id"), a.getValue("owner"));
        }
        @Override public void characters(char[] ch, int start, int length) throws SAXException {
            text(new String(ch, start, length));
        }
        @Override public void endElement(String uri, String local, String qName) throws SAXException { end(local); }
        @Override public void error(SAXParseException ex) throws SAXException { throw ex; }
        @Override public void fatalError(SAXParseException ex) throws SAXException { throw ex; }
    }

    // Optional strict XSD validation. External DTDs and schema imports are disabled.
    public void validateXML(String xmlPath, String xsdPath) throws Exception {
        SchemaFactory factory = SchemaFactory.newInstance(XMLConstants.W3C_XML_SCHEMA_NS_URI);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        var validator = factory.newSchema(new File(xsdPath)).newValidator();
        validator.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        validator.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        // Validate through a secured SAX reader so internal DOCTYPEs are rejected too.
        SAXParserFactory sax = SAXParserFactory.newInstance();
        sax.setNamespaceAware(true);
        sax.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        sax.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        XMLReader reader = sax.newSAXParser().getXMLReader();
        reader.setProperty(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        reader.setProperty(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        try (InputStream in = Files.newInputStream(Path.of(xmlPath))) {
            validator.validate(new javax.xml.transform.sax.SAXSource(reader, new InputSource(in)));
        }
    }

    // Convert Java objects back to XML using StAX's writer (escapes text/attributes).
    public void writePortfolioXML(Portfolio portfolio, String outputPath) throws Exception {
        writePortfoliosXML(List.of(portfolio), outputPath);
    }
    public void writePortfoliosXML(List<Portfolio> portfolios, String outputPath) throws Exception {
        try (OutputStream out = new BufferedOutputStream(Files.newOutputStream(Path.of(outputPath)))) {
            XMLStreamWriter writer = XMLOutputFactory.newFactory().createXMLStreamWriter(out, "UTF-8");
            try {
                writer.writeStartDocument("UTF-8", "1.0");
                writer.writeStartElement("TradingData");
                for (Portfolio p : portfolios) {
                    writer.writeCharacters("\n  "); writer.writeStartElement("Portfolio");
                    writer.writeAttribute("id", p.getId()); writer.writeAttribute("owner", p.getOwner());
                    writer.writeAttribute("totalValue", Double.toString(p.getTotalValue()));
                    writer.writeAttribute("profitLoss", Double.toString(p.getProfitLoss()));
                    for (Position pos : p.getPositions()) {
                        writer.writeCharacters("\n    "); writer.writeStartElement("Position");
                        element(writer, "Symbol", pos.symbol());
                        element(writer, "Shares", Integer.toString(pos.shares()));
                        element(writer, "AveragePrice", Double.toString(pos.averagePrice()));
                        element(writer, "CurrentPrice", Double.toString(pos.currentPrice()));
                        writer.writeCharacters("\n    "); writer.writeEndElement();
                    }
                    writer.writeCharacters("\n  "); writer.writeEndElement();
                }
                writer.writeCharacters("\n"); writer.writeEndElement(); writer.writeEndDocument();
            } finally { writer.close(); }
        }
    }
    private void element(XMLStreamWriter writer, String name, String value) throws XMLStreamException {
        writer.writeCharacters("\n      "); writer.writeStartElement(name);
        writer.writeCharacters(value); writer.writeEndElement();
    }

    public void compareParserPerformance(String path, int iterations) throws Exception {
        if (iterations <= 0) throw new IllegalArgumentException("Iterations must be positive");
        for (ParserType type : ParserType.values()) {
            for (int i = 0; i < 5; i++) parsePortfolios(path, type, false);
            long start = System.nanoTime();
            for (int i = 0; i < iterations; i++) parsePortfolios(path, type, false);
            double ms = (System.nanoTime() - start) / 1_000_000.0 / iterations;
            System.out.printf(Locale.ROOT, "%s: %.3f ms per parse%n", type, ms);
        }
    }

    public static void main(String[] args) {
        String path = args.length > 0 ? args[0] : "trading_data.xml";
        String schema = args.length > 1 ? args[1] : "trading_data.xsd";
        TradingXMLProcessor processor = new TradingXMLProcessor();
        try {
            processor.validateXML(path, schema);
            System.out.println("XML schema validation passed.");
            for (ParserType type : ParserType.values()) {
                System.out.println("=== " + type + " ===");
                ParseResult result = processor.parsePortfolios(path, type, false);
                for (Portfolio p : result.portfolios()) {
                    System.out.println(p);
                    for (Position pos : p.getPositions()) System.out.println(pos);
                }
            }
            ParseResult result = processor.parsePortfolios(path, ParserType.STAX, false);
            processor.writePortfoliosXML(result.portfolios(), "output_trading_data.xml");
            processor.validateXML("output_trading_data.xml", schema);
            System.out.println("XML report generated and validated.");
            processor.compareParserPerformance(path, 30);
        } catch (Exception ex) {
            System.err.println("XML processing failed: " + ex.getMessage());
        }
    }
}
