import Foundation

public enum Identity: String, CaseIterable, Codable, Sendable {
    case student, jobSeeker, worker

    public var title: String {
        switch self {
        case .student: "학생"
        case .jobSeeker: "취준생"
        case .worker: "직장인"
        }
    }

    /// 신분별 하루 기준 금액 기본값(원). 사용자가 온보딩·설정에서 바꿀 수 있다.
    public var defaultBudget: Int {
        switch self {
        case .student: 20_000
        case .jobSeeker: 30_000
        case .worker: 50_000
        }
    }

    /// 칭호(DESIGN.md): 여유 · 좀 씀 · 기준 초과 순서.
    public var rankTitles: [String] {
        switch self {
        case .student: ["사실상 재벌 2세", "용돈 탕진 중", "가족 연대보증"]
        case .jobSeeker: ["합격보다 절약", "면접비 개인파산", "부자 코스프레"]
        case .worker: ["퇴사 자금 적립", "월급 도둑맞음", "퇴사 불가 확정"]
        }
    }
}

public let maximumMoney = Int.max / 366

/// 50% 미만 / 100% 미만 / 그 이상. 곱셈 없이 홀수 기준 금액도 정확하게 비교한다.
public func phrase(total: Int, budget: Int) -> String {
    if total < budget / 2 + budget % 2 { return "아직은 여유 있네" }
    if total < budget { return "오늘 좀 쓰는데?" }
    return "님 부자임?"
}

/// 신분과 오늘 합계로 정한 칭호. 구간 경계는 `phrase`와 같다.
public func rankTitle(_ identity: Identity, total: Int, budget: Int) -> String {
    if total < budget / 2 + budget % 2 { return identity.rankTitles[0] }
    if total < budget { return identity.rankTitles[1] }
    return identity.rankTitles[2]
}

public func banner(total: Int, budget: Int) -> String {
    "오늘 \(won(total))원 · \(phrase(total: total, budget: budget))"
}

public struct AppSettings: Codable, Equatable, Sendable {
    public var identity: Identity
    public let dailyBudget: Int
    public var sources: Set<PaymentSource>

    /// 기준 금액은 원 단위 양의 정수만 받는다.
    public init?(identity: Identity, dailyBudget: Int? = nil, sources: Set<PaymentSource> = []) {
        let budget = dailyBudget ?? identity.defaultBudget
        guard budget > 0, budget <= maximumMoney else { return nil }
        self.identity = identity
        self.dailyBudget = budget
        self.sources = sources
    }

    private enum CodingKeys: String, CodingKey { case identity, dailyBudget, sources }

    public init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        guard let settings = AppSettings(
            identity: try values.decode(Identity.self, forKey: .identity),
            dailyBudget: try values.decode(Int.self, forKey: .dailyBudget),
            sources: try values.decode(Set<PaymentSource>.self, forKey: .sources)
        ) else { throw LedgerError.invalidStoredData }
        self = settings
    }

    /// 선택한 수단 중 지원되는 것만 해석에 쓴다. 테스트 표식이 있으면 합산하지 않는 `.test`.
    public func parse(_ text: String) -> PaymentEvent? {
        text.contains(PaymentSource.testMarker) ? .test : match(text)?.event
    }

    func match(_ text: String) -> (source: PaymentSource, event: PaymentEvent)? {
        for source in PaymentSource.allCases where sources.contains(source) && source.isSupported {
            if let event = source.parse(text) { return (source, event) }
        }
        return nil
    }
}

public enum PaymentEvent: Equatable, Sendable {
    case approval(Int)
    case cancellation(Int)
    /// 자동화 수신 테스트. 합산하지 않는다.
    case test

    var signedAmount: Int {
        switch self {
        case .approval(let amount): amount
        case .cancellation(let amount): -amount
        case .test: 0
        }
    }
}

/// 결제 수단 + 수신 경로. 수단마다 경로를 하나로 정해 같은 결제를 두 번 합산하지 않는다.
public enum PaymentSource: String, CaseIterable, Codable, Sendable {
    case kbCheckSMS
    case shinhanCreditSMS
    case hyundaiCreditSMS
    case hanaCreditSMS
    case kbCreditSMS
    case wooriCardSMS
    case nhCardSMS
    case samsungCardSMS
    case lotteCardSMS
    case tossNotification
    case kakaoBankNotification
    case kakaoPayNotification
    case naverPayNotification

    public static let testMarker = "AYR테스트"

