import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AppSnapshot } from '../ledger/contracts';
import { formatMoney, positiveMoney } from '../ledger/contracts';
import { fonts, useTheme } from '../theme';

type Props = {
  metadata: AppSnapshot['metadata']; identity: string; budget: string;
  /** Picking an identity also hands over its default budget, from metadata. */
  onIdentity: (raw: string, defaultBudget: string) => void; onBudget: (text: string) => void;
};

export function MoneyField({ label, value, onChange, editable = true }: { label: string; value: string; onChange: (text: string) => void; editable?: boolean }) {
  const theme = useTheme();
  return <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={theme.muted} value={value} onChangeText={onChange}
    keyboardType="number-pad" inputMode="numeric" editable={editable} style={[styles.input, { color: theme.text, borderColor: theme.line }]} />;
}

export function IdentityBudgetFields({ metadata, identity, budget, onIdentity, onBudget }: Props) {
  const theme = useTheme();
  const valid = positiveMoney(budget, metadata.maximumMoney) !== null;
  return <View style={{ gap: 12 }}>
    <View accessibilityRole="radiogroup" accessibilityLabel="신분" style={styles.group}>
      {metadata.identities.map(item => {
        const selected = item.raw === identity;
        return <Pressable key={item.raw} accessibilityRole="radio" accessibilityLabel={item.title} aria-checked={selected}
          onPress={() => onIdentity(item.raw, item.defaultBudget)}
          style={[styles.choice, { borderColor: selected ? theme.fall : theme.line, borderWidth: selected ? 2 : 1 }]}>
          <View style={styles.info}>
            <Text maxFontSizeMultiplier={1.3} style={{ color: theme.text, fontSize: 22, fontFamily: fonts.display, fontWeight: '400' }}>{item.title}</Text>
            <Text style={{ color: theme.muted, fontSize: 14, fontFamily: fonts.number }}>하루 기준 {formatMoney(item.defaultBudget).slice(0, -1)}</Text>
          </View>
          {selected && <Text maxFontSizeMultiplier={1.3} style={[styles.stamp, { color: theme.fall }]}>확인됨</Text>}
        </Pressable>;
      })}
    </View>
    <MoneyField label="하루 기준 금액(원)" value={budget} onChange={onBudget} />
    {!valid && <Text style={{ color: theme.halt, fontSize: 14 }}>하루 기준은 1~{formatMoney(metadata.maximumMoney)} 사이의 숫자로 적어주세요.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  group: { gap: 8 },
  choice: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  info: { flex: 1, minWidth: 0, gap: 2 },
  stamp: { flexShrink: 0, fontSize: 15, fontFamily: fonts.display, fontWeight: '400' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 18 },
});
