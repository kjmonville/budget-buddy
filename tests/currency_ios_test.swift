import Foundation

func check(_ condition: Bool, _ message: String, file: String = #file, line: Int = #line) {
    if !condition {
        fputs("FAIL \(file):\(line): \(message)\n", stderr)
        exit(1)
    }
}

func checkEqual(_ actual: String, _ expected: String, file: String = #file, line: Int = #line) {
    check(actual == expected, "expected '\(expected)', got '\(actual)'", file: file, line: line)
}

@main
struct CurrencyIOSTests {
    static func main() {
        // Slice 1: Double.asCurrency
        checkEqual((1000.0).asCurrency, "$1,000.00")
        checkEqual((1234.5).asCurrency, "$1,234.50")
        checkEqual((0.0).asCurrency, "$0.00")
        checkEqual((-0.0).asCurrency, "$0.00")
        checkEqual((-0.001).asCurrency, "$0.00")
        checkEqual((-500.0).asCurrency, "-$500.00")
        checkEqual((-1234.56).asCurrency, "-$1,234.56")

        // Slice 2: Double.asCurrencyInput
        checkEqual((1000.0).asCurrencyInput, "1,000.00")
        checkEqual((1234.5).asCurrencyInput, "1,234.50")
        checkEqual((0.0).asCurrencyInput, "0.00")
        checkEqual((-0.0).asCurrencyInput, "0.00")
        checkEqual((-0.001).asCurrencyInput, "0.00")
        checkEqual((-500.0).asCurrencyInput, "-500.00")
        checkEqual((-1234.56).asCurrencyInput, "-1,234.56")

        // Slice 3: CurrencyParser.parse
        check(CurrencyParser.parse("1000") == 1000.0, "1000")
        check(CurrencyParser.parse("1,000.00") == 1000.0, "1,000.00")
        check(CurrencyParser.parse("$1,234.5") == 1234.5, "$1,234.5")
        check(CurrencyParser.parse("  $ 1,234.56  ") == 1234.56, "padded $")
        check(CurrencyParser.parse("-$500.25") == -500.25, "-$500.25")
        check(CurrencyParser.parse("$-500.25") == -500.25, "$-500.25")
        check(CurrencyParser.parse(".50") == 0.5, ".50")
        check(CurrencyParser.parse("0") == 0.0, "0")
        check(CurrencyParser.parse("") == nil, "empty")
        check(CurrencyParser.parse("   ") == nil, "spaces")
        check(CurrencyParser.parse("$") == nil, "dollar only")
        check(CurrencyParser.parse("abc") == nil, "alpha")
        check(CurrencyParser.parse("12abc") == nil, "trailing alpha")
        check(CurrencyParser.parse("12 34") == nil, "internal space")
        check(CurrencyParser.parse("Infinity") == nil, "infinity")
        print("PASS: all iOS currency tests")
    }
}
