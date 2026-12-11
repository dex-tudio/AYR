import { StyleSheet, Switch, Text, View } from 'react-native';
import type { AppSnapshot } from '../ledger/contracts';
import { useTheme } from '../theme';

// Support comes from metadata (PaymentSource.isSupported): app alerts need iOS 27. Unsupported sources are listed but cannot be chosen.
export function SourcePicker({ metadata, selected, onChange }: { metadata: AppSnapshot['metadata']; selected: string[]; onChange: (sources: string[]) => void }) {
  const theme = useTheme();
  return <>{metadata.sources.map(source => {
    const checked = source.isSupported && selected.includes(source.raw);
    return <View key={source.raw} style={[styles.row, { borderColor: theme.line, opacity: source.isSupported ? 1 : 0.6 }]}>
      <Text style={{ color: theme.ink, fontSize: 16, flex: 1 }}>{source.title}</Text>
      {!source.isSupported && <Text style={{ color: theme.secondary, fontSize: 14 }}>iOS 27부터</Text>}
      <Switch accessibilityLabel={source.title} value={checked} disabled={!source.isSupported}
        onValueChange={on => onChange(on ? [...selected, source.raw] : selected.filter(raw => raw !== source.raw))} />
    </View>;
  })}</>;
}
const styles = StyleSheet.create({
  row: { minHeight: 52, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
