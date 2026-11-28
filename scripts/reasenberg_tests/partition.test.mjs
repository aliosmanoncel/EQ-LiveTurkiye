// partition.test.mjs — S/R/D veri modeli ve bütünlük denetimlerinin birim testleri (node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPartition } from '../../lab/reasenberg-pyodide/partition.mjs';

// Elle kurulmuş üyelik: b* = geri tampon, r* = pencere. Zamanlar dizindeki sırayla artar.
//  küme 0: b0 (R, tamponda) ← r1 (D)            → temsilcisi pencere dışında
//  küme 1: r2 (D⁻) → r3 (R) → r4 (D⁺), r5 (D⁰, r3 ile aynı an)
//  tekiller: r0, r6, b1
function sample() {
  const rows = [
    ['b0', 0, 'representative', 0], ['b1', -1, 'single', 1],
    ['r0', -1, 'single', 10], ['r1', 0, 'dependent', 11], ['r2', 1, 'dependent', 12],
    ['r3', 1, 'representative', 13], ['r4', 1, 'dependent', 14], ['r5', 1, 'dependent', 13], ['r6', -1, 'single', 15],
  ];
  const r = { ids: rows.map(x => x[0]), cluster_id: rows.map(x => x[1]), event_class: rows.map(x => x[2]) };
  const t = new Map(rows.map(x => [x[0], x[3]]));
  return { r, timeOf: id => t.get(id) };
}

test('S/R/D sayıları ve türetilmiş kataloglar', () => {
  const { r, timeOf } = sample();
  const p = buildPartition(r, timeOf);
  assert.equal(p.N, 7);
  assert.deepEqual([p.S, p.R, p.D], [2, 1, 4]);
  assert.equal(p.independent, 3);
  assert.equal(p.clustered, 5);
  assert.equal(p.S + p.R + p.D, p.N);
  assert.ok(p.ok, JSON.stringify(p.checks));
});

test('D⁻ / D⁺ / D⁰ ve temsilcisi tamponda kalan küme', () => {
  const { r, timeOf } = sample();
  const p = buildPartition(r, timeOf);
  assert.deepEqual([p.Dm, p.Dp, p.D0], [1, 2, 1]);   // r2 | r1, r4 | r5
  assert.equal(p.K, 2);
  assert.equal(p.Kin, 1);
  assert.equal(p.DrepOut, 1);
  const role = Object.fromEntries(p.roles.map(x => [x.id, x.sub || x.cls]));
  assert.deepEqual(role, { r0: 'S', r1: 'D+', r2: 'D-', r3: 'R', r4: 'D+', r5: 'D0', r6: 'S' });
  assert.match(p.checks.find(c => c.id === 'P4').detail, /1 kümenin temsilcisi pencere dışında/);
});

test('tampon olmadan R = K', () => {
  const { r, timeOf } = sample();
  const p = buildPartition(r, timeOf, { inWindow: () => true });
  assert.equal(p.N, 9);
  assert.equal(p.R, 2);
  assert.equal(p.K, 2);
  assert.ok(p.ok);
});

test('tutarsız üyelik yakalanır', () => {
  const { r, timeOf } = sample();
  r.event_class[5] = 'dependent';            // küme 1 temsilcisiz kalır
  r.cluster_id[2] = 3;                       // tekil olaya küme kimliği
  const p = buildPartition(r, timeOf);
  assert.equal(p.ok, false);
  assert.equal(p.checks.find(c => c.id === 'P1').ok, false);
  assert.equal(p.checks.find(c => c.id === 'P2').ok, false);
});

import { VIEWS, selectRoles, lagDays } from '../../lab/reasenberg-pyodide/partition.mjs';

test('görünümler rol birleşimleriyle tutarlı', () => {
  const { r, timeOf } = sample();
  const p = buildPartition(r, timeOf);
  const n = v => selectRoles(p, v).length;
  assert.equal(n('raw'), p.N);
  assert.equal(n('independent'), p.independent);
  assert.equal(n('reps'), p.R);
  assert.equal(n('dependent'), p.D);
  assert.equal(n('independent') + n('dependent'), n('raw'));
  assert.deepEqual(selectRoles(p, 'yok'), []);
  assert.ok(Object.keys(VIEWS).length === 4);
});

test('temsilciye göre gecikme (tamponda kalan temsilci dahil)', () => {
  const { r, timeOf } = sample();
  const p = buildPartition(r, timeOf);
  const lag = id => lagDays(p, p.roles.find(x => x.id === id), t => timeOf(t) * 86400e3);
  assert.equal(lag('r2'), -1);   // D⁻
  assert.equal(lag('r4'), 1);    // D⁺
  assert.equal(lag('r5'), 0);    // D⁰
  assert.equal(lag('r1'), 11);   // temsilci b0 tamponda
  assert.equal(lag('r0'), null); // S
});
