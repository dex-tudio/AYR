import { Platform, useColorScheme } from 'react-native';
import { bandColor, palette } from './themePalette.ts';

export { bandColor, moodBackground, palette } from './themePalette.ts';
// DESIGN.md fonts: Do Hyeon for titles, Share Tech Mono for numbers. iOS bundles both; web loads them in app/_layout.tsx.
export const fonts = {
  display: Platform.select({ ios: 'DoHyeon-Regular', default: '"Do Hyeon", "Apple SD Gothic Neo", sans-serif' })!,
  number: Platform.select({ ios: 'ShareTechMono-Regular', default: '"Share Tech Mono", ui-monospace, monospace' })!,
};
export function useTheme() {
  return palette(useColorScheme() === 'dark');
}
export function useBandColor() {
  const dark = useColorScheme() === 'dark';
  return (band: Parameters<typeof bandColor>[0]) => bandColor(band, dark);
}
