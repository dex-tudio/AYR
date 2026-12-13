import { StyleSheet, Text, View } from 'react-native';
import type { Money } from '../ledger/contracts';
import { formatMoney } from '../ledger/contracts';
import { headline, tickerBars } from '../fun';
import { fonts, useTheme } from '../theme';

/** Breaking-news band: the last payment of the day, or that there was none. */
export function NewsBand({ identity, approvals, times }: { identity?: string; approvals: Money[]; times: (string | null)[] }) {
  const theme = useTheme();
  return <View style={[styles.band, { backgroundColor: theme.fall }]}>
    <Text testID="news-band" numberOfLines={1} style={[styles.bandText, { color: theme.onFall }]}>{headline(identity, approvals, times)}</Text>
  </View>;
}

const chartHeight = 120;
// Times fit under every bar only while bars are wide enough; past that only the first and last are labelled.
const labelEveryBar = 5;

/** Falling bars: one per payment, hanging by the running total, with the budget as a dashed halt line. */
export function FallChart({ carried, approvals, times, budget }: { carried: Money; approvals: Money[]; times: (string | null)[]; budget: Money }) {
  const theme = useTheme();
  const { bars, hidden, budgetLine } = tickerBars(carried, approvals, times, budget);
  if (bars.length === 0) return null;
  const last = bars[bars.length - 1];
  const time = (bar: (typeof bars)[number]) => bar.time ?? '시각 없음';
  return <View accessible accessibilityRole="image" testID="fall-chart"
    accessibilityLabel={`오늘 거래 ${approvals.length}건, 마지막 ${last.time ?? '시각 없음'} ${formatMoney(last.amount)}`}>
    {hidden > 0 && <Text style={[styles.more, { color: theme.muted }]}>외 {hidden}건</Text>}
    <View style={[styles.chart, { borderTopColor: theme.line }]}>
      {bars.map((bar, index) => <View key={index} style={styles.column}>
        <View testID="fall-bar" style={{ height: Math.max(2, bar.depth * chartHeight), backgroundColor: theme.fall, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} />
      </View>)}
      <View pointerEvents="none" style={[styles.budget, { top: Math.min(budgetLine, 1) * chartHeight, borderColor: theme.halt }]} />
    </View>
    {bars.length <= labelEveryBar
      ? <View style={styles.labels}>
        {bars.map((bar, index) => <Text key={index} numberOfLines={1} style={[styles.time, styles.column, { color: theme.muted }]}>{time(bar)}</Text>)}
      </View>
      : <View style={[styles.labels, { justifyContent: 'space-between' }]}>
        <Text style={[styles.time, { color: theme.muted }]}>{time(bars[0])}</Text>
        <Text style={[styles.time, { color: theme.muted }]}>{time(last)}</Text>
      </View>}
  </View>;
}

const styles = StyleSheet.create({
  band: { marginHorizontal: -20, paddingHorizontal: 20, minHeight: 36, justifyContent: 'center' },
  bandText: { fontSize: 16, fontFamily: fonts.display, fontWeight: '400' },
  more: { fontSize: 12, fontFamily: fonts.number, textAlign: 'right', marginBottom: 4 },
  chart: { height: chartHeight, flexDirection: 'row', gap: 4, borderTopWidth: 1 },
  column: { flex: 1, maxWidth: 48 },
  budget: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' },
  labels: { flexDirection: 'row', gap: 4, marginTop: 4 },
  time: { fontSize: 11, fontFamily: fonts.number, textAlign: 'center' },
});