    public var title: String {
        switch self {
        case .kbCheckSMS: "KB국민 체크카드 · 문자"
        case .shinhanCreditSMS: "신한카드 신용 · 문자"
        case .hyundaiCreditSMS: "현대카드 신용 · 문자"
        case .hanaCreditSMS: "하나카드 신용 · 문자"
        case .kbCreditSMS: "KB국민카드 신용 · 문자"
        case .wooriCardSMS: "우리카드 · 문자"
        case .nhCardSMS: "NH농협카드 · 문자"
        case .samsungCardSMS: "삼성카드 · 문자"
        case .lotteCardSMS: "롯데카드 · 문자"
        case .tossNotification: "토스뱅크 체크카드·토스페이 · 토스 알림"
        case .kakaoBankNotification: "카카오뱅크 체크카드 · 앱 알림"
        case .kakaoPayNotification: "카카오페이 · 앱 알림"
        case .naverPayNotification: "네이버페이 · 앱 알림"
        }
    }

    /// 알림을 보내는 앱 이름에 들어가는 말. 문자 수단은 빈 배열.
    var appNames: [String] {
        switch self {
        case .tossNotification: ["토스"]
        case .kakaoBankNotification: ["카카오뱅크"]
        case .kakaoPayNotification: ["카카오페이"]
        case .naverPayNotification: ["네이버", "NAVER", "Npay"]
        default: []
        }
    }

    /// 다른 카드를 연결해 쓰는 앱. 같은 결제가 카드 알림으로도 올 수 있다.
    var isWallet: Bool { self == .tossNotification || self == .kakaoPayNotification || self == .naverPayNotification }

    /// 앱 알림 자동화는 iOS 27부터 있다.
    public var isSupported: Bool {
        if appNames.isEmpty { return true }
        if #available(iOS 27, *) { return true }
        return false
    }

    /// 자동화 트리거에 거는 '포함' 필터 문구. 없으면 nil.
    public var filterKeyword: String? {
        switch self {
        case .kbCheckSMS: "KB국민체크"
        case .shinhanCreditSMS: "신한카드"
        case .hyundaiCreditSMS: "현대"
        case .hanaCreditSMS: "하나("
        case .kbCreditSMS: "KB국민카드"
        case .wooriCardSMS: "우리("
        case .nhCardSMS: "NH카드"
        case .samsungCardSMS: "삼성"
        case .lotteCardSMS: "롯데"
        case .tossNotification, .kakaoBankNotification, .kakaoPayNotification, .naverPayNotification: nil
        }
    }

    /// 온보딩·설정에 보여 줄 수신 설정 안내.
    public var instructions: String {
        switch self {
        case .kbCheckSMS: "KB국민카드 카드사용알림을 문자로 받도록 설정해주세요."
        case .shinhanCreditSMS: "신한카드 카드사용알림을 문자로 받도록 설정해주세요. 앱 알림으로 받으면 알림이 실패한 결제만 문자로 와서 일부가 빠져요. 승인과 매출취소를 반영해요."
        case .hyundaiCreditSMS: "현대카드 결제 알림을 문자로 받도록 설정해주세요. 국내 승인만 반영하고 취소·해외 결제는 반영하지 않아요."
        case .hanaCreditSMS: "하나카드 이용알림을 카카오톡이 아닌 문자로 받도록 설정해주세요. 일시불 승인과 취소만 반영해요."
        case .kbCreditSMS: "KB국민카드 카드사용알림을 문자로 받도록 설정해주세요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .wooriCardSMS: "우리카드 이용알림을 문자로 받도록 설정해주세요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .nhCardSMS: "NH농협카드 이용알림을 문자로 받도록 설정해주세요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .samsungCardSMS: "삼성카드 이용알림을 카카오톡이 아닌 문자로 받도록 설정해주세요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .lotteCardSMS: "롯데카드 이용알림을 문자로 받도록 설정해주세요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .tossNotification: "토스 앱의 결제 알림을 켜주세요. 송금과 충전은 더하지 않아요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .kakaoBankNotification: "카카오뱅크 앱의 카드 결제 알림을 켜주세요. 받은 단축어를 편집해 토스가 있는 두 조건에 카카오뱅크 앱을 더해야 해요. 이체와 출금은 더하지 않아요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .kakaoPayNotification: "카카오페이 앱의 결제 알림을 켜주세요. 카카오톡으로 오는 알림은 더하지 못해요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        case .naverPayNotification: "네이버 앱의 결제 알림을 켜주세요. 네이버페이 앱으로 알림을 받으면 받은 단축어의 토스가 있는 두 조건에 그 앱을 더해야 해요. 아직 실제 결제로 확인하지 못했어요. 첫 결제 뒤 금액을 확인해주세요."
        }
    }

