import type { Band } from './ledger/contracts.ts';

// Kept free of react-native so tests can import it directly. theme.ts re-exports it.
// Values: DESIGN.md color table. [light, dark].
const colors = {
  bg: ['#FFFFFF', '#0B0B0C'], surface: ['#F4F4F6', '#17171A'], line: ['#E2E2E6', '#2C2C30'],
  text: ['#111114', '#F2F2F2'], muted: ['#5C5C66', '#A3A3AA'],
  fall: ['#1F5BD8', '#4D8BFF'], flat: ['#6B6B73', '#9A9AA0'], halt: ['#D42A24', '#FF5A5A'], badge: ['#8A6100', '#FFC93C'],
  onFall: ['#FFFFFF', '#0B0B0C'], onHalt: ['#FFFFFF', '#0B0B0C'],
  // Old look, removed with its last screen (today, monthly, widgets).
  moodCalm: ['#BDF2C9', '#123A22'], moodCaution: ['#FFD43B', '#4A3A00'], moodExceeded: ['#FF6A4D', '#4A150D'], moodInk: ['#111111', '#F5F5F0'],
  shadow: ['#111111', '#000000'], wallet: ['#6C3BFF', '#6C3BFF'], critterLine: ['#111111', '#111111'], bill: ['#5AD678', '#5AD678'],
  tear: ['#4FB6FF', '#4FB6FF'], gold: ['#FFC400', '#FFC400'], blush: ['#FF8FB1', '#FF8FB1'],
  critterEye: ['#FFFFFF', '#FFFFFF'], moth: ['#C9C6D3', '#C9C6D3'], mothWing: ['#8E8A9C', '#8E8A9C'],
} as const;

export type Palette = { [K in keyof typeof colors]: string };
export function palette(dark: boolean): Palette {
  const i = dark ? 1 : 0;
  return Object.fromEntries(Object.entries(colors).map(([key, pair]) => [key, pair[i]])) as Palette;
}
/** Money color for a band: calm is flat (보합), spending bands fall. Over budget adds a halt band on top, not a color. */
export function bandColor(band: Band, dark: boolean) {
  const p = palette(dark);
  return band === 'calm' ? p.flat : p.fall;
}
export function moodBackground(band: Band, dark: boolean) {
  const p = palette(dark);
  return band === 'calm' ? p.moodCalm : band === 'caution' ? p.moodCaution : p.moodExceeded;
}
