import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PreviewLedger } from '../ledger/preview.ts';
import { shortcutTemplate, supportsTemplate } from '../shortcutTemplate.ts';

const core = readFileSync(new URL('../../Core/Sources/AYRCore/AYRCore.swift', import.meta.url), 'utf8');

test('every card check message passes the shared shortcut filter', async () => {
  const { metadata } = await new PreviewLedger().getSnapshot();
  for (const source of metadata.sources.filter(item => item.filterKeyword)) {
    assert.ok(source.testText.startsWith(shortcutTemplate.messageFilter), source.raw);
  }
  assert.ok(core.includes(`"${shortcutTemplate.messageFilter} \\($0) \\(Self.testMarker)"`));
});

test('the preview lists the same payment sources and texts as Core', async () => {
  const { metadata } = await new PreviewLedger().getSnapshot();
  const cases = core.slice(core.indexOf('enum PaymentSource'), core.indexOf('static let testMarker'));
  assert.deepEqual(metadata.sources.map(item => item.raw), [...cases.matchAll(/^    case (\w+)/gm)].map(match => match[1]));
  for (const source of metadata.sources) {
    for (const text of [source.title, source.instructions]) assert.ok(core.includes(`case .${source.raw}: "${text}"`), source.raw);
  }
});

test('only iOS 27 and later get the shared shortcut', () => {
  assert.equal(supportsTemplate('27.2.1'), true);
  assert.equal(supportsTemplate('26.6'), false);
  assert.equal(supportsTemplate('17.0'), false);
});