    /// 자기 자신에게 보내 자동화를 시험하는 문구. 공유 단축어(`[Web발신]`)와 직접 만든 자동화의 필터를 모두 통과하고 합산되지 않는다.
    public var testMessage: String {
        filterKeyword.map { "[Web발신] \($0) \(Self.testMarker)" } ?? Self.testMarker
    }

    public func parse(_ text: String) -> PaymentEvent? {
        let message = ReceivedMessage(text)
        guard appNames.isEmpty else {
            guard let app = message.app, appNames.contains(where: app.contains) else { return nil }
            return parseAppNotification(message.title + "\n" + message.body, cardOnly: self == .kakaoBankNotification)
        }
        let body = message.body
        return switch self {
        case .kbCheckSMS: parseKBMessage(body)
        case .shinhanCreditSMS: parseShinhanMessage(body)
        case .hyundaiCreditSMS: parseHyundaiMessage(body)
        case .hanaCreditSMS: parseHanaMessage(body)
        case .kbCreditSMS: parseCardMessage(body, head: #/^KB국민카드 ?\(?[0-9*]{4}\)?/#)
        case .wooriCardSMS: parseCardMessage(body, head: #/^우리\([0-9*]{4}\) ?(?:체크카드)?(?:승인|취소)/#)
        case .nhCardSMS: parseCardMessage(body, head: #/^NH카드 ?\(?[0-9*]{4}\)? ?(?:승인|취소)/#)
        case .samsungCardSMS: parseCardMessage(body, head: #/^\[?삼성(?:가족)?(?:카드)?\]? ?(?:[0-9*]{4} ?(?:승인|취소)|(?:승인|취소) ?[0-9*]{4})/#)
        // 2026년 형식은 가맹점이 맨 앞이라 시작 위치를 묻지 않는다.
        case .lotteCardSMS: parseCardMessage(body, head: #/(?:^롯데 ?[0-9*]{4} ?(?:승인|취소)|원 ?(?:승인|취소).*롯데[0-9*]{4})/#)
        case .tossNotification, .kakaoBankNotification, .kakaoPayNotification, .naverPayNotification: nil
        }
    }
}

/// 단축어가 넘기는 글. 공유 단축어는 `본문 AYR알림 앱 이름 AYR알림 제목`을, 직접 만든 자동화는 본문만 넘긴다.
struct ReceivedMessage {
    let body: String
    let app: String?
    let title: String

    init(_ text: String) {
        let parts = text.components(separatedBy: "AYR알림").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
        guard parts.count == 3 else {
            (body, app, title) = (text, nil, "")
            return
        }
        (body, app, title) = (parts[0], parts[1], parts[2])
    }

    /// 직접 만든 자동화와 공유 단축어로 같은 문자가 함께 와도 같은 글로 본다. 문자의 제목(보낸 번호)은 빼고 비교한다.
    func fingerprint(from source: PaymentSource) -> String {
        messageFingerprint((source.appNames.isEmpty ? "" : title) + body.trimmingCharacters(in: .whitespacesAndNewlines))
    }
}

/// 하루치 승인 금액. 알림 원문은 저장하지 않는다.
public struct DailySpending: Codable, Equatable, Sendable {
    /// 기기 현지 날짜 `yyyy-MM-dd`.
    public private(set) var day: String
    public private(set) var approvals: [Int]
    /// 결제를 받은 시각. `approvals`와 같은 길이이고, 시각을 저장하기 전에 받은 결제는 nil이다.
    public private(set) var approvalTimes: [Date?]
    public private(set) var carriedTotal: Int

    public init(day: String, approvals: [Int] = [], carriedTotal: Int = 0) {
        precondition(validDayKey(day) && validAmounts(approvals, carriedTotal: carriedTotal))
        self.day = day
        self.approvals = approvals
        self.approvalTimes = Array(repeating: nil, count: approvals.count)
        self.carriedTotal = carriedTotal
    }

    private enum CodingKeys: String, CodingKey { case day, approvals, approvalTimes, carriedTotal }

    public init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        let day = try values.decode(String.self, forKey: .day)
        let approvals = try values.decode([Int].self, forKey: .approvals)
        let approvalTimes = try values.decodeIfPresent([Date?].self, forKey: .approvalTimes)
            ?? Array(repeating: nil, count: approvals.count)
        let carriedTotal = try values.decodeIfPresent(Int.self, forKey: .carriedTotal) ?? 0
        guard validDayKey(day), validAmounts(approvals, carriedTotal: carriedTotal),
              approvalTimes.count == approvals.count else { throw LedgerError.invalidStoredData }
        self.day = day
        self.approvals = approvals
        self.approvalTimes = approvalTimes
        self.carriedTotal = carriedTotal
    }

    public var total: Int { approvals.reduce(carriedTotal, +) }

    /// 날짜가 바뀌었으면 빈 기록을 돌려준다.
    public func rolled(to day: String) -> DailySpending {
        day == self.day ? self : DailySpending(day: day)
    }

    /// 반영했으면 true. 0원 이하는 거부하고, 취소는 오늘 같은 금액의 승인이 있을 때만 1건 차감한다.
    /// 알림에는 원거래 정보가 없어 전날 결제·부분 취소는 차감하지 않는다.
    @discardableResult
    public mutating func apply(_ event: PaymentEvent, at time: Date? = nil) -> Bool {
        switch event {
        case .approval(let amount):
            guard amount > 0, amount <= maximumMoney - total else { return false }
            approvals.append(amount)
            // 장부 파일은 ISO 8601(초 단위)로 저장한다. 메모리 값도 초로 맞춰야 다시 읽은 값과 같다.
            approvalTimes.append(time.map { Date(timeIntervalSince1970: $0.timeIntervalSince1970.rounded(.down)) })
            return true
        case .cancellation(let amount):
            guard amount > 0, let index = approvals.lastIndex(of: amount) else { return false }
            approvals.remove(at: index)
            approvalTimes.remove(at: index)
            return true
        case .test:
            return false
        }
    }

    mutating func removeApproval(at index: Int) -> Bool {
        guard approvals.indices.contains(index) else { return false }
        approvals.remove(at: index)
        approvalTimes.remove(at: index)
        return true
    }
}

private func validAmounts(_ amounts: [Int], carriedTotal: Int) -> Bool {
    guard carriedTotal >= 0, carriedTotal <= maximumMoney else { return false }
    var total = carriedTotal
    for amount in amounts {
        guard amount > 0, amount <= maximumMoney - total else { return false }
        total += amount
    }
    return true
}

/// KB국민 체크카드 문자를 해석한다. 실제 문자로 확인한 승인(2026-11-03)과 취소(2026-12-26)만 해석하고, 그 외는 nil.
/// 취소는 머리에 카드 끝 4자리가 없고 가게이름 다음 마지막 줄이 `승인취소`다.
/// ```
/// [Web발신]
/// KB국민체크(1234)
/// 홍*동님
/// 11/03 19:46
/// 5,100원
/// 가게이름 사용
/// ```
public func parseKBMessage(_ text: String) -> PaymentEvent? {
    let lines = text.split(whereSeparator: \.isNewline).map { $0.trimmingCharacters(in: .whitespaces) }
    let cancelled = lines.last == "승인취소"
    guard lines.contains(where: { $0.hasPrefix("KB국민체크") }),
          cancelled || lines.last?.hasSuffix(" 사용") == true else { return nil }
    let amounts = lines.compactMap(wonAmount)
    guard amounts.count == 1 else { return nil }
    return cancelled ? .cancellation(amounts[0]) : .approval(amounts[0])
}

/// 줄바꿈·연속 공백을 공백 하나로 펴고 `[Web발신]` 표식을 뺀다. 카드사 문자는 한 줄/여러 줄 저장이 섞여 있다.
func flattened(_ text: String) -> String {
    text.replacingOccurrences(of: "[Web발신]", with: " ")
        .replacingOccurrences(of: "[Web 발신]", with: " ")
        .split(whereSeparator: \.isWhitespace).joined(separator: " ")
}

/// 신한카드 신용 문자. 2026 공개 실문자 기반 예시, 실기기 미확인. 승인·매출취소만 해석한다.
/// `신한카드(0000)승인 홍*동 12,345원(일시불)11/08 12:34 예시상점 누적123,456원`
public func parseShinhanMessage(_ text: String) -> PaymentEvent? {
    guard let match = flattened(text).firstMatch(of: #/^신한카드 ?\([0-9*]{4}\) ?(승인|매출취소) \S+ ([0-9,]+)원/#),
          let amount = wonAmount("\(match.2)원") else { return nil }
    return match.1 == "승인" ? .approval(amount) : .cancellation(amount)
}

/// 현대카드 신용 문자. 2026 공개 실문자 예시 2건, 실기기 미확인. 국내 승인(일시불·할부)만 해석한다.
/// `현대 예시 승인 홍*동 11,000원 일시불 11/08 12:34 예시상점 누적123,456원`
public func parseHyundaiMessage(_ text: String) -> PaymentEvent? {
    guard let match = flattened(text).firstMatch(of: #/^현대.{0,20}?승인 (?:\S+ )?([0-9,]+)원 (?:일시불|[0-9]{1,2}개월)/#),
          let amount = wonAmount("\(match.1)원") else { return nil }
    return .approval(amount)
}

/// 하나카드 신용 문자. 하나카드 공식 예시 이미지, 줄바꿈·실기기 미확인. 일시불 승인·취소만 해석한다.
/// `하나(0*0*) 홍*동님 일시불 100,000원 11/08 12:34 누적 238,000원 예시상점`
public func parseHanaMessage(_ text: String) -> PaymentEvent? {
    let flat = flattened(text)
    guard let match = flat.firstMatch(of: #/^하나\([0-9*]{4}\) \S+ 일시불(취소)? ([0-9,]+)원/#),
          let amount = wonAmount("\(match.2)원") else { return nil }
    return match.1 != nil || flat.contains("승인취소") ? .cancellation(amount) : .approval(amount)
}

/// 공개 예시로만 형식을 아는 카드 문자의 공통 해석(2018~2026 예시, 실기기 미확인).
/// 머리·일시가 맞고 누적·잔액을 뺀 원화 금액이 하나뿐일 때만 해석하고, 애매하면 nil.
func parseCardMessage(_ text: String, head: some RegexComponent) -> PaymentEvent? {
    let flat = flattened(text)
    guard flat.contains(head), flat.contains(#/[0-9]{2}\/[0-9]{2} [0-9]{2}:[0-9]{2}/#),
          !flat.contains(#/광고|거절|실패|예정|대금|청구|해외|카드론|카드대출|현금서비스/#),
          let amount = onlyAmount(in: flat.replacing(#/(?:누적|잔액|잔여|한도)[^0-9]{0,6}[0-9,]+ ?원/#, with: " "), #/([0-9][0-9,]*) ?원/#)
    else { return nil }
    return flat.contains("취소") ? .cancellation(amount) : .approval(amount)
}

/// 앱 결제 알림의 공통 해석. 토스·카카오뱅크는 공개된 실제 알림, 카카오페이·네이버페이는 문구 미확인.
/// 금액이 `결제`와 붙어 있을 때만 읽으므로 송금·충전·잔액·적립 금액은 해석하지 않는다.
/// `12,300원 결제` / `카드 결제 1,200원` / `예시상점에서 5,000원을 결제했어요`
func parseAppNotification(_ text: String, cardOnly: Bool) -> PaymentEvent? {
    let flat = flattened(text.precomposedStringWithCanonicalMapping)
    guard !flat.contains(#/광고|이벤트|쿠폰|거절|실패|예정|요청|대금|청구|충전(?!소)/#) else { return nil }
    let amount = cardOnly
        ? onlyAmount(in: flat, #/카드 ?결제 ?(?:취소)? ?([0-9][0-9,]*) ?원/#)
        : onlyAmount(in: flat, #/([0-9][0-9,]*) ?원(?:을|이)? ?결제(?! ?(?:시 |하면|하고|할 ))/#)
            ?? onlyAmount(in: flat, #/결제 ?(?:금액|완료|취소)? ?:? ?([0-9][0-9,]*) ?원(?! ?(?:이상|할인|적립))/#)
    guard let amount else { return nil }
    return flat.contains(#/취소|환불/#) ? .cancellation(amount) : .approval(amount)
}

/// 서로 다른 금액이 잡히면 어느 것이 결제액인지 알 수 없으므로 nil.
private func onlyAmount(in text: String, _ pattern: some RegexComponent<(Substring, Substring)>) -> Int? {
    let amounts = Set(text.matches(of: pattern).map { String($0.output.1) })
    return amounts.count == 1 ? wonAmount(amounts.first! + "원") : nil
}

/// `5,100원`처럼 금액만 있는 줄. 0원 이하는 nil.
func wonAmount(_ line: String) -> Int? {
    guard line.hasSuffix("원") else { return nil }
    let digits = line.dropLast().replacingOccurrences(of: ",", with: "")
    guard !digits.isEmpty, digits.allSatisfy({ $0.isASCII && $0.isNumber }),
          let amount = Int(digits), amount > 0 else { return nil }
    return amount
}

/// 날짜 기록은 기기 시간대를 따르되 사용자가 선택한 달력과 무관하게 양력으로 저장한다.
public func spendingCalendar(timeZone: TimeZone = .current) -> Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = timeZone
    return calendar
}

public func dayKey(for date: Date, calendar: Calendar = spendingCalendar()) -> String {
    let calendar = spendingCalendar(timeZone: calendar.timeZone)
    let c = calendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
}

func won(_ amount: Int) -> String {
    amount.formatted(.number.locale(Locale(identifier: "en_US")))
}
