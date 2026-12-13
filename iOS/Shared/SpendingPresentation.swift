import Foundation
import AYRCore

extension AppSettings {
    var smsAutomationSources: [PaymentSource] {
        PaymentSource.allCases.filter {
            sources.contains($0) && $0.isSupported && $0.filterKeyword?.isEmpty == false
        }
    }
}

func money(_ value: Int) -> String {
    value.formatted(.number.locale(Locale(identifier: "ko_KR"))) + "원"
}

func positiveMoney(_ text: String) -> Int? {
    guard !text.isEmpty, text.allSatisfy({ $0.isASCII && $0.isNumber }),
          let value = Int(text), value > 0, value <= maximumMoney else { return nil }
    return value
}

/// The day's spending as a stock fall, without the won unit (DESIGN.md): `−32,400`, and `0` with no sign.
func tickerMoney(_ value: Int) -> String {
    let digits = value.formatted(.number.locale(Locale(identifier: "ko_KR")))
    return value == 0 ? digits : "−" + digits
}

/// Whole percent of the budget spent; it keeps counting past 100. `maximumMoney * 100` still fits in Int.
func spendPercent(total: Int, budget: Int) -> Int {
    budget > 0 ? total * 100 / budget : 100
}

func changeLine(total: Int, budget: Int) -> String {
    "▼ \(spendPercent(total: total, budget: budget))% · 기준 \(budget.formatted(.number.locale(Locale(identifier: "ko_KR"))))"
}

/// `내 지갑 · 칭호`; an identity this build does not know (or none) has no title.
func walletTitle(identityRaw: String?, total: Int, budget: Int) -> String {
    guard let identity = identityRaw.flatMap(Identity.init(rawValue:)) else { return "내 지갑" }
    return "내 지갑 · \(rankTitle(identity, total: total, budget: budget))"
}
