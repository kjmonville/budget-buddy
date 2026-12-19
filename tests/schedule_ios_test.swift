import Foundation

func check(_ condition: Bool, _ message: String, file: String = #file, line: Int = #line) {
    if !condition {
        fputs("FAIL \(file):\(line): \(message)\n", stderr)
        exit(1)
    }
}

func checkEqual<T: Equatable>(_ actual: T, _ expected: T, _ label: String = "", file: String = #file, line: Int = #line) {
    let prefix = label.isEmpty ? "" : "\(label): "
    check(actual == expected, "\(prefix)expected \(expected), got \(actual)", file: file, line: line)
}

func makeRecurring(
    id: String,
    name: String,
    type: TransactionType = .expense,
    recurrenceType: RecurrenceType = .monthly_fixed,
    dayOfMonth: Int? = nil,
    month: Int? = nil,
    dayOfWeek: Int? = nil,
    nthWeek: Int? = nil,
    biweeklyAnchor: String? = nil
) -> RecurringTransaction {
    RecurringTransaction(
        id: id,
        type: type,
        name: name,
        amount: 100,
        recurrence_type: recurrenceType,
        day_of_month: dayOfMonth,
        month: month,
        day_of_week: dayOfWeek,
        nth_week: nthWeek,
        biweekly_anchor: biweeklyAnchor,
        start_date: nil,
        occurrence_count: nil,
        notes: nil,
        active: 1,
        created_at: "2026-01-01T00:00:00Z"
    )
}

func makeAdhoc(id: String, name: String, date: String, type: TransactionType = .expense) -> AdhocTransaction {
    AdhocTransaction(
        id: id,
        type: type,
        name: name,
        amount: 50,
        date: date,
        notes: nil,
        created_at: "2026-01-01T00:00:00Z"
    )
}

