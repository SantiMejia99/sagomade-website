import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tailOf, tie } from './tie.ts';

test('the tail has at least two words and the asked number of letters', () => {
  const text = 'carrying forward the same clarity that define their architectural work.';
  assert.equal(text.slice(tailOf(text)), 'their architectural work.');
  assert.equal('a legible system at a glance'.slice(tailOf('a legible system at a glance', 10)), 'at a glance');
});

test('a short text is tied whole, and nothing is lost', () => {
  assert.equal(tailOf('Hello'), 0);
  assert.equal(tailOf('two words'), 0);
  assert.equal(
    tie('Adobe Illustrator, FontForge, Procreate, Photoshop'),
    'Adobe Illustrator, FontForge, Procreate,\u00a0Photoshop'
  );
  assert.equal(
    tie('it works seamlessly across all media.').replace(/\u00a0/g, ' '),
    'it works seamlessly across all media.'
  );
});
