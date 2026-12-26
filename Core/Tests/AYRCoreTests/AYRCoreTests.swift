import Foundation
import XCTest
@testable import AYRCore

final class AYRCoreTests: XCTestCase {
    func testRankTitlesFollowIdentityAndBand() {
        XCTAssertEqual(Identity.student.rankTitles, ["사실상 재벌 2세", "용돈 탕진 중", "가족 연대보증"])
        XCTAssertEqual(Identity.jobSeeker.rankTitles, ["합격보다 절약", "면접비 개인파산", "부자 코스프레"])
        XCTAssertEqual(Identity.worker.rankTitles, ["퇴사 자금 적립", "월급 도둑맞음", "퇴사 불가 확정"])
        XCTAssertEqual(rankTitle(.worker, total: 24_999, budget: 50_000), "퇴사 자금 적립")
        XCTAssertEqual(rankTitle(.worker, total: 25_000, budget: 50_000), "월급 도둑맞음")
        XCTAssertEqual(rankTitle(.worker, total: 50_000, budget: 50_000), "퇴사 불가 확정")
        XCTAssertEqual(rankTitle(.student, total: 1, budget: 1), "가족 연대보증")
    }

    func testPhraseBoundaries() {
        let budget = Identity.student.defaultBudget // 20,000원
        XCTAssertEqual(phrase(total: 0, budget: budget), "아직은 여유 있네")
        XCTAssertEqual(phrase(total: 9_999, budget: budget), "아직은 여유 있네")
        XCTAssertEqual(phrase(total: 10_000, budget: budget), "오늘 좀 쓰는데?")
        XCTAssertEqual(phrase(total: 19_999, budget: budget), "오늘 좀 쓰는데?")
        XCTAssertEqual(phrase(total: 20_000, budget: budget), "님 부자임?")
    }

    func testSameAmountDiffersByIdentity() {
        XCTAssertEqual(phrase(total: 25_000, budget: Identity.student.defaultBudget), "님 부자임?")
        XCTAssertEqual(phrase(total: 25_000, budget: Identity.jobSeeker.defaultBudget), "오늘 좀 쓰는데?")
        XCTAssertEqual(phrase(total: 25_000, budget: Identity.worker.defaultBudget), "오늘 좀 쓰는데?")
        XCTAssertEqual(phrase(total: 24_999, budget: Identity.worker.defaultBudget), "아직은 여유 있네")
    }

    func testBanner() {
        XCTAssertEqual(banner(total: 12_000, budget: 20_000), "오늘 12,000원 · 오늘 좀 쓰는데?")
        XCTAssertEqual(banner(total: 1_234_567, budget: 50_000), "오늘 1,234,567원 · 님 부자임?")
    }

    func testSettingsBudgetDefaultsAndValidation() {
        XCTAssertEqual(AppSettings(identity: .jobSeeker)?.dailyBudget, 30_000)
        XCTAssertEqual(AppSettings(identity: .student, dailyBudget: 15_000)?.dailyBudget, 15_000)
        XCTAssertNil(AppSettings(identity: .student, dailyBudget: 0))
        XCTAssertNil(AppSettings(identity: .student, dailyBudget: -1))
    }

    func testSettingsParseOnlySelectedSupportedSources() {
        let none = AppSettings(identity: .student)!
        XCTAssertNil(none.parse(kbApproval)) // KB 미선택

        let kb = AppSettings(identity: .student, sources: [.kbCheckSMS])!
        XCTAssertEqual(kb.parse(kbApproval), .approval(5_100))
        XCTAssertNil(kb.parse("아무 문자"))

        let tossOnly = AppSettings(identity: .student, sources: [.tossNotification])!
        XCTAssertNil(tossOnly.parse(kbApproval)) // 앱 알림 수단은 문자를 해석하지 않음
    }

    func testReceptionTestIsNotCounted() {
        let settings = AppSettings(identity: .student, sources: [.kbCheckSMS])!
        let message = PaymentSource.kbCheckSMS.testMessage
        XCTAssertEqual(message, "[Web발신] KB국민체크 AYR테스트")
        XCTAssertEqual(settings.parse(message), .test)

        var day = DailySpending(day: "2026-11-03")
        XCTAssertFalse(day.apply(.test))
        XCTAssertEqual(day.total, 0)
    }

