import Foundation
import XCTest
@testable import AYRCore

final class DemoLedgerTests: XCTestCase {
    private var calendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Asia/Seoul")!
        return calendar
    }

    private func at(_ key: String, _ hour: Int, _ minute: Int) -> Date {
        dateFromKey(key, calendar: calendar)!.addingTimeInterval(TimeInterval(hour * 3_600 + minute * 60))
    }

    func testDemoIsAWorkerWithThreeTimedPaymentsToday() {
        let now = at("2026-12-14", 21, 0)
        let demo = SpendingLedger.demo(now: now, calendar: calendar)
        XCTAssertTrue(demo.onboardingCompleted)
        XCTAssertEqual(demo.settings.identity, .worker)
        XCTAssertEqual(demo.settings.dailyBudget, 50_000)
        XCTAssertEqual(demo.current.day, "2026-12-14")
        XCTAssertEqual(demo.current.approvals, [4_800, 9_600, 18_000])
        XCTAssertEqual(demo.current.approvalTimes, [at("2026-12-14", 8, 12), at("2026-12-14", 12, 40), at("2026-12-14", 19, 5)])
        XCTAssertEqual(demo.lastAttempt?.status, .success)
        XCTAssertEqual(phrase(total: demo.current.total, budget: demo.currentBudget), "오늘 좀 쓰는데?")
    }

    func testDemoFillsEveryEarlierDayOfThisMonthOnly() {
        let demo = SpendingLedger.demo(now: at("2026-12-14", 9, 30), calendar: calendar)
        let summary = demo.summary(for: at("2026-12-14", 9, 30), now: at("2026-12-14", 9, 30), calendar: calendar)
        XCTAssertTrue(summary.days[0..<13].allSatisfy { $0.total != nil }, "1st to 13th recorded")
        XCTAssertNil(summary.days[14].total, "tomorrow has no record")
        XCTAssertGreaterThan(summary.phraseCounts["님 부자임?", default: 0], 0, "at least one over-budget day")
        XCTAssertNil(demo.firstDay.flatMap { $0 < "2026-12-01" ? $0 : nil }, "nothing before this month")
    }

    func testDemoNeverShowsAPaymentLaterThanNow() {
        let now = at("2026-12-14", 0, 50)
        let demo = SpendingLedger.demo(now: now, calendar: calendar)
        let times = demo.current.approvalTimes.compactMap { $0 }
        XCTAssertEqual(times.count, 3)
        XCTAssertTrue(times.allSatisfy { $0 <= now && $0 >= at("2026-12-14", 0, 0) })
        XCTAssertEqual(times, times.sorted())
        XCTAssertEqual(demo.current.day, "2026-12-14")
    }

    func testDemoOnTheFirstOfTheMonthHasOnlyToday() {
        let demo = SpendingLedger.demo(now: at("2026-12-01", 7, 0), calendar: calendar)
        XCTAssertEqual(demo.firstDay, "2026-12-01")
        XCTAssertEqual(demo.current.approvals.count, 3)
    }
}
