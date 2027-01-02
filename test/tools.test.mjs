import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData, validateData, sortPrograms, renderTable, expiringWithin } from '../tools/lib.mjs';

const data = loadData();
const TODAY = '2026-12-17';

test('dataset validates with no errors', () => {
  const { errors } = validateData(data, TODAY);
  assert.deepEqual(errors, []);
  assert.ok(data.programs.length >= 10, 'at least 10 programs');
});

test('every program has at least one source and a verification date', () => {
  for (const p of data.programs) {
    assert.ok(p.sources.length >= 1, p.id);
    assert.match(p.lastVerified, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('validator catches duplicate ids, bad status, bad dates, bad urls', () => {
  const bad = structuredClone(data);
  bad.programs.push(structuredClone(bad.programs[0]));
  bad.programs[1].status = 'running';
  bad.programs[2].deadline = '2027-13-40';
  bad.programs[3].sources = ['not a url'];
  const { errors } = validateData(bad, TODAY);
  assert.ok(errors.some((e) => e.includes('duplicate id')));
  assert.ok(errors.some((e) => e.includes('status must be')));
  assert.ok(errors.some((e) => e.includes('deadline must be')));
  assert.ok(errors.some((e) => e.includes('not a valid URL')));
});

test('validator warns on active-but-past-deadline', () => {
  const d = structuredClone(data);
  d.programs[0].status = 'active';
  d.programs[0].deadline = '2020-01-01';
  const { warnings } = validateData(d, TODAY);
  assert.ok(warnings.some((w) => w.includes('re-verify or mark ended')));
});

test('sort: active first, earliest deadline first, ended last', () => {
  const sorted = sortPrograms(data.programs);
  const statuses = sorted.map((p) => p.status);
  assert.equal(statuses[0], 'active');
  assert.equal(statuses.at(-1), 'ended');
  const activeDated = sorted.filter((p) => p.status === 'active' && p.deadline).map((p) => p.deadline);
  assert.deepEqual(activeDated, [...activeDated].sort());
});

test('renderTable includes every program once', () => {
  const table = renderTable(data.programs, 'en');
  for (const p of data.programs) assert.ok(table.includes(p.platform), p.id);
  assert.equal(table.trim().split('\n').length, data.programs.length + 2);
});

test('expiringWithin finds near deadlines and excludes ended', () => {
  const list = expiringWithin(data.programs, 30, TODAY);
  assert.ok(list.some((p) => p.id === 'taptap-maker-creator-incentive-phase-2' && p.daysLeft === 17));
  assert.ok(!list.some((p) => p.id === 'omni-tokyo-ai-film-festival-2027'));
  assert.ok(!list.some((p) => p.id === 'fanqie-writer-benefits-2026'));
  assert.ok(list.every((p) => p.status !== 'ended'));
  const wide = expiringWithin(data.programs, 60, TODAY);
  assert.ok(wide.some((p) => p.id === 'petit-planet-creator-incentive-s1'));
  assert.ok(wide.every((p, i, a) => i === 0 || a[i - 1].deadline <= p.deadline));
});