    func testEverySourceIsOpen() {
        // Linux에는 iOS 버전 조건이 없어 앱 알림 수단도 열려 있다.
        XCTAssertTrue(PaymentSource.allCases.allSatisfy(\.isSupported))
    }

    private func sms(_ source: PaymentSource, _ text: String) -> PaymentEvent? { source.parse("[Web발신]\n" + text) }

    func testParsesCardMessagesKnownFromPublicExamples() {
        XCTAssertEqual(sms(.kbCreditSMS, "KB국민카드 0*0*\n홍*동님\n11/08 12:34\n12,345원\n예시상점\n누적 123,456원"), .approval(12_345))
        XCTAssertEqual(sms(.kbCreditSMS, "KB국민카드 0*0*\n홍*동님\n11/08 12:34\n12,345원\n예시상점 취소\n누적 123,456원"), .cancellation(12_345))
        XCTAssertEqual(sms(.wooriCardSMS, "우리(0000)승인 홍*동님 12,345원 일시불 11/08 12:34 예시상점"), .approval(12_345))
        XCTAssertEqual(sms(.wooriCardSMS, "우리(0000) 체크카드승인\n홍*동님\n12,345원\n11/08 12:34\n예시상점"), .approval(12_345))
        XCTAssertEqual(sms(.wooriCardSMS, "우리(0000)승인취소\n홍*동님\n12,345원 일시불\n11/08 12:34\n예시상점\n누적123,456원"), .cancellation(12_345))
        XCTAssertEqual(sms(.nhCardSMS, "NH카드0*0*승인\n홍*동\n12,345원 체크\n11/08 12:34\n예시충전소\n잔액123,456원"), .approval(12_345))
        XCTAssertEqual(sms(.samsungCardSMS, "삼성0000승인 홍*동\n12,345원 일시불\n11/08 12:34\n예시상점\n누적123,456원"), .approval(12_345))
        XCTAssertEqual(sms(.samsungCardSMS, "삼성가족카드승인0000\n11/08 12:34\n12,345원\n일시불\n예시상점"), .approval(12_345))
        XCTAssertEqual(sms(.lotteCardSMS, "롯데0000 승인\n12,345원 일시불\n11/08 12:34\n예시상점"), .approval(12_345))
        XCTAssertEqual(sms(.lotteCardSMS, "예시상점 12,345원 승인\n홍*동\n롯데0*0* 일시불 11/08 12:34"), .approval(12_345))
    }

    func testRejectsCardMessagesThatAreNotClearPayments() {
        for (source, text) in [
            (PaymentSource.wooriCardSMS, "우리(0000)승인거절 홍*동님 12,345원 11/08 12:34 한도초과"),
            (.wooriCardSMS, "우리(0000)승인 홍*동님 12,345원 일시불 11/08 12:34 예시 5,000원샵"), // 금액이 둘
            (.wooriCardSMS, "우리(0000)해외승인 홍*동님 USD 12.50 11/08 12:34 EXAMPLE"),
            (.kbCreditSMS, "KB국민카드 11월 결제예정금액 123,456원"),
            (.kbCreditSMS, "KB국민체크(0000)\n홍*동님\n11/08 12:34\n12,345원\n예시상점 사용"),
            (.samsungCardSMS, "삼성카드 11/25 결제금액 123,456원"),
            (.lotteCardSMS, "(광고) 롯데카드 12,345원 할인 11/08 12:34"),
            (.lotteCardSMS, "우리(0000)승인 홍*동님 12,345원 일시불 11/08 12:34 롯데마트"),
        ] { XCTAssertNil(sms(source, text), text) }
    }

    private func alert(_ app: String, _ title: String, _ body: String) -> String { "\(body) AYR알림 \(app) AYR알림 \(title)" }

