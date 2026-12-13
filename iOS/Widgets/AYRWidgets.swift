import ActivityKit
import AYRCore
import SwiftUI
import WidgetKit

@main
struct AYRWidgets: WidgetBundle {
    var body: some Widget {
        SpendingWidget()
        SpendingLiveActivity()
    }
}

private struct SpendingEntry: TimelineEntry {
    let date: Date
    let total: Int?
    let budget: Int
    let nextBudget: Int
    let message: String?
    var identity: String? = nil
}

private struct SpendingProvider: TimelineProvider {
    func placeholder(in context: Context) -> SpendingEntry {
        SpendingEntry(date: Date(), total: 0, budget: 20_000, nextBudget: 20_000, message: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (SpendingEntry) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : entry(at: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SpendingEntry>) -> Void) {
        let now = Date()
        let current = entry(at: now)
        let calendar = spendingCalendar()
        let midnight = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now))!
        let next = SpendingEntry(date: midnight, total: current.total.map { _ in 0 }, budget: current.nextBudget, nextBudget: current.nextBudget,
                                 message: current.message, identity: current.identity)
        completion(Timeline(entries: [current, next], policy: .atEnd))
    }

    private func entry(at date: Date) -> SpendingEntry {
        do {
            let ledger = try SpendingStore().display(now: date)
            guard ledger.onboardingCompleted else {
                return SpendingEntry(date: date, total: nil, budget: ledger.settings.dailyBudget, nextBudget: ledger.settings.dailyBudget, message: "AYR에서 시작하기")
            }
            return SpendingEntry(date: date, total: ledger.current.total, budget: ledger.currentBudget, nextBudget: ledger.settings.dailyBudget,
                                 message: nil, identity: ledger.settings.identity.rawValue)
        } catch {
            return SpendingEntry(date: date, total: nil, budget: 20_000, nextBudget: 20_000, message: "앱에서 기록 확인")
        }
    }
}

private struct SpendingWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "AYRSpending", provider: SpendingProvider()) { entry in
            SpendingWidgetView(entry: entry)
        }
        .configurationDisplayName("오늘 쓴 돈")
        .description("내 지갑 시세와 칭호를 바로 확인해요.")
        .supportedFamilies([.accessoryInline, .accessoryRectangular, .systemSmall])
    }
}

private struct SpendingWidgetView: View {
    let entry: SpendingEntry
    @Environment(\.widgetFamily) private var family
    @Environment(\.redactionReasons) private var redaction

    // Hidden (locked): a band color on the redacted amount would still give the band away, so it stays the text color.
    private var hidden: Bool { redaction.contains(.privacy) }

    var body: some View {
        Group {
            if let total = entry.total {
                let title = walletTitle(identityRaw: entry.identity, total: total, budget: entry.budget)
                if family == .accessoryInline {
                    Text("내 지갑 \(tickerMoney(total)) ▼\(spendPercent(total: total, budget: entry.budget))%")
                } else if family == .systemSmall {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(title).font(.custom(AYRTheme.display, size: 13, relativeTo: .caption))
                            .foregroundStyle(AYRTheme.badge).lineLimit(1).minimumScaleFactor(0.6)
                        Text(tickerMoney(total))
                            .font(.custom(AYRTheme.number, size: 30, relativeTo: .title))
                            .foregroundStyle(hidden ? AYRTheme.text : bandColor(total: total, budget: entry.budget))
                            .lineLimit(1).minimumScaleFactor(0.3)
                        Text(changeLine(total: total, budget: entry.budget))
                            .font(.custom(AYRTheme.number, size: 12, relativeTo: .caption))
                            .foregroundStyle(hidden ? AYRTheme.muted : bandColor(total: total, budget: entry.budget))
                            .lineLimit(1).minimumScaleFactor(0.5)
                        Spacer(minLength: 0)
                        if total >= entry.budget && !hidden {
                            Text("거래정지").font(.custom(AYRTheme.display, size: 15, relativeTo: .subheadline))
                                .foregroundStyle(AYRTheme.onHalt).padding(.horizontal, 6).padding(.vertical, 2).background(AYRTheme.halt)
                        } else {
                            Text(phrase(total: total, budget: entry.budget))
                                .font(.custom(AYRTheme.display, size: 15, relativeTo: .subheadline)).foregroundStyle(AYRTheme.text)
                                .lineLimit(1).minimumScaleFactor(0.6)
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .accessibilityElement(children: .combine)
                } else {
                    // Lock screen: the system tints this, so it carries no color of its own.
                    VStack(alignment: .leading, spacing: 1) {
                        Text(title).font(.custom(AYRTheme.display, size: 12, relativeTo: .caption2)).lineLimit(1).minimumScaleFactor(0.6)
                        Text(tickerMoney(total)).font(.custom(AYRTheme.number, size: 20, relativeTo: .headline))
                            .lineLimit(1).minimumScaleFactor(0.4).widgetAccentable()
                        Text("▼ \(spendPercent(total: total, budget: entry.budget))% · \(phrase(total: total, budget: entry.budget))")
                            .font(.custom(AYRTheme.display, size: 12, relativeTo: .caption2)).lineLimit(1).minimumScaleFactor(0.6)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityElement(children: .combine)
                }
            } else {
                Label(entry.message ?? "앱에서 기록 확인", systemImage: "exclamationmark.circle")
                    .font(.caption)
            }
        }
        .privacySensitive()
        .containerBackground(for: .widget) { AYRTheme.background }
    }
}

private struct SpendingLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SpendingActivityAttributes.self) { context in
            SpendingActivityView(state: context.state, isStale: context.isStale)
                .activityBackgroundTint(AYRTheme.background)
                .activitySystemActionForegroundColor(AYRTheme.text)
        } dynamicIsland: { context in
            let expired = context.isStale || context.state.day != dayKey(for: Date())
            let total = expired ? 0 : context.state.total
            let budget = context.state.budget
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(walletTitle(identityRaw: context.state.identity, total: total, budget: budget))
                        .font(.custom(AYRTheme.display, size: 15, relativeTo: .subheadline)).foregroundStyle(AYRTheme.badge)
                        .lineLimit(1).minimumScaleFactor(0.6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(tickerMoney(total)).font(.custom(AYRTheme.number, size: 20, relativeTo: .headline))
                        .foregroundStyle(bandColor(total: total, budget: budget)).lineLimit(1).minimumScaleFactor(0.4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(expired ? "앱에서 새로고침" : "▼ \(spendPercent(total: total, budget: budget))% · \(phrase(total: total, budget: budget))")
                        .font(.custom(AYRTheme.display, size: 15, relativeTo: .subheadline))
                }
            } compactLeading: {
                Text("▼").foregroundStyle(AYRTheme.fall).accessibilityHidden(true)
            } compactTrailing: {
                Text(tickerMoney(total)).font(.custom(AYRTheme.number, size: 12, relativeTo: .caption2))
                    .foregroundStyle(bandColor(total: total, budget: budget)).lineLimit(1).minimumScaleFactor(0.3)
                    .accessibilityLabel("오늘 쓴 돈 \(money(total))")
            } minimal: {
                Text("▼").foregroundStyle(AYRTheme.fall).accessibilityLabel("오늘 쓴 돈")
            }
        }
    }
}

