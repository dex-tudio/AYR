import AppIntents
import AYRCore
import Foundation
import WidgetKit

struct ProcessPaymentIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "AYR 결제 처리"
    static var description = IntentDescription("결제 문자를 오늘 쓴 돈에 더하고 잠금화면에 보여줘요. 문자 내용은 저장하지 않아요.")
    static var openAppWhenRun: Bool = false

    @Parameter(title: "문자 본문")
    var text: String

    static var parameterSummary: some ParameterSummary {
        Summary("AYR 결제 처리: \(\.$text)")
    }

    @MainActor
    func perform() async throws -> some IntentResult {
        var receptionError: LedgerError?
        // 예시 기록을 보는 중이어도 결제는 언제나 실제 장부에 저장한다. 잠금화면은 보이는 장부(예시 또는 실제)를 따른다.
        let store = try SpendingStore()
        let ledger = try store.modify { ledger in
            // 처리 실패도 저장한 뒤 알리므로 앱에서 마지막 호출 결과를 확인할 수 있다.
            do { _ = try ledger.receive(text) }
            catch let error as LedgerError { receptionError = error }
        }
        WidgetCenter.shared.reloadAllTimelines()
        if let receptionError { throw receptionError }
        _ = await LiveActivityManager.sync((try? store.display()) ?? ledger)
        // 결과 문구를 돌려주면 결제마다 단축어 알림이 뜬다. 마지막 결과는 앱의 연결 확인에서 보여준다.
        return .result()
    }
}

struct AYRShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: ProcessPaymentIntent(), phrases: ["\(.applicationName) 결제 처리"], shortTitle: "AYR 결제 처리", systemImageName: "creditcard")
    }
}
