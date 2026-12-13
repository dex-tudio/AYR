import AYRCore

precondition(money(0) == "0원")
precondition(money(1_234_567) == "1,234,567원")
print("PASS shared won formatting")

precondition(positiveMoney("1") == 1)
precondition(positiveMoney(String(maximumMoney)) == maximumMoney)
print("PASS positive money bounds")

for text in ["", "0", "-1", "+1", " 1", "1 ", "1,000", "1.5", "１２３", "١٢٣", String(maximumMoney + 1), String(Int.max) + "0"] {
    precondition(positiveMoney(text) == nil)
}
print("PASS invalid money input rejected")
let noSources = AppSettings(identity: .student)!
precondition(noSources.smsAutomationSources.isEmpty)
print("PASS no automation guide for empty selection")

let alertOnly = AppSettings(identity: .student, sources: [.tossNotification])!
precondition(alertOnly.smsAutomationSources.isEmpty)
print("PASS app alert sources excluded from SMS guides")

let selected = AppSettings(identity: .student, sources: [.kbCheckSMS, .tossNotification])!
precondition(selected.smsAutomationSources == [.kbCheckSMS])
print("PASS only selected supported SMS sources shown")

for source in selected.smsAutomationSources {
    precondition(source.testMessage.contains(source.filterKeyword!))
    precondition(selected.parse(source.testMessage) == .test)
    var day = DailySpending(day: "2026-11-08")
    precondition(!day.apply(selected.parse(source.testMessage)!))
    precondition(day.total == 0)
}
print("PASS guide test messages match filter without counting spending")
precondition(tickerMoney(0) == "0")
precondition(tickerMoney(32_400) == "−32,400")
precondition(spendPercent(total: 32_400, budget: 50_000) == 64)
precondition(spendPercent(total: 75_000, budget: 50_000) == 150)
precondition(spendPercent(total: maximumMoney, budget: 1) == maximumMoney * 100)
precondition(changeLine(total: 32_400, budget: 50_000) == "▼ 64% · 기준 50,000")
print("PASS ticker amount and change line")

precondition(walletTitle(identityRaw: "worker", total: 32_400, budget: 50_000) == "내 지갑 · 월급 도둑맞음")
precondition(walletTitle(identityRaw: "student", total: 0, budget: 20_000) == "내 지갑 · 사실상 재벌 2세")
precondition(walletTitle(identityRaw: "retired", total: 0, budget: 20_000) == "내 지갑")
precondition(walletTitle(identityRaw: nil, total: 0, budget: 20_000) == "내 지갑")
print("PASS wallet title follows identity and band, unknown identity has none")
print("Presentation checks: 9 passed")
