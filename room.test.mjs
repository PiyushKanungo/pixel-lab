import test from 'node:test'; import assert from 'node:assert/strict';
import { room, phaseOf, moonAge } from './room.mjs';
const date = new Date('2027-01-01T18:00:00Z');
const day = (i, level) => ({ date: `2026-12-${10 + i}`, count: level, level });
const full = { login: 'someone', total: 250, today: 3, streak: 5, weeks: [[0, 1, 2, 3, 4, 0, 1].map((l, i) => day(i, l))],
  languages: [{ name: 'TypeScript', share: 0.7 }, { name: 'Brainfuck', share: 0.3 }],
  commits: Array.from({ length: 4 }, (_, i) => ({ repo: 'a-very-long-repository-name', text: '<script>alert("x")</script> & “quotes” 日本語', date: `2026-12-3${i % 2}T10:00:00Z` })) };
const empty = { login: 'new', total: 0, today: 0, streak: 0, weeks: [], languages: [], commits: [] };

for (const [name, d] of Object.entries({ full, empty })) for (const phase of ['night', 'dawn', 'day', 'dusk']) test(`draws the ${phase} room with ${name} data`, () => {
  const svg = room(d, { date, phase });
  assert.match(svg, /^<svg [\s\S]*<\/svg>$/); assert.doesNotMatch(svg, /NaN|undefined|null|<script/);
  assert.ok(svg.length < 400_000, `${svg.length} bytes`);
});
test('the same data and time always draw the same room', () => assert.equal(room(full, { date }), room(full, { date })));
test('the sky follows India time', () => {
  const at = h => phaseOf(new Date(`2027-01-01T${h}:00Z`));
  assert.deepEqual([at('18:30'), at('01:00'), at('06:30'), at('12:30')], ['night', 'dawn', 'day', 'dusk']);
});
test('the moon matches a known new moon and full moon', () => {
  const nm = moonAge(new Date('2000-01-06T18:14:00Z')), fm = moonAge(new Date('2000-01-21T04:40:00Z'));
  assert.ok(Math.min(nm, 1 - nm) < 0.03, `new ${nm}`); assert.ok(Math.abs(fm - 0.5) < 0.03, `full ${fm}`);
});
