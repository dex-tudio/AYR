import { Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert, Body, Button, Card, Row } from '../../src/components/ui';
import { formatMoney } from '../../src/ledger/contracts';
import { useActiveRefresh, useLedger } from '../../src/state/LedgerProvider';
import { fonts, useTheme } from '../../src/theme';

export default function Settings() {
  const theme = useTheme();
  const router = useRouter();
  const { store, snapshot, readError, refreshing, failure, mutating } = useLedger();
  useActiveRefresh();
  const ledger = snapshot?.ledger;
  const message = readError ?? snapshot?.error?.message;
  const identity = ledger && snapshot.metadata.identities.find(item => item.raw === ledger.settings.identity);
  const plain = (money: string) => formatMoney(money).slice(0, -1);
  const link = (label: string, href: '/connection' | '/display' | '/notes') => <Pressable accessibilityRole="link" onPress={() => router.push(href)}
    style={[styles.link, { borderBottomColor: theme.line }]}>
    <Text style={{ color: theme.text, fontSize: 16 }}>{label}</Text>
    <Text style={{ color: theme.muted, fontSize: 16 }}>›</Text>
  </Pressable>;
  return <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.bg }]}>
    <ScrollView contentContainerStyle={styles.page} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void store.reload()} />}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>종목 정보</Text>
      {message ? <Alert message={message} onRetry={() => void store.reload()} /> : !snapshot && <Body>기록을 불러오고 있어요.</Body>}
      {ledger && <>
        <Card title="생활 기준">
          <Row label="신분" value={identity?.title ?? ledger.settings.identity} />
          <Row label="하루 기준" value={plain(ledger.settings.dailyBudget)} />
          <Row label="월 예산" value={ledger.settings.monthlyBudget === null ? '하루 기준 × 그 달 일수' : plain(ledger.settings.monthlyBudget)} />
          <Button label="내 기준 바꾸기" onPress={() => router.push('/edit-settings')} />
        </Card>
        <Card title="연결·표시">
          {link('결제 문자 연결하기', '/connection')}
          {link('잠금화면 설정하기', '/display')}
          {link('자동 반영·중복·기록 보관 알아보기', '/notes')}
        </Card>
        <Card title="처음부터 다시 볼래요">
          <Body small>오늘 지출과 월 기록은 그대로예요.</Body>
          <Button label="처음 설정 다시 하기" onPress={() => router.push('/onboarding?again=1')} />
        </Card>
        <Card title="예시 기록">
          <View style={[styles.link, { borderBottomColor: theme.line }]}>
            <Text style={{ color: theme.text, fontSize: 16, flex: 1 }}>예시 기록으로 보기</Text>
            <Switch accessibilityLabel="예시 기록으로 보기" value={snapshot.demoMode} disabled={mutating}
              onValueChange={on => void store.setDemoMode(on)} />
          </View>
          <Body small>실제 기록은 그대로 두고 화면만 바꿔요.</Body>
          {failure?.source === 'demo' && <Alert message={failure.message} />}
        </Card>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 }, page: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24, gap: 24 },
  title: { fontSize: 32, fontFamily: fonts.display, fontWeight: '400', marginTop: 16 },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1 },
});
