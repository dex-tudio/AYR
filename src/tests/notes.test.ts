import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { orderedNotes } from '../notes.ts';

const original = ['sms', 'missed', 'duplicate', 'manual', 'budget', 'display', 'storage'];
const topics = (list: { topic: string }[]) => list.map(note => note.topic);

test('orderedNotes puts the asked topic first and keeps the rest in order', () => {
  const list = orderedNotes('manual');
  assert.equal(list.length, original.length);
  assert.deepEqual(topics(list), ['manual', 'sms', 'missed', 'duplicate', 'budget', 'display', 'storage']);
});

test('orderedNotes keeps the original order without or with an unknown topic', () => {
  assert.deepEqual(topics(orderedNotes()), original);
  assert.deepEqual(topics(orderedNotes('nope')), original);
});

test('every topic appears exactly once', () => {
  for (const topic of [undefined, 'storage', 'nope']) assert.deepEqual([...topics(orderedNotes(topic))].sort(), [...original].sort());
});

// DESIGN.md: one line of guide text per screen; anything longer lives in 알아두기. A guide line is a <Body> that is
// always shown (not behind a condition), is not a numbered step and is not data such as a source's own instructions.
test('each screen part shows at most one guide line', () => {
  const files = [...readdirSync('app', { recursive: true }) as string[]].filter(name => name.endsWith('.tsx')).map(name => join('app', name));
  for (const file of [...files, 'src/components/Guides.tsx']) {
    const parts = readFileSync(file, 'utf8').split(/^(?=(?:export )?(?:default )?function )/m);
    for (const part of parts) {
      const guides = part.split('\n').filter(line => /<Body[ >]/.test(line) && !/&&|\? <Body|: <Body/.test(line))
        .filter(line => !/<Body[^>]*>\s*(\d\.|\{`\d|\{source\.|\{label\})/.test(line));
      assert.ok(guides.length <= 1, `${file}: ${part.slice(0, 40)}\n${guides.join('\n')}`);
    }
  }
});
