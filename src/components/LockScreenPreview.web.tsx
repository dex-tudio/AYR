import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rankTitle, spendPercent, tickerTotal } from '../fun';
import { formatMoney } from '../ledger/contracts';
import type { AppSnapshot, Band } from '../ledger/contracts';
import { fonts, useBandColor, useTheme } from '../theme';
import { FitAmount } from './FitAmount';
import { Body, Card } from './ui';

// A design preview of the iPhone widget and Live Activity (iOS/Widgets/AYRWidgets.swift): title, falling amount, change.
// It is drawn from the app's current snapshot and is not a widget: nothing here is installed on, or shown by, an iPhone.
// Phrase and band come from the snapshot, so the meaning is in the words and never only in the color.
const expiredMessage = '날짜가 바뀌었어요 · 앱에서 새로고침';
const onWallpaper = '#FFFFFF';
const displayText = { fontFamily: fonts.display, fontWeight: '400' } as const;

function Caption({ children }: { children: string }) {
  const theme = useTheme();
  return <Text style={{ color: theme.muted, fontSize: 12 }}>{children}</Text>;
}
// Each mock reads as one picture to a screen reader.
function Mock({ label, testID, style, children }: { label: string; testID: string; style: object; children: ReactNode }) {
  return <View accessible accessibilityRole="image" accessibilityLabel={label} testID={testID} style={style}>{children}</View>;
}

type Shown = { total: string; phrase: string; band: Band; title: string; percent: number; change: string; halted: boolean };

function LockWidget({ shown }: { shown: Shown }) {
  return <Mock testID="lock-widget" label={`잠금화면 위젯 미리보기. ${shown.title}. 오늘 쓴 돈 ${shown.total}. ${shown.phrase}`} style={[styles.wallpaper]}>
    <View style={styles.lockWidget}>
      <Text numberOfLines={1} style={[displayText, { color: onWallpaper, fontSize: 12 }]}>{shown.title}</Text>
      <FitAmount text={shown.total} max={20} min={2} color={onWallpaper} testID="lock-widget-amount" fontFamily={fonts.number} />
      <Text numberOfLines={1} style={[displayText, { color: onWallpaper, fontSize: 12 }]}>▼ {shown.percent}% · {shown.phrase}</Text>
    </View>
  </Mock>;
}

function HaltTag() {
  const theme = useTheme();
  return <Text style={[displayText, styles.halt, { color: theme.onHalt, backgroundColor: theme.halt }]}>거래정지</Text>;
}

function HomeWidget({ shown }: { shown: Shown }) {
  const theme = useTheme();
  const tone = useBandColor();
  return <Mock testID="home-widget" label={`작은 위젯 미리보기. ${shown.title}. 오늘 쓴 돈 ${shown.total}. ${shown.change}. ${shown.phrase}`}
    style={[styles.small, { backgroundColor: theme.bg, borderColor: theme.line }]}>
    <Text numberOfLines={1} style={[displayText, { color: theme.badge, fontSize: 13 }]}>{shown.title}</Text>
    <FitAmount text={shown.total} max={26} min={2} color={tone(shown.band)} testID="home-widget-amount" fontFamily={fonts.number} />
    <Text style={{ color: tone(shown.band), fontSize: 12, fontFamily: fonts.number }}>{shown.change}</Text>
    {shown.halted ? <HaltTag /> : <Text style={[displayText, { color: theme.text, fontSize: 15 }]}>{shown.phrase}</Text>}
  </Mock>;
}

function ActivityCard({ testID, amountID, shown, expired }: { testID: string; amountID: string; shown: Shown; expired?: boolean }) {
  const theme = useTheme();
  const tone = useBandColor();
  const line = expired ? expiredMessage : `${shown.change} · ${shown.phrase}`;
  return <Mock testID={testID} label={`Live Activity 미리보기. ${shown.title}. 오늘 쓴 돈 ${shown.total}. ${line}`}
    style={[styles.activity, { backgroundColor: theme.bg, borderColor: theme.line }]}>
    <View style={styles.activityHead}>
      <Text numberOfLines={1} style={[displayText, { color: theme.badge, fontSize: 15, flexShrink: 1 }]}>{shown.title}</Text>
      {!expired && shown.halted && <HaltTag />}
    </View>
    <FitAmount text={shown.total} max={30} min={2} color={expired ? theme.text : tone(shown.band)} testID={amountID} fontFamily={fonts.number} />
    <Text style={[displayText, { color: theme.text, fontSize: 15 }]}>{line}</Text>
  </Mock>;
}

