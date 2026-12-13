import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenFrame, useClose } from '../src/components/ScreenFrame';
import { Alert, Body, Button, Card, MoreLink, Row } from '../src/components/ui';
import { clock, tickerTotal } from '../src/fun';
import { formatMoney } from '../src/ledger/contracts';
import { useActiveRefresh, useLedger } from '../src/state/LedgerProvider';
import { fonts, useBandColor, useTheme } from '../src/theme';

type Removal = { index: number; amount: string; expectedCurrent: string };

export default function Spending() {
  const theme = useTheme();
  const tone = useBandColor();
  const router = useRouter();
  const close = useClose('/');
  const { store, snapshot, failure, mutating } = useLedger();
  // Captured when the delete button is pressed, so the request names what the user actually saw.
  const [removal, setRemoval] = useState<Removal | null>(null);
  useActiveRefresh();
  useEffect(() => { store.clearFailure(); }, [store]);
  const ledger = snapshot?.ledger;
  // The list changed under an open question (a reception, a new day): drop it so it cannot reappear on another row with the same index.
  const currentToken = ledger?.current.expectedCurrent;
  useEffect(() => { if (removal && removal.expectedCurrent !== currentToken) setRemoval(null); }, [removal, currentToken]);
  const confirmRemoval = async () => {
    if (!removal) return;
    await store.removeSpending(removal.index, removal.expectedCurrent);
    // Same as SwiftUI TodaySpendingView: the dialog closes whether or not it saved. A failure is shown below the list
    // and the user selects again from the latest list (docs/mvp-spec.md 날짜·목록 변경, 실패).
    setRemoval(null);
  };
  const plain = (money: string) => formatMoney(money).slice(0, -1);
  return <ScreenFrame title="체결 내역" onBack={close}>
    {ledger && !ledger.onboardingCompleted && <Card title="시작 설정을 먼저 마쳐주세요">{null}</Card>}
    {ledger?.onboardingCompleted && <>
      <View>
        <Text accessibilityRole="header" style={[styles.count, { color: theme.text }]}>
          {ledger.current.approvals.length === 0 ? '오늘 체결이 없어요.' : `체결 ${ledger.current.approvals.length}건`}
        </Text>
        {ledger.current.approvals.map((amount, index) => <View key={index} testID={`spending-row-${index}`} style={{ borderBottomWidth: 1, borderBottomColor: theme.line }}>
          <View style={styles.row}>
            <Text style={[styles.time, { color: theme.muted }]}>{clock(ledger.current.approvalTimes[index] ?? null) ?? '시각 없음'}</Text>
            <Text style={[styles.amount, { color: theme.fall }]}>{tickerTotal(amount)}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`${index + 1}번째 지출 ${formatMoney(amount)} 없던 일로`}
              disabled={mutating} onPress={() => setRemoval({ index, amount: formatMoney(amount), expectedCurrent: ledger.current.expectedCurrent })}
              style={[styles.press, { opacity: mutating ? 0.5 : 1 }]}>
              <Text style={{ color: theme.halt, fontSize: 15 }}>없던 일로</Text>
            </Pressable>
          </View>
          {removal?.index === index && <View accessibilityRole="alert" style={styles.confirm}>
            <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>진짜 없던 일로?</Text>
            <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 20 }}>오늘 쓴 돈과 이번 달 합계에서 빠져요.</Text>
            <View style={styles.actions}>
              <Button label={`${removal.amount} 지우기`} tone="danger" disabled={mutating} onPress={() => void confirmRemoval()} />
              <Button label="아니" disabled={mutating} onPress={() => setRemoval(null)} />
            </View>
          </View>}
        </View>)}
        {BigInt(ledger.current.carriedTotal) > 0n && <Row label="이전 합계 · 바꿀 수 없음" testID="spending-carried" value={plain(ledger.current.carriedTotal)} />}
        <View style={styles.row}>
          <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>합계</Text>
          <Text testID="spending-total" style={[styles.amount, { color: tone(ledger.band), fontSize: 22 }]}>{tickerTotal(ledger.current.total)}</Text>
        </View>
      </View>
      {failure?.source === 'remove' && <Alert title="반영하지 못했어요" message={failure.message} />}
      <Button tone="primary" label="자백하기" onPress={() => router.push('/add-spending')} />
      <Body small>문자가 다시 오면 지운 지출도 다시 더해질 수 있어요.</Body>
      <MoreLink topic="manual" />
    </>}
  </ScreenFrame>;
}
const styles = StyleSheet.create({
  count: { fontSize: 20, fontFamily: fonts.display, fontWeight: '400', paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  time: { fontSize: 14, fontFamily: fonts.number, width: 64 },
  amount: { flex: 1, textAlign: 'right', fontSize: 18, fontFamily: fonts.number },
  press: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  confirm: { gap: 4, paddingBottom: 12 },
  actions: { flexDirection: 'row', gap: 20 },
});
