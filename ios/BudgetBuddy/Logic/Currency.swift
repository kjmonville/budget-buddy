import Foundation

extension Double {
    private static let enUSLocale = Locale(identifier: "en_US")

    private static let currencyFormatter: NumberFormatter = {
        let f = NumberFormatter()
        f.locale = enUSLocale
        f.numberStyle = .currency
        f.currencyCode = "USD"
        f.minimumFractionDigits = 2
        f.maximumFractionDigits = 2
        return f
    }()

    private static let inputFormatter: NumberFormatter = {
        let f = NumberFormatter()
        f.locale = enUSLocale
        f.numberStyle = .decimal
        f.minimumFractionDigits = 2
        f.maximumFractionDigits = 2
        return f
    }()

    private var normalizedForCents: Double {
        self == 0 || (self < 0 && self > -0.005) ? 0.0 : self
    }

    /// Formats as `$1,234.56` with `en_US` locale pinned. Negatives keep the leading minus.
    var asCurrency: String {
        Self.currencyFormatter.string(from: NSNumber(value: normalizedForCents)) ?? "$0.00"
    }

    /// Formats as `1,234.56` (or `-1,234.56`) for editable input fields with a `$` prefix.
    var asCurrencyInput: String {
        Self.inputFormatter.string(from: NSNumber(value: normalizedForCents)) ?? "0.00"
    }
}

enum CurrencyParser {
    /// Parses user-entered currency text (allowing `$` and commas), returning `nil` if blank or invalid.
    static func parse(_ raw: String) -> Double? {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: ",", with: "")
        if let range = s.range(of: #"^([+-]?)\s*\$\s*"#, options: .regularExpression) {
            let sign = s[range].first(where: { $0 == "+" || $0 == "-" }).map(String.init) ?? ""
            s.replaceSubrange(range, with: sign)
        } else if let range = s.range(of: #"^\$\s*([+-]?)"#, options: .regularExpression) {
            let sign = s[range].first(where: { $0 == "+" || $0 == "-" }).map(String.init) ?? ""
            s.replaceSubrange(range, with: sign)
        }
        s = s.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !s.isEmpty, let value = Double(s), value.isFinite else { return nil }
        return value
    }
}