    func testParsesAppPaymentAlerts() {
        XCTAssertEqual(PaymentSource.tossNotification.parse(alert("토스", "12,300원 결제", "하나체크 | 예시상점(일시불)\n잔액 100,000원")), .approval(12_300))
        XCTAssertEqual(PaymentSource.tossNotification.parse(alert("토스", "카드 알림 받기", "12,300원 결제 취소\n하나체크 | 예시상점")), .cancellation(12_300))
        XCTAssertEqual(PaymentSource.tossNotification.parse(alert("토스", "15,000원 결제 완료", "토스페이 결제 혜택으로 10원 받았어요")), .approval(15_000))
        XCTAssertEqual(PaymentSource.tossNotification.parse(alert("토스", "", "예시상점에서 5,000원을 결제했어요")), .approval(5_000))
        XCTAssertEqual(PaymentSource.kakaoBankNotification.parse(alert("카카오뱅크", "카드 결제 1,200원", "체크카드(0000) | 예시충전소\n잔액 50,000원")), .approval(1_200))
        XCTAssertEqual(PaymentSource.kakaoBankNotification.parse(alert("카카오뱅크", "카드 결제취소 1,200원", "예시상점")), .cancellation(1_200))
        XCTAssertEqual(PaymentSource.kakaoPayNotification.parse(alert("카카오페이", "결제 완료", "예시상점 결제금액: 5,000원")), .approval(5_000))
        XCTAssertEqual(PaymentSource.naverPayNotification.parse(alert("NAVER", "네이버페이", "예시상점 5,000원 결제 완료")), .approval(5_000))
    }

    func testRejectsAppAlertsThatAreNotPayments() {
        for (source, app, title, body) in [
            (PaymentSource.tossNotification, "토스", "2,500원 결제 실패", "예시상점"),
            (.tossNotification, "토스", "홍길동님에게 50,000원을 보냈어요", "토스뱅크 통장"),
            (.tossNotification, "토스", "10,000원 충전 완료", "토스머니"),
            (.tossNotification, "토스", "5,000원 결제하면 1,000원 적립", ""),
            (.tossNotification, "토스", "토스페이", "결제 혜택으로 10원 받았어요"),
            (.tossNotification, "카카오페이", "5,000원 결제", ""), // 다른 앱
            (.kakaoBankNotification, "카카오뱅크", "출금 1,200원", "입출금통장(0000) → 홍길동"),
            (.kakaoBankNotification, "카카오뱅크", "입금 1,200원", "카드 결제 리워드"),
            (.naverPayNotification, "NAVER", "결제 예정 5,000원", "정기결제"),
        ] { XCTAssertNil(source.parse(alert(app, title, body)), title) }
        XCTAssertNil(PaymentSource.tossNotification.parse("5,000원 결제")) // 앱 이름이 없으면 해석하지 않음
    }

    func testCardMessagesStillParseWithAlertDetailsAttached() {
        XCTAssertEqual(PaymentSource.kbCheckSMS.parse(alert("메시지", "1588-0000", kbApproval)), .approval(5_100))
    }

    private let shinhanApproval = "[Web발신]\n신한카드(0000)승인 홍*동 12,345원(일시불)11/08 12:34 예시상점 누적123,456원"

    func testParsesShinhanApprovalAndCancellation() {
        XCTAssertEqual(parseShinhanMessage(shinhanApproval), .approval(12_345))
        let multiline = "[Web발신]\n신한카드(0000)승인\n홍*동\n12,345원(일시불)\n11/08 12:34\n예시상점\n누적123,456원"
        XCTAssertEqual(parseShinhanMessage(multiline), .approval(12_345))
        XCTAssertEqual(parseShinhanMessage("신한카드(0000)승인 홍*동 360,000원(03개월)11/08 12:34 예시상점"), .approval(360_000))
        XCTAssertEqual(parseShinhanMessage("[Web발신]\n신한카드 (0000) 매출취소 홍*동 12,345원 11/08 예시상점"), .cancellation(12_345))
    }

