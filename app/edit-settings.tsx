import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IdentityBudgetFields, MoneyField } from '../src/components/IdentityBudgetFields';
import { ScreenFrame, useClose } from '../src/components/ScreenFrame';
import { SourcePicker } from '../src/components/SourcePicker';
import { Alert, Body, Button, Card, MoreLink } from '../src/components/ui';
import { formatMoney } from '../src/ledger/contracts';
import { useActiveRefresh, useLedger } from '../src/state/LedgerProvider';
import { useSettingsDraft } from '../src/state/useSettingsDraft';
import { useTheme } from '../src/theme';

export default function EditSettings() {
  const theme = useTheme();
  const close = useClose('/settings');
  const { store, snapshot, failure, mutating } = useLedger();
  // Set once the ledger confirmed the save, so a late press while the screen closes cannot save again.
  const saved = useRef(false);
  useActiveRefresh();
  useEffect(() => { store.clearFailure(); return () => store.clearFailure(); }, [store]);
  const { draft, metadata, update, pickIdentity, request: requestFor } = useSettingsDraft(snapshot);
  const request = requestFor(false);
  const save = async () => {
    if (saved.current || !request || mutating) return;
    if (await store.saveSettings(request)) { saved.current = true; close(); }
  };
  return <ScreenFrame title="내 기준 바꾸기" onBack={close}>
    {draft && metadata && <>
      <Card title="신분·하루 기준">
        <IdentityBudgetFields metadata={metadata} identity={draft.identity} budget={draft.dailyBudget}
          onIdentity={pickIdentity} onBudget={dailyBudget => update({ dailyBudget })} />
        <Body>바꿔도 오늘 쓴 돈은 그대로예요.</Body>
      </Card>
      <Card title="월 예산">
        <Pressable accessibilityRole="switch" accessibilityLabel="월 예산 직접 입력" aria-checked={draft.customMonthly}
          onPress={() => update({ customMonthly: !draft.customMonthly })} style={styles.toggle}>
          <Text style={{ color: theme.ink, fontSize: 16 }}>{draft.customMonthly ? '☑ ' : '☐ '}직접 입력</Text>
        </Pressable>
        {draft.customMonthly
          ? <MoneyField label="월 예산(원)" value={draft.monthlyBudget} onChange={monthlyBudget => update({ monthlyBudget })} />
          : <Body>하루 기준에 그 달의 일수를 곱해 정해요.</Body>}
        <MoreLink topic="budget" />
      </Card>
      <Card title="결제 수단">
        <SourcePicker metadata={metadata} selected={draft.sources} onChange={sources => update({ sources })} />
      </Card>
      {request === null && <Text style={{ color: theme.exceeded, fontSize: 14 }}>금액은 1~{formatMoney(metadata.maximumMoney)} 사이의 숫자로 적고, 연결할 수 있는 결제 수단을 골라주세요.</Text>}
      {failure?.source === 'settings' && <Alert title="저장하지 못했어요" message={failure.message} />}
      <View style={styles.nav}>
        <Button label="취소" disabled={mutating} onPress={close} />
        <Button label="저장" tone="primary" disabled={!request || mutating} onPress={() => void save()} />
      </View>
    </>}
  </ScreenFrame>;
}
const styles = StyleSheet.create({
  toggle: { minHeight: 44, justifyContent: 'center' }, nav: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'flex-end' },
});
