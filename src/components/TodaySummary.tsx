import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../ledger/contracts';
import type { AppSnapshot } from '../ledger/contracts';
import { amountLabel, convertAmount, haltLine, nextUnit, rankTitle, spendPercent, tickerTotal, type AmountUnit } from '../fun';
import { FitAmount } from './FitAmount';
import { FallChart, NewsBand } from './Ticker';
import { Row } from './ui';
import { fonts, useBandColor, useTheme } from '../theme';

// The quote board for today: news band, my wallet's price, the falling bars, then what is left before delisting.
export function TodaySummary({ snapshot, title }: { snapshot: AppSnapshot; title: ReactNode }) {
  const theme = useTheme();
  const tone = useBandColor();
  const [unit, setUnit] = useState<AmountUnit>('won');
  const ledger = snapshot.ledger;
  if (!ledger) return null;
  const { band, current } = ledger;
  const identity = snapshot.metadata.identities.find(item => item.raw === ledger.settings.identity);
  const badge = rankTitle(identity?.titles, band);
  const color = tone(band);
  const total = BigInt(current.total), budget = BigInt(current.budget);
  const shown = unit === 'won' ? { text: tickerTotal(current.total), caption: '' } : convertAmount(current.total, unit);
  return <View style={styles.page}>
    <NewsBand identity={identity?.title} approvals={current.approvals} times={current.approvalTimes} />
    <View style={styles.head}>
      <View style={styles.row}>
        {title}
        {badge && <View style={[styles.badge, { borderColor: theme.badge }]}>
          <Text testID="rank-title" numberOfLines={1} style={[styles.badgeText, { color: theme.badge }]}>{badge}</Text>
        </View>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={amountLabel(current.total, unit)} accessibilityHint="누르면 단위가 바뀌어요"
        onPress={() => setUnit(nextUnit(unit))} style={styles.amount}>
        <FitAmount text={shown.text} testID="today-total" label={amountLabel(current.total, unit)} max={56} color={color}
          fontFamily={unit === 'won' ? fonts.number : fonts.display} />
      </Pressable>
      <Text testID="today-change" style={[styles.change, { color }]}>
        {unit === 'won' ? `▼ ${spendPercent(current.total, current.budget)}% · 기준 ${formatMoney(current.budget).slice(0, -1)}` : shown.caption}
      </Text>
      <Text maxFontSizeMultiplier={1.3} style={[styles.phrase, { color: theme.text }]}>{ledger.phrase}</Text>
    </View>
    <FallChart carried={current.carriedTotal} approvals={current.approvals} times={current.approvalTimes} budget={current.budget} />
    {total < budget
      ? <Row label="상장폐지까지" testID="today-left" value={formatMoney((budget - total).toString()).slice(0, -1)} />
      : <View accessibilityRole="alert" style={[styles.halt, { backgroundColor: theme.halt }]}>
        <Text testID="today-halt" style={[styles.haltText, { color: theme.onHalt }]}>{haltLine(current.total, current.budget)}</Text>
      </View>}
    {snapshot.error && <Text style={{ color: theme.halt, fontSize: 14 }}>마지막으로 불러온 기록이에요.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  page: { gap: 16 },
  head: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
  badge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, flexShrink: 1 },
  badgeText: { fontSize: 15, fontFamily: fonts.display, fontWeight: '400' },
  amount: { minHeight: 44, justifyContent: 'center' },
  change: { fontSize: 16, fontFamily: fonts.number },
  phrase: { fontSize: 28, lineHeight: 36, fontFamily: fonts.display, fontWeight: '400', marginTop: 8 },
  halt: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  haltText: { fontSize: 18, fontFamily: fonts.display, fontWeight: '400' },
});
