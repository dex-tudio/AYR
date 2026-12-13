import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FitAmount } from '../../src/components/FitAmount';
import { MonthlyCalendar } from '../../src/components/MonthlyCalendar';
import { Alert, Body, Button, MoreLink, Row } from '../../src/components/ui';
import { convertAmount, monthBadge, tickerTotal } from '../../src/fun';
import { formatMoney, monthOffsets } from '../../src/ledger/contracts';
import type { MonthViewState } from '../../src/ledger/contracts';
import { useActiveMonthRefresh, useActiveRefresh, useLedger, useMonth } from '../../src/state/LedgerProvider';
import { fonts, useBandColor, useTheme } from '../../src/theme';

function comparisonText(comparison: MonthViewState['comparison']) {
  if (!comparison) return '비교할 지난달 기록이 아직 없어요.';
  const amount = formatMoney(comparison.difference);
  if (comparison.direction === 'same') return '지난달 같은 기간과 같아요.';
  const gukbap = convertAmount(comparison.difference, 'gukbap').text.slice('국밥 '.length);
  return `지난달 같은 기간보다 ${amount} ${comparison.direction === 'more' ? '더' : '덜'} 썼어요. (국밥 ${gukbap})`;
}

export default function Monthly() {
  const theme = useTheme();
  const tone = useBandColor();
  const router = useRouter();
  const ledger = useLedger();
  const { store, offset, month, loading, error } = useMonth();
  useActiveRefresh();
  useActiveMonthRefresh();
  const message = error ?? ledger.readError ?? ledger.snapshot?.error?.message;
  const identity = ledger.snapshot?.metadata.identities.find(item => item.raw === ledger.snapshot?.ledger?.settings.identity);
  const badge = month ? monthBadge(month.phraseCounts, identity?.titles) : null;
  const nav = (label: string, mark: string, target: number, enabled: boolean) =>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !enabled }} disabled={!enabled}
      onPress={() => store.select(target)} style={[styles.nav, { opacity: enabled ? 1 : 0.35 }]}>
      <Text style={{ color: theme.text, fontSize: 24 }}>{mark}</Text>
    </Pressable>;
  const refresh = () => { void ledger.store.reload(); void store.reload(); };
  const plain = (money: string) => formatMoney(money).slice(0, -1);
  return <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.bg }]}>
    <ScrollView contentContainerStyle={styles.page} refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}>
      <View style={styles.monthRow}>
        {nav('이전 달', '‹', offset - 1, month?.canGoPrevious ?? offset > monthOffsets.oldest)}
        <Text testID="month-title" accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{month?.title ?? '…'}</Text>
        {nav('다음 달', '›', offset + 1, month?.canGoNext ?? offset < monthOffsets.newest)}
      </View>
      {message && <Alert message={message} onRetry={refresh} />}
      {!month && !message && <View accessibilityRole="progressbar"><Body>기록을 불러오고 있어요.</Body></View>}
      {month && <>
        {message && <Body>마지막으로 불러온 기록이에요.</Body>}
        <View style={styles.head}>
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" style={[styles.name, { color: theme.text }]}>월 합계</Text>
            {badge && <View style={[styles.badge, { borderColor: theme.badge }]}>
              <Text testID="month-badge" numberOfLines={1} style={[styles.badgeText, { color: theme.badge }]}>{badge}</Text>
            </View>}
          </View>
          <FitAmount text={tickerTotal(month.total)} max={44} testID="month-total" label={`월 합계 ${formatMoney(month.total)}`}
            color={month.total === '0' ? theme.flat : theme.fall} fontFamily={fonts.number} />
          <Text testID="month-comparison" style={{ color: theme.muted, fontSize: 14, lineHeight: 20 }}>{comparisonText(month.comparison)}</Text>
        </View>
        <View>
          <Row label="월 예산" testID="month-budget" value={plain(month.budget)} />
          <Row label={month.overBudget ? '예산 초과' : '남은 예산'} testID="month-remaining" value={plain(month.remaining)}
            color={month.overBudget ? theme.halt : theme.text} />
          <Button label="이번 달 예산 바꾸기" onPress={() => router.push('/edit-settings')} />
        </View>
        <MonthlyCalendar month={month} />
        <View>
          {month.phraseCounts.map(item => <View key={item.band} testID={`phrase-${item.band}`}>
            <Row label={item.phrase} value={`${item.days}일`} color={tone(item.band)} />
          </View>)}
        </View>
        <Body small>결제가 없는 날은 0으로 보여요.</Body>
        <MoreLink topic="storage" />
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 }, page: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24, gap: 20 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  title: { fontSize: 24, fontFamily: fonts.display, fontWeight: '400' },
  nav: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  head: { gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
  name: { fontSize: 22, fontFamily: fonts.display, fontWeight: '400' },
  badge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, flexShrink: 1 },
  badgeText: { fontSize: 15, fontFamily: fonts.display, fontWeight: '400' },
});