@main
struct ScheduleIOSTests {
    static func main() {
        // Slice 2a: SkippedOccurrence mode decoding & Schedule.isCleared
        let decoder = JSONDecoder()
        let clearedJSON = #"{"id":"s1","transaction_id":"tx1","transaction_type":"adhoc","date":"2026-06-15","mode":"cleared","created_at":"2026-01-01T00:00:00Z"}"#
        let deletedJSON = #"{"id":"s2","transaction_id":"tx2","transaction_type":"adhoc","date":"2026-06-15","mode":"deleted","created_at":"2026-01-01T00:00:00Z"}"#
        let legacyJSON = #"{"id":"s3","transaction_id":"tx3","transaction_type":"adhoc","date":"2026-06-15","created_at":"2026-01-01T00:00:00Z"}"#

        let sCleared = try! decoder.decode(SkippedOccurrence.self, from: Data(clearedJSON.utf8))
        let sDeleted = try! decoder.decode(SkippedOccurrence.self, from: Data(deletedJSON.utf8))
        let sLegacy = try! decoder.decode(SkippedOccurrence.self, from: Data(legacyJSON.utf8))

        checkEqual(sCleared.mode, "cleared", "decoded cleared mode")
        checkEqual(sDeleted.mode, "deleted", "decoded deleted mode")
        checkEqual(sLegacy.mode, nil, "decoded absent mode")
        checkEqual(sCleared.isCleared, true, "cleared isCleared")
        checkEqual(sDeleted.isCleared, false, "deleted isCleared")
        checkEqual(sLegacy.isCleared, true, "absent mode defaults to cleared")

        let skipped = [sCleared, sDeleted, sLegacy]
        checkEqual(Schedule.isCleared(makeAdhoc(id: "tx1", name: "Cleared", date: "2026-06-15"), skipped: skipped), true, "tx1 cleared")
        checkEqual(Schedule.isCleared(makeAdhoc(id: "tx2", name: "Deleted", date: "2026-06-15"), skipped: skipped), false, "tx2 deleted")
        checkEqual(Schedule.isCleared(makeAdhoc(id: "tx3", name: "Legacy", date: "2026-06-15"), skipped: skipped), true, "tx3 legacy cleared")
        checkEqual(Schedule.isCleared(makeAdhoc(id: "tx1", name: "Wrong Date", date: "2026-06-20"), skipped: skipped), false, "tx1 wrong date")
        checkEqual(Schedule.isCleared(makeAdhoc(id: "tx4", name: "Paid Only", date: "2026-06-15"), skipped: skipped), false, "tx4 not skipped")

        // Slice 2b: Schedule.sortRecurring — unclamped monthly_fixed + monthly_nth_weekday interleaving + 4 groups + tie-breaking
        let unclamped = [
            makeRecurring(id: "d31", name: "Day 31", dayOfMonth: 31),
            makeRecurring(id: "d1", name: "Day 1", dayOfMonth: 1),
            makeRecurring(id: "d30", name: "Day 30", dayOfMonth: 30),
            makeRecurring(id: "d29", name: "Day 29", dayOfMonth: 29),
            makeRecurring(id: "d15", name: "Day 15", dayOfMonth: 15),
        ]
        checkEqual(
            Schedule.sortRecurring(unclamped, year: 2026, month: 2).map(\.id),
            ["d1", "d15", "d29", "d30", "d31"],
            "unclamped monthly_fixed in Feb"
        )

        // Feb 2026: Feb 1 is Sun; 2nd Tue = Feb 10, Last Fri = Feb 27, 5th Wed/Thu = absent
        let interleaved = [
            makeRecurring(id: "fifth-wed", name: "Fifth Wed", recurrenceType: .monthly_nth_weekday, dayOfWeek: 3, nthWeek: 5),
            makeRecurring(id: "d31", name: "Day 31", recurrenceType: .monthly_fixed, dayOfMonth: 31),
            makeRecurring(id: "last-fri", name: "Last Fri", recurrenceType: .monthly_nth_weekday, dayOfWeek: 5, nthWeek: -1),
            makeRecurring(id: "d12", name: "Day 12", recurrenceType: .monthly_fixed, dayOfMonth: 12),
            makeRecurring(id: "second-tue", name: "Second Tue", recurrenceType: .monthly_nth_weekday, dayOfWeek: 2, nthWeek: 2),
            makeRecurring(id: "d5", name: "Day 5", recurrenceType: .monthly_fixed, dayOfMonth: 5),
        ]
        checkEqual(
            Schedule.sortRecurring(interleaved, year: 2026, month: 2).map(\.id),
            ["d5", "second-tue", "d12", "last-fri", "d31", "fifth-wed"],
            "interleaved monthly rules in Feb 2026"
        )
        // Apr 2026: Apr 1 is Wed -> 5th Wed = Apr 29 (before day 31)
        let aprIds = Schedule.sortRecurring(interleaved, year: 2026, month: 4).map(\.id)
        check(aprIds.firstIndex(of: "fifth-wed")! < aprIds.firstIndex(of: "d31")!, "5th Wed in Apr 2026 sorts before day 31")

        let allGroups = [
            makeRecurring(id: "y-dec-31", name: "Year End", recurrenceType: .yearly, dayOfMonth: 31, month: 12),
            makeRecurring(id: "y-jan-15-b", name: "zeta annual", recurrenceType: .yearly, dayOfMonth: 15, month: 1),
            makeRecurring(id: "y-jan-15-a", name: "Alpha Annual", recurrenceType: .yearly, dayOfMonth: 15, month: 1),
            makeRecurring(id: "y-jan-2", name: "Jan 2", recurrenceType: .yearly, dayOfMonth: 2, month: 1),
            makeRecurring(id: "bw-sat", name: "Biweekly Sat", recurrenceType: .biweekly, dayOfWeek: 6, biweeklyAnchor: "2026-02-07"),
            makeRecurring(id: "bw-sun-b", name: "biweekly z", recurrenceType: .biweekly, dayOfWeek: 0, biweeklyAnchor: "2026-02-01"),
            makeRecurring(id: "bw-sun-a", name: "Biweekly A", recurrenceType: .biweekly, dayOfWeek: 0, biweeklyAnchor: "2026-02-01"),
            makeRecurring(id: "w-fri", name: "Weekly Fri", recurrenceType: .weekly, dayOfWeek: 5),
            makeRecurring(id: "w-sun-b", name: "weekly b", recurrenceType: .weekly, dayOfWeek: 0),
            makeRecurring(id: "w-sun-a", name: "Weekly A", recurrenceType: .weekly, dayOfWeek: 0),
            makeRecurring(id: "m-absent-b", name: "Zulu 5th Thu", recurrenceType: .monthly_nth_weekday, dayOfWeek: 4, nthWeek: 5),
            makeRecurring(id: "m-absent-a", name: "alpha 5th Wed", recurrenceType: .monthly_nth_weekday, dayOfWeek: 3, nthWeek: 5),
            makeRecurring(id: "m-10-fixed", name: "car Payment", recurrenceType: .monthly_fixed, dayOfMonth: 10),
            makeRecurring(id: "m-10-nth", name: "Auto Insurance", recurrenceType: .monthly_nth_weekday, dayOfWeek: 2, nthWeek: 2),
        ]
        checkEqual(
            Schedule.sortRecurring(allGroups, year: 2026, month: 2).map(\.id),
            [
                "m-10-nth", "m-10-fixed", "m-absent-a", "m-absent-b",
                "w-sun-a", "w-sun-b", "w-fri",
                "bw-sun-a", "bw-sun-b", "bw-sat",
                "y-jan-2", "y-jan-15-a", "y-jan-15-b", "y-dec-31",
            ],
            "all 4 recurring groups and tie-breaking"
        )

        // Slice 2c: Schedule.sortAdhoc — date descending, case-insensitive name tie-breaker, cleared stays in place
        let clearedMid = makeAdhoc(id: "cleared-mid", name: "Cleared Hotel", date: "2026-09-20")
        let clearedMidSkip = SkippedOccurrence(
            id: "s-mid",
            transaction_id: "cleared-mid",
            transaction_type: "adhoc",
            date: "2026-09-20",
            mode: "cleared",
            created_at: "2026-01-01T00:00:00Z"
        )
        checkEqual(Schedule.isCleared(clearedMid, skipped: [clearedMidSkip]), true, "cleared-mid is cleared")
        let adhocInput = [
            makeAdhoc(id: "past", name: "Old Bill", date: "2026-01-10"),
            makeAdhoc(id: "same-b", name: "zoning Fee", date: "2026-06-15"),
            makeAdhoc(id: "future", name: "Tax Refund", date: "2027-03-01"),
            makeAdhoc(id: "same-a", name: "Airfare", date: "2026-06-15"),
            clearedMid,
        ]
        checkEqual(
            Schedule.sortAdhoc(adhocInput).map(\.id),
            ["future", "cleared-mid", "same-a", "same-b", "past"],
            "adhoc date descending and tie-breaking"
        )

        print("PASS: all iOS schedule tests")
    }
}