function Island({ shown }: { shown: Shown }) {
  const theme = useTheme();
  const mark = <Text style={{ color: theme.fall, fontSize: 13 }}>▼</Text>;
  return <View style={styles.islands}>
    <Mock testID="island-compact" label={`Dynamic Island 작은 모양 미리보기. 오늘 쓴 돈 ${shown.total}`} style={styles.compact}>
      {mark}
      <View style={{ flex: 1 }}><FitAmount text={shown.total} max={13} min={2} color={onWallpaper} testID="island-compact-amount" fontFamily={fonts.number} /></View>
    </Mock>
    <Mock testID="island-minimal" label="Dynamic Island 가장 작은 모양 미리보기. 금액 없이 표시만 보여요" style={styles.minimal}>{mark}</Mock>
  </View>;
}

export function LockScreenPreview({ snapshot }: { snapshot: AppSnapshot }) {
  const theme = useTheme();
  const ledger = snapshot.ledger;
  // Like the widget: a record that cannot be read or an unfinished start shows a short pointer to the app, never a zero.
  const fallback = !ledger ? '앱에서 기록 확인' : !ledger.onboardingCompleted ? 'AYR에서 시작하기' : null;
  const identity = snapshot.metadata.identities.find(item => item.raw === ledger?.settings.identity);
  const title = (band: Band) => { const rank = rankTitle(identity?.titles, band); return rank ? `내 지갑 · ${rank}` : '내 지갑'; };
  const shown: Shown | null = ledger && !fallback ? {
    total: tickerTotal(ledger.current.total), phrase: ledger.phrase, band: ledger.band, title: title(ledger.band),
    percent: spendPercent(ledger.current.total, ledger.current.budget),
    change: `▼ ${spendPercent(ledger.current.total, ledger.current.budget)}% · 기준 ${formatMoney(ledger.current.budget).slice(0, -1)}`,
    halted: ledger.band === 'exceeded',
  } : null;
  return <Card title="디자인 미리보기">
    <Body>실제 위젯이 아니에요. iPhone에서 가능한 기능이고, 여기서는 화면 디자인만 보여줘요.</Body>
    {shown ? <>
      <Caption>잠금화면 위젯 (직사각형)</Caption>
      <LockWidget shown={shown} />
      <Caption>홈 화면 작은 위젯</Caption>
      <HomeWidget shown={shown} />
      <Caption>잠금화면 Live Activity</Caption>
      <ActivityCard testID="activity" amountID="activity-amount" shown={shown} />
      <Caption>Dynamic Island (작은 모양 · 가장 작은 모양)</Caption>
      <Island shown={shown} />
      <Caption>날짜가 바뀐 뒤 Live Activity</Caption>
      <ActivityCard testID="activity-expired" amountID="activity-expired-amount" shown={{ ...shown, total: '0', title: title('calm') }} expired />
    </> : <>
      <Mock testID="widget-fallback" label={`위젯 미리보기. ${fallback}`} style={[styles.small, styles.fallback, { backgroundColor: theme.bg, borderColor: theme.line }]}>
        <Text style={{ color: theme.text, fontSize: 14, fontWeight: '700' }}>{fallback}</Text>
      </Mock>
    </>}
    {snapshot.error && shown && <Body small>마지막으로 불러온 기록이에요.</Body>}
  </Card>;
}

const styles = StyleSheet.create({
  wallpaper: { backgroundColor: '#2B3326', borderRadius: 24, padding: 12, alignSelf: 'stretch' },
  lockWidget: { gap: 2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', borderRadius: 16, padding: 8, maxWidth: 220 },
  small: { width: '100%', maxWidth: 170, minHeight: 158, borderWidth: 1, borderRadius: 22, padding: 16, gap: 4 },
  fallback: { justifyContent: 'center' },
  activity: { width: '100%', maxWidth: 360, borderWidth: 1, borderRadius: 22, padding: 16, gap: 4 },
  activityHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  halt: { alignSelf: 'flex-start', fontSize: 14, paddingHorizontal: 6, paddingVertical: 2 },
  islands: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, backgroundColor: '#2B3326', borderRadius: 24, padding: 12 },
  compact: { width: '100%', maxWidth: 230, height: 36, borderRadius: 18, backgroundColor: '#000000', paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  minimal: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
});