    func testRejectsUnknownShinhanMessages() {
        XCTAssertNil(parseShinhanMessage("신한카드(0000)승인 거절 11/08 12:34 한도초과"))
        XCTAssertNil(parseShinhanMessage("신한카드(0000)승인취소 홍*동 12,345원 11/08 12:34 예시상점")) // 미확인 형식
        XCTAssertNil(parseShinhanMessage("신한카드(0000)승인 홍*동 USD 12.50 11/08 12:34 EXAMPLE"))
    }

    func testParsesHyundaiApproval() {
        XCTAssertEqual(parseHyundaiMessage("현대 예시 승인\n홍*동\n11,000원 일시불\n11/08 12:34\n예시상점\n누적123,456원"), .approval(11_000))
        XCTAssertEqual(parseHyundaiMessage("현대카드예시 승인 홍*동 10,000원 일시불 11/08 12:34 예시상점 누적123,456원"), .approval(10_000))
        XCTAssertEqual(parseHyundaiMessage("현대 예시 승인\n홍*동\n360,000원 3개월\n11/08 12:34\n예시상점"), .approval(360_000))
    }

    func testRejectsHyundaiOverseasCancellationAndOtherCards() {
        XCTAssertNil(parseHyundaiMessage("현대 예시 해외승인 홍*동님 11/08 12:34 JPY 2,000.00 EXAMPLE"))
        XCTAssertNil(parseHyundaiMessage("현대 예시 승인취소\n홍*동\n11,000원 일시불\n11/08 12:34\n예시상점"))
        XCTAssertNil(parseHyundaiMessage("[Web발신]\nKB국민체크(1234)\n홍*동님\n11/03 19:46\n5,100원\n현대예시점 사용"))
    }

    func testParsesHanaApprovalAndCancellation() {
        XCTAssertEqual(parseHanaMessage("하나(0*0*) 홍*동님 일시불 100,000원 11/08 12:34 누적 238,000원 예시상점"), .approval(100_000))
        XCTAssertEqual(parseHanaMessage("하나(0*0*) 홍*동님 일시불 100,000원 11/08 12:34 승인 예시상점"), .approval(100_000))
        XCTAssertEqual(parseHanaMessage("하나(0*0*) 홍*동님 일시불취소 70,000원 11/08 12:34 누적 238,000원 예시상점"), .cancellation(70_000))
        XCTAssertEqual(parseHanaMessage("하나(0*0*) 홍*동님 일시불 100,000원 11/08 12:34 승인취소 예시상점"), .cancellation(100_000))
        XCTAssertNil(parseHanaMessage("하나(0*0*) 홍*동님 장기카드대출(카드론) 11/08 12:34 238,000원 승인 즉시승인"))
    }

    func testSettingsParseCreditCardSources() {
        let shinhan = AppSettings(identity: .student, sources: [.shinhanCreditSMS])!
        XCTAssertEqual(shinhan.parse(shinhanApproval), .approval(12_345))
        XCTAssertNil(shinhan.parse(kbApproval))

        XCTAssertEqual(PaymentSource.shinhanCreditSMS.testMessage, "[Web발신] 신한카드 AYR테스트")
        XCTAssertEqual(PaymentSource.hanaCreditSMS.testMessage, "[Web발신] 하나( AYR테스트")
        for source in [PaymentSource.shinhanCreditSMS, .hyundaiCreditSMS, .hanaCreditSMS] {
            let settings = AppSettings(identity: .student, sources: [source])!
            XCTAssertEqual(settings.parse(source.testMessage), .test)
        }
    }

    func testApprovalsSumAndRejectNonPositive() {
        var day = DailySpending(day: "2026-11-03")
        XCTAssertTrue(day.apply(.approval(8_500)))
        XCTAssertTrue(day.apply(.approval(8_500))) // 같은 금액의 별도 결제
        XCTAssertFalse(day.apply(.approval(0)))
        XCTAssertFalse(day.apply(.approval(-100)))
        XCTAssertEqual(day.total, 17_000)
    }

