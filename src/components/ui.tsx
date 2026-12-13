import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { NoteTopic } from '../notes';
import { fonts, useTheme } from '../theme';

// A section of the board: a title line and rows separated by hairlines. No outline, no shadow (DESIGN.md).
export function Card({ children, title }: { children: ReactNode; title?: string }) {
  const theme = useTheme();
  return <View style={[styles.card, { borderTopColor: theme.line }]}>
    {title && <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>{title}</Text>}
    {children}
  </View>;
}
// One board row: name on the left in muted text, value on the right in the number font.
export function Row({ label, value, testID, color }: { label: string; value: ReactNode; testID?: string; color?: string }) {
  const theme = useTheme();
  return <View style={[styles.row, { borderBottomColor: theme.line }]}>
    <Text style={{ color: theme.muted, fontSize: 15, flexShrink: 1 }}>{label}</Text>
    {typeof value === 'string'
      ? <Text testID={testID} style={{ color: color ?? theme.text, fontSize: 17, fontFamily: fonts.number }}>{value}</Text>
      : value}
  </View>;
}
export function Body({ children, small, testID }: { children: ReactNode; small?: boolean; testID?: string }) {
  const theme = useTheme();
  return <Text testID={testID} style={{ color: theme.muted, fontSize: small ? 12 : 14, lineHeight: small ? 20 : 22 }}>{children}</Text>;
}
// Opens the notes screen with this topic's group on top.
export function MoreLink({ topic, color }: { topic: NoteTopic; color?: string }) {
  const theme = useTheme();
  const router = useRouter();
  return <Pressable accessibilityRole="link" accessibilityLabel="자세히" onPress={() => router.push({ pathname: '/notes', params: { topic } })}
    style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
    <Text style={{ color: color ?? theme.text, fontSize: 14, textDecorationLine: 'underline' }}>자세히 ›</Text>
  </Pressable>;
}
// A failure the user must see; role alert so a screen reader announces it.
export function Alert({ title, message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  const theme = useTheme();
  return <View accessibilityRole="alert" style={[styles.card, { borderTopColor: theme.halt }]}>
    {title && <Text accessibilityRole="header" style={[styles.heading, { color: theme.halt }]}>{title}</Text>}
    <Text style={{ color: theme.halt, fontSize: 16 }}>{message}</Text>
    {onRetry && <Button label="다시 불러오기" onPress={onRetry} />}
  </View>;
}
export function Button({ label, onPress, disabled, tone = 'plain', accessibilityLabel }: {
  label: string; onPress: () => void; disabled?: boolean; tone?: 'primary' | 'plain' | 'danger'; accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const primary = tone === 'primary';
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled: !!disabled }}
    disabled={disabled} onPress={onPress}
    style={[styles.button, primary && { backgroundColor: theme.fall, borderRadius: 12, alignItems: 'center', paddingHorizontal: 20 }, { opacity: disabled ? 0.5 : 1 }]}>
    <Text style={{ color: primary ? theme.onFall : tone === 'danger' ? theme.halt : theme.fall, fontSize: primary ? 18 : 16, ...(primary ? { fontFamily: fonts.display, fontWeight: '400' as const } : { fontWeight: tone === 'danger' ? '700' as const : '400' as const }) }}>{label}</Text>
  </Pressable>;
}
const styles = StyleSheet.create({
  card: { borderTopWidth: 1, paddingTop: 12, gap: 8 }, heading: { fontSize: 20, fontFamily: fonts.display, fontWeight: '400' },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1 },
  button: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-start' },
});
