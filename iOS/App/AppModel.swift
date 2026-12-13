import AYRCore
import Combine
import Foundation
import WidgetKit

@MainActor
final class AppModel: ObservableObject {
    @Published private(set) var ledger: SpendingLedger?
    @Published private(set) var error: String?
    @Published private(set) var activityNotice: String?
    @Published private(set) var canResetRecords = false
    @Published private(set) var resettingRecords = false
    /// 예시 기록 보기: the screens show the fixed example; edits are refused so the real ledger cannot change by mistake.
    @Published private(set) var demoMode = false
    static let demoBlocked = "예시 기록을 보는 중이라 바꿀 수 없어요. 설정에서 예시 기록을 끄면 돼요."

    func reload() {
        do {
            let store = try SpendingStore()
            demoMode = store.demoMode
            ledger = try store.display()
            error = nil
            canResetRecords = false
        } catch {
            self.error = error.localizedDescription
            canResetRecords = (error as? SpendingStoreError)?.canReset == true
        }
    }

    @discardableResult
    func save(settings: AppSettings, monthlyBudget: Int?, finishOnboarding: Bool = false) -> Bool {
        update {
            try $0.updateSettings(settings, monthlyBudget: monthlyBudget)
            if finishOnboarding { $0.completeOnboarding() }
        }
    }

    func addSpending(_ amount: Int, expectedDay: String) -> Bool {
        update { try $0.addSpending(amount, expectedDay: expectedDay) }
    }

    func removeSpending(at index: Int, expected: DailySpending) -> Bool {
        update { try $0.removeSpending(at: index, expected: expected) }
    }

    private func update(_ change: (inout SpendingLedger) throws -> Void) -> Bool {
        if (try? SpendingStore().demoMode) == true {
            reload()
            error = Self.demoBlocked
            return false
        }
        do {
            ledger = try SpendingStore().modify(change)
            error = nil
            canResetRecords = false
            WidgetCenter.shared.reloadAllTimelines()
            return true
        } catch {
            // 수신·삭제로 목록이 바뀐 경우 최신 기록을 보여주되 실패 안내는 유지한다.
            if let latest = try? SpendingStore().read() { ledger = latest }
            self.error = error.localizedDescription
            canResetRecords = (error as? SpendingStoreError)?.canReset == true
            return false
        }
    }

    func setDemoMode(_ on: Bool) async -> Bool {
        do {
            try SpendingStore().setDemoMode(on)
        } catch {
            self.error = error.localizedDescription
            return false
        }
        WidgetCenter.shared.reloadAllTimelines()
        await refreshActivity()
        return error == nil
    }

    func refreshActivity() async {
        // 저장 뒤 다른 Intent가 실행됐을 수 있으므로 최신 합계를 다시 읽는다.
        reload()
        guard error == nil, let ledger else { return }
        activityNotice = await LiveActivityManager.sync(ledger)
    }

    func resetRecords() async {
        guard canResetRecords, !resettingRecords else { return }
        resettingRecords = true
        defer { resettingRecords = false }
        do {
            ledger = try SpendingStore().resetPreservingOriginal()
            error = nil
            canResetRecords = false
            activityNotice = nil
            WidgetCenter.shared.reloadAllTimelines()
            await LiveActivityManager.endAll()
        } catch {
            reload()
            self.error = error.localizedDescription
        }
    }
}
