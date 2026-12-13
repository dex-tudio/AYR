import { useRouter } from 'expo-router';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReceptionStatus } from '../../src/components/ReceptionStatus';
import { TodaySummary } from '../../src/components/TodaySummary';
import { Alert } from '../../src/components/ui';
import { useActiveRefresh, useLedger } from '../../src/state/LedgerProvider';
import { fonts, useTheme } from '../../src/theme';

export default function Today() {
  const theme = useTheme();
  const router = useRouter();
  const { store, snapshot, readError, refreshing } = useLedger();
  useActiveRefresh();
  const message = readError ?? snapshot?.error?.message;
  const ready = snapshot?.ledger?.onboardingCompleted === true;
  const title = <Text testID={Platform.OS === 'ios' && snapshot && !message ? 'ayr-native-connected' : undefined}
    accessibilityRole="header" maxFontSizeMultiplier={1.3}
    style={[ready ? styles.brand : styles.title, { color: theme.text }]}>{ready ? '내 지갑' : '오늘'}</Text>;
  const count = snapshot?.ledger?.current.approvals.length ?? 0;
  return <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.bg }]}>
    <ScrollView contentContainerStyle={styles.page} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void store.reload()} />}>
      {!(snapshot && ready) && title}
      {!snapshot && !readError && <View accessibilityRole="progressbar"><ActivityIndicator color={theme.text} /><Text style={{ color: theme.muted }}>기록을 불러오고 있어요.</Text></View>}
      {message && <Alert message={message} onRetry={() => void store.reload()} />}
      {snapshot && ready && <TodaySummary snapshot={snapshot} title={title} />}
      {snapshot && ready && <Pressable accessibilityRole="link" accessibilityLabel={`오늘 거래 ${count}건`} onPress={() => router.push('/spending')}
        style={[styles.link, { borderBottomColor: theme.line }]}>
        <Text style={{ color: theme.muted, fontSize: 15 }}>오늘 거래</Text>
        <Text style={{ color: theme.text, fontSize: 17, fontFamily: fonts.number }}>{count}건 ›</Text>
      </Pressable>}
      {snapshot?.ledger && ready && <ReceptionStatus ledger={snapshot.ledger} />}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 }, page: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
  title: { fontSize: 32, fontFamily: fonts.display, fontWeight: '400', marginTop: 16 },
  brand: { fontSize: 22, fontFamily: fonts.display, fontWeight: '400' },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1 },
});
