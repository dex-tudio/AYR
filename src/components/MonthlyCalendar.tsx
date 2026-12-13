import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../ledger/contracts';
import type { MonthDayState, MonthViewState } from '../ledger/contracts';
import { useBandColor, useTheme } from '../theme';
import { CritterFace } from './CritterFace';

const statusText = { noRecord: '기록 없음', future: '아직 오지 않은 날' } as const;

// Weekday header and day cells exactly as Swift reported them (leading blanks, weekday symbols, status, phrase and band).
// An amount is shrunk to its cell, never cut; the exact amount with its unit is also in the accessibility label.
export function MonthlyCalendar({ month }: { month: MonthViewState }) {
  const theme = useTheme();
  const tone = useBandColor();
  const [width, setWidth] = useState(0);
  const cell = width / 7;
  // iOS shrinks the text itself (adjustsFontSizeToFit, like SwiftUI's minimumScaleFactor). The web has no such thing, so it sizes each amount
  // to its cell: a digit is at most 0.6em wide and a comma 0.3em, so no digit is cut and only extreme amounts get tiny.
  const amountSize = (text: string) => {
    if (Platform.OS !== 'web' || !cell) return 12;
    const commas = text.split(',').length - 1;
    return Math.min(12, Math.max(4, Math.floor((cell - 4) / ((text.length - commas) * 0.6 + commas * 0.3))));
  };
  const label = (day: MonthDayState) => {
    const detail = day.status === 'recorded' ? `${formatMoney(day.total!)}, ${day.phrase}` : statusText[day.status];
    return `${month.title} ${day.day}일, ${detail}`;
  };
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={styles.grid}>
    {month.weekdays.map((symbol, index) => <Text key={`w${index}`} style={[styles.cell, styles.weekday, { color: theme.muted }]}>{symbol}</Text>)}
    {Array.from({ length: month.leadingBlanks }, (_, index) => <View key={`b${index}`} style={styles.cell} />)}
    {month.days.map(day => {
      const amount = day.total === null ? '' : formatMoney(day.total).slice(0, -1);
      const tint = day.band ? `${tone(day.band)}26` : 'transparent';
      return <View key={day.key} testID={`day-${day.key}`} accessible accessibilityLabel={label(day)}
        style={[styles.cell, styles.day, { backgroundColor: tint, borderColor: day.status === 'recorded' ? 'transparent' : theme.line },
          day.status === 'future' && { borderColor: `${theme.fall}66`, borderWidth: 2, borderStyle: 'dashed' }]}>
        <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>{day.day}</Text>
        {day.band && <CritterFace band={day.band} size={20} />}
        {day.total !== null
          ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.3} style={{ color: theme.text, fontSize: amountSize(amount) }}>{amount}</Text>
          : <Text style={{ color: theme.muted, fontSize: 12 }}>—</Text>}
      </View>;
    })}
  </View>;
}
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // 1/7 of the row; a fixed height keeps every week the same size.
  cell: { width: '14.2857%', alignItems: 'center', justifyContent: 'center' },
  weekday: { fontSize: 12, textAlign: 'center', paddingBottom: 6 },
  day: { height: 58, borderWidth: 1, borderRadius: 8, gap: 1 },
});
