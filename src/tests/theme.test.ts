import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { bandColor, palette } from '../themePalette.ts';

// DESIGN.md color table, plus the ink used on the blue and red fills.
const designKeys = ['bg', 'surface', 'line', 'text', 'muted', 'fall', 'flat', 'halt', 'badge', 'onFall', 'onHalt'];

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('palette has the DESIGN.md tokens in light and dark', () => {
  for (const dark of [false, true]) {
    const p = palette(dark) as Record<string, string>;
    for (const key of designKeys) assert.match(p[key] ?? '', /^#[0-9A-F]{6}$/, `${dark ? 'dark' : 'light'} ${key}`);
    assert.deepEqual(Object.keys(p).sort(), [...designKeys].sort(), 'no token outside DESIGN.md');
  }
  assert.equal(palette(true).bg, '#0B0B0C');
  assert.equal(palette(false).fall, '#1F5BD8');
});

test('every text color meets WCAG AA (4.5) on bg and surface in both modes', () => {
  for (const dark of [false, true]) {
    const p = palette(dark);
    for (const name of ['text', 'muted', 'fall', 'flat', 'halt', 'badge'] as const) {
      for (const ground of ['bg', 'surface'] as const) {
        const ratio = contrast(p[name], p[ground]);
        assert.ok(ratio >= 4.5, `${dark ? 'dark' : 'light'} ${name}/${ground} ${ratio.toFixed(2)}`);
      }
    }
    assert.ok(contrast(p.onFall, p.fall) >= 4.5, `${dark ? 'dark' : 'light'} onFall/fall`);
    assert.ok(contrast(p.onHalt, p.halt) >= 4.5, `${dark ? 'dark' : 'light'} onHalt/halt`);
  }
});

test('bandColor: calm is flat, spending bands are fall', () => {
  assert.equal(bandColor('calm', true), '#9A9AA0');
  assert.equal(bandColor('caution', false), '#1F5BD8');
  assert.equal(bandColor('exceeded', true), '#4D8BFF');
});

test('iOS bundles the title and number fonts in both targets', () => {
  for (const plist of ['iOS/metadata/App-Info.plist', 'iOS/metadata/Widgets-Info.plist']) {
    const text = readFileSync(plist, 'utf8');
    assert.match(text, /<string>DoHyeon-Regular\.ttf<\/string>/, plist);
    assert.match(text, /<string>ShareTechMono-Regular\.ttf<\/string>/, plist);
    assert.doesNotMatch(text, /BlackHanSans/, plist);
  }
  assert.equal(statSync('iOS/Shared/Fonts/DoHyeon-Regular.ttf').size, 879764);
  assert.equal(statSync('iOS/Shared/Fonts/ShareTechMono-Regular.ttf').size, 43272);
  assert.ok(statSync('iOS/Shared/Fonts/OFL-DoHyeon.txt').size > 0);
  assert.ok(statSync('iOS/Shared/Fonts/OFL-ShareTechMono.txt').size > 0);
});
