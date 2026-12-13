import type { Band } from './ledger/contracts.ts';

// Kept free of react-native so tests can import it directly. theme.ts re-exports it.
// Values: DESIGN.md color table. [light, dark].
const colors = {
  bg: ['#FFFFFF', '#0B0B0C'], surface: ['#F4F4F6', '#17171A'], line: ['#E2E2E6', '#2C2C30'],
  text: ['#111114', '#F2F2F2'], muted: ['#5C5C66', '#A3A3AA'],
  fall: ['#1F5BD8', '#4D8BFF'], flat: ['#6B6B73', '#9A9AA0'], halt: ['#D42A24', '#FF5A5A'], badge: ['#8A6100', '#FFC93C'],
  onFall: ['#FFFFFF', '#0B0B0C'], onHalt: ['#FFFFFF', '#0B0B0C'],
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
