import Foundation

enum Schedule {
    private static let groupMonthly = 0
    private static let groupWeekly = 1
    private static let groupBiweekly = 2
    private static let groupYearly = 3

    private static let afterLastDay = 32
    private static let afterLastWeekday = 7
    private static let afterLastMonth = 13

    private struct RecurringSortKey {
        let group: Int
        let primary: Int
        let secondary: Int
    }

    private static func recurringSortKey(_ rule: RecurringTransaction, year: Int, month: Int) -> RecurringSortKey {
        switch rule.recurrence_type {
        case .monthly_fixed:
            return RecurringSortKey(group: groupMonthly, primary: rule.day_of_month ?? afterLastDay, secondary: 0)
        case .monthly_nth_weekday:
            let dates = Recurrence.expand(rule, year: year, month: month)
            let day = dates.first.flatMap { Int($0.split(separator: "-").last ?? "") } ?? afterLastDay
            return RecurringSortKey(group: groupMonthly, primary: day, secondary: 0)
        case .weekly:
            return RecurringSortKey(group: groupWeekly, primary: rule.day_of_week ?? afterLastWeekday, secondary: 0)
        case .biweekly:
            return RecurringSortKey(group: groupBiweekly, primary: rule.day_of_week ?? afterLastWeekday, secondary: 0)
        case .yearly:
            return RecurringSortKey(
                group: groupYearly,
                primary: rule.month ?? afterLastMonth,
                secondary: rule.day_of_month ?? afterLastDay
            )
        }
    }

    /// Mirrors `sortRecurringForSchedule` in src/lib/schedule.ts.
    static func sortRecurring(
        _ items: [RecurringTransaction],
        year: Int? = nil,
        month: Int? = nil
    ) -> [RecurringTransaction] {
        let comps = Calendar.gregorian.dateComponents([.year, .month], from: Date())
        let refYear = year ?? comps.year ?? 2000
        let refMonth = month ?? comps.month ?? 1

        return items
            .map { (item: $0, key: recurringSortKey($0, year: refYear, month: refMonth)) }
            .sorted { a, b in
                if a.key.group != b.key.group { return a.key.group < b.key.group }
                if a.key.primary != b.key.primary { return a.key.primary < b.key.primary }
                if a.key.secondary != b.key.secondary { return a.key.secondary < b.key.secondary }
                return a.item.name.localizedCaseInsensitiveCompare(b.item.name) == .orderedAscending
            }
            .map(\.item)
    }

    /// Mirrors `sortAdhocForSchedule` in src/lib/schedule.ts.
    static func sortAdhoc(_ items: [AdhocTransaction]) -> [AdhocTransaction] {
        items.sorted { a, b in
            if a.date != b.date { return a.date > b.date }
            return a.name.localizedCaseInsensitiveCompare(b.name) == .orderedAscending
        }
    }

    /// Mirrors `isAdhocCleared` in src/lib/schedule.ts.
    static func isCleared(_ tx: AdhocTransaction, skipped: [SkippedOccurrence]) -> Bool {
        skipped.contains { $0.transaction_id == tx.id && $0.date == tx.date && $0.isCleared }
    }
}