    func testCancellationOnlyMatchesTodaysApproval() {
        var day = DailySpending(day: "2026-11-03", approvals: [8_500, 3_000])
        XCTAssertTrue(day.apply(.cancellation(3_000)))
        XCTAssertEqual(day.total, 8_500)
        XCTAssertFalse(day.apply(.cancellation(3_000))) // 이미 취소됨 / 전날 결제
        XCTAssertFalse(day.apply(.cancellation(1_000))) // 부분 취소
        XCTAssertFalse(day.apply(.cancellation(0)))
        XCTAssertEqual(day.total, 8_500)
    }

    func testRollsOverOnNewDay() {
        let today = DailySpending(day: "2026-11-03", approvals: [5_000])
        XCTAssertEqual(today.rolled(to: "2026-11-03").total, 5_000)
        XCTAssertEqual(today.rolled(to: "2026-11-04"), DailySpending(day: "2026-11-04"))
    }

    func testDayKeyUsesGivenTimeZone() {
        var seoul = Calendar(identifier: .gregorian)
        seoul.timeZone = TimeZone(identifier: "Asia/Seoul")!
        let utcLateNight = Date(timeIntervalSince1970: 1_793_718_000) // 2026-11-03T15:00:00Z = 서울 11-04 00:00
        XCTAssertEqual(dayKey(for: utcLateNight, calendar: seoul), "2026-11-04")
        XCTAssertEqual(dayKey(for: utcLateNight.addingTimeInterval(-1), calendar: seoul), "2026-11-03")
    }

    private let kbApproval = "[Web발신]\nKB국민체크(1234)\n홍*동님\n11/03 19:46\n5,100원\n가게이름 사용"

    func testParsesKBCheckApproval() {
        XCTAssertEqual(parseKBMessage(kbApproval), .approval(5_100))
        XCTAssertEqual(parseKBMessage(kbApproval.replacingOccurrences(of: "\n", with: "\r\n")), .approval(5_100))
        XCTAssertEqual(parseKBMessage(kbApproval.replacingOccurrences(of: "5,100원", with: "1,234,567원")), .approval(1_234_567))
    }

    func testParsesKBCheckCancellation() {
        let cancellation = "[Web발신]\nKB국민체크\n홍*동님\n11/03 19:46\n5,100원\n가게이름\n승인취소"
        XCTAssertEqual(parseKBMessage(cancellation), .cancellation(5_100))
        XCTAssertEqual(parseKBMessage(cancellation.replacingOccurrences(of: "가게이름", with: "예시PG_승인")), .cancellation(5_100))
        XCTAssertNil(parseKBMessage(cancellation.replacingOccurrences(of: "승인취소", with: "승인거절:잔액 부족")))
        // 금액이 둘이면 애매하므로 차감하지 않는다.
        XCTAssertNil(parseKBMessage(cancellation.replacingOccurrences(of: "5,100원", with: "5,100원\n1,000원")))
    }

    func testRejectsUnknownKBMessages() {
        XCTAssertNil(parseKBMessage(kbApproval.replacingOccurrences(of: "가게이름 사용", with: "가게이름")))
        XCTAssertNil(parseKBMessage(kbApproval.replacingOccurrences(of: "KB국민체크", with: "OO은행")))
        XCTAssertNil(parseKBMessage(kbApproval.replacingOccurrences(of: "5,100원\n", with: "")))
        XCTAssertNil(parseKBMessage(kbApproval.replacingOccurrences(of: "5,100원", with: "0원")))
        XCTAssertNil(parseKBMessage(kbApproval.replacingOccurrences(of: "5,100원", with: "5,100원\n누적\n9,000원")))
        XCTAssertNil(parseKBMessage(""))
    }

    func testSettingsCodableRoundTrip() throws {
        let settings = AppSettings(identity: .worker, dailyBudget: 40_000, sources: [.kbCheckSMS])!
        XCTAssertEqual(try JSONDecoder().decode(AppSettings.self, from: JSONEncoder().encode(settings)), settings)
    }

    func testCodableRoundTrip() throws {
        let day = DailySpending(day: "2026-11-03", approvals: [1, 2])
        let decoded = try JSONDecoder().decode(DailySpending.self, from: JSONEncoder().encode(day))
        XCTAssertEqual(decoded, day)
    }
}
