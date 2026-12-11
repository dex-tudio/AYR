import assert from 'node:assert/strict';
import { test } from 'node:test';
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