private struct SpendingActivityView: View {
    let state: SpendingActivityAttributes.ContentState
    let isStale: Bool
    @Environment(\.redactionReasons) private var redaction

    var body: some View {
        let expired = isStale || state.day != dayKey(for: Date())
        let total = expired ? 0 : state.total
        // Expired or hidden (locked) shows no band color: not today's amount, or not to be shown.
        let plain = expired || redaction.contains(.privacy)
        let tone = plain ? AYRTheme.text : bandColor(total: total, budget: state.budget)
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(walletTitle(identityRaw: state.identity, total: total, budget: state.budget))
                    .font(.custom(AYRTheme.display, size: 15, relativeTo: .subheadline)).foregroundStyle(AYRTheme.badge)
                    .lineLimit(1).minimumScaleFactor(0.6)
                Spacer()
                if !plain && total >= state.budget {
                    Text("거래정지").font(.custom(AYRTheme.display, size: 14, relativeTo: .caption))
                        .foregroundStyle(AYRTheme.onHalt).padding(.horizontal, 6).padding(.vertical, 2).background(AYRTheme.halt)
                }
            }
            Text(tickerMoney(total))
                .font(.custom(AYRTheme.number, size: 34, relativeTo: .title)).foregroundStyle(tone)
                .lineLimit(1).minimumScaleFactor(0.4)
            Text(expired ? "날짜가 바뀌었어요 · 앱에서 새로고침" : "\(changeLine(total: total, budget: state.budget)) · \(phrase(total: total, budget: state.budget))")
                .font(.custom(AYRTheme.display, size: 15, relativeTo: .subheadline)).foregroundStyle(AYRTheme.text)
                .lineLimit(1).minimumScaleFactor(0.6)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        // The Live Activity has a fixed height (160pt): title ~20 + amount ~42 + line ~20 + 12 spacing + 24 padding is about 118pt,
        // and at .xxxLarge (the clamp) about 150pt.
        .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
        .background(AYRTheme.background)
        .privacySensitive()
    }
}

#Preview("오늘 지출", as: .systemSmall) {
    SpendingWidget()
} timeline: {
    SpendingEntry(date: .now, total: 0, budget: 20_000, nextBudget: 20_000, message: nil)
    SpendingEntry(date: .now, total: 15_000, budget: 20_000, nextBudget: 20_000, message: nil, identity: "worker")
    SpendingEntry(date: .now, total: maximumMoney, budget: 20_000, nextBudget: 20_000, message: nil)
    SpendingEntry(date: .now, total: nil, budget: 20_000, nextBudget: 20_000, message: "앱에서 기록 확인")
}

#Preview("잠금화면", as: .accessoryRectangular) {
    SpendingWidget()
} timeline: {
    SpendingEntry(date: .now, total: 15_000, budget: 20_000, nextBudget: 20_000, message: nil)
    SpendingEntry(date: .now, total: nil, budget: 20_000, nextBudget: 20_000, message: "AYR에서 시작하기")
}

#Preview("Live Activity", as: .content, using: SpendingActivityAttributes()) {
    SpendingLiveActivity()
} contentStates: {
    SpendingActivityAttributes.ContentState(day: dayKey(for: .now), total: 15_000, budget: 20_000, identity: "worker")
    SpendingActivityAttributes.ContentState(day: dayKey(for: .now), total: maximumMoney, budget: 20_000)
    SpendingActivityAttributes.ContentState(day: "2000-01-01", total: 15_000, budget: 20_000)
}
