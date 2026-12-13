import Foundation

extension SpendingLedger {
    /// Spending for the example days of the month, by day of month (1st first). Fake amounts for screenshots, not anyone's record.
    private static let demoDays = [12_000, 31_000, 48_000, 0, 25_000, 62_000, 18_000, 9_500, 41_000, 27_000, 55_000, 14_000, 36_000,
                                   22_000, 0, 47_000, 19_000, 71_000, 8_000, 33_000, 26_000, 44_000, 12_500, 58_000, 21_000, 30_000,
                                   16_000, 39_000, 24_000, 10_000, 45_000]
    /// Today's example payments: amount and minutes after midnight (08:12, 12:40, 19:05), never later than now.
    private static let demoToday = [(4_800, 8 * 60 + 12), (9_600, 12 * 60 + 40), (18_000, 19 * 60 + 5)]

    /// The fixed example ledger shown while 예시 기록 is on: a worker with a 50,000 budget, every earlier day of this month,
    /// and three timed card payments today. Built from `now` each time, so it always reads as today; it is never saved.
    public static func demo(now: Date = Date(), calendar: Calendar = spendingCalendar()) -> SpendingLedger {
        let today = calendar.startOfDay(for: now)
        let first = calendar.date(from: calendar.dateComponents([.year, .month], from: today))!
        let settings = AppSettings(identity: .worker, dailyBudget: 50_000, sources: [.kbCheckSMS])!
        var ledger = SpendingLedger(now: first, calendar: calendar)
        try? ledger.updateSettings(settings, monthlyBudget: nil, now: first, calendar: calendar)
        ledger.completeOnboarding(now: first, calendar: calendar)
        var day = first
        while day < today {
            let amount = demoDays[calendar.component(.day, from: day) - 1]
            let noon = day.addingTimeInterval(12 * 3_600)
            if amount > 0 { try? ledger.addSpending(amount, expectedDay: dayKey(for: noon, calendar: calendar), now: noon, calendar: calendar) }
            day = calendar.date(byAdding: .day, value: 1, to: day)!
        }
        for (index, (amount, minutes)) in demoToday.enumerated() {
            // Before 19:05 the later payments would lie in the future, so they move to just before now (7 minutes apart).
            let latest = now.addingTimeInterval(TimeInterval(-(demoToday.count - 1 - index) * 7 * 60))
            let time = max(today, min(today.addingTimeInterval(TimeInterval(minutes * 60)), latest))
            _ = try? ledger.receive("[Web발신]\nKB국민체크(0000)\n예*시님\n\(amount)원\n예시가게 사용", now: time, calendar: calendar)
        }
        return ledger
    }
}
