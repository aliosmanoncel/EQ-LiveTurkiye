// emsc_chunk.test.mjs — EMSC parçalı sorgu birim testleri (node --test).
// Sahte sunucu, canlı ölçülen EMSC davranışını taklit eder: [start, end) yarı açık aralık,
// limit en çok 20.000 (fazlası sessizce kesilir), count = aynı aralıktaki olay sayısı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../../lab/emsc-parcali/emsc_chunk.js');

function fakeEmsc(events, { failOn = () => false } = {}) {
  const srv = { events, nCount: 0, nQuery: 0, queried: [] };
  const inR = (e, t0, t1) => e.t >= t0 && e.t < t1;   // EMSC: [start, end)
  srv.count = async (t0, t1) => { srv.nCount++; return srv.events.filter(e => inR(e, t0, t1)).length; };
  srv.query = async (t0, t1) => {
    srv.nQuery++; srv.queried.push([t0, t1]);
    if (failOn(t0, t1, srv)) throw new Error('HTTP 503');
    const sel = srv.events.filter(e => inR(e, t0, t1)).sort((a, b) => a.t - b.t).slice(0, C.EMSC_MAX);
    return '#EventID|Time|Latitude|Longitude|Depth/km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName\n' +
      sel.map(e => `${e.id}|${new Date(e.t).toISOString()}|40|28|10|X|EMSC-RTS|X|1|ml|2.0|X|TEST`).join('\n');
  };
  return srv;
}
const mk = (n, T0, T1, pre = 'e') => Array.from({ length: n }, (_, i) => ({ id: `${pre}${String(i).padStart(7, '0')}`, t: T0 + Math.floor((i + 0.5) * (T1 - T0) / n) }));
const run = async (srv, T0, T1, o = {}) => { const p = await C.plan(srv.count, T0, T1, o); const log = await C.fetchAll(srv, p, { pauseMs: 0, ...o }); return { p, log, m: C.merge(log, p) }; };
const T0 = Date.UTC(2013, 0, 1), T1 = Date.UTC(2026, 10, 28);

test('20.000 altı: tek parça, tek sorgu, katalog tam', async () => {
  const srv = fakeEmsc(mk(5000, T0, T1));
  const { p, m } = await run(srv, T0, T1);
  assert.equal(p.chunks.length, 1); assert.equal(srv.nQuery, 1);
  assert.equal(m.nUnique, 5000); assert.ok(m.complete);
});

test('20.000 üstü (94.644 olay): parçalı indirme, her olay bir kez, boşluk/örtüşme yok', async () => {
  const srv = fakeEmsc(mk(94644, T0, T1));
  const { p, log, m } = await run(srv, T0, T1);
  assert.ok(p.chunks.length >= 6); assert.ok(p.chunks.every(c => c.expected <= C.CHUNK_SAFE));
  assert.equal(p.total, 94644); assert.equal(m.nUnique, 94644); assert.equal(m.nRows, 94644);
  assert.equal(m.gaps, 0); assert.equal(m.overlaps, 0); assert.equal(m.outOfRange, 0); assert.ok(m.complete);
  assert.ok(log.every(r => ['ok', 'empty'].includes(r.status)));
});

test('parça sınırında aynı zaman damgalı olaylar kaybolmaz (USGS [t0,mid]/[mid+1ms,t1] düzeni kaybettirir)', async () => {
  const mid = T0 + Math.floor((T1 - T0) / 2);   // ilk bölme anı
  const ev = mk(30000, T0, T1).concat(Array.from({ length: 7 }, (_, i) => ({ id: `tie${i}`, t: mid })));
  const srv = fakeEmsc(ev);
  const { p, m } = await run(srv, T0, T1);
  assert.ok(p.chunks.some(c => c.t0 === mid), 'bölme anı = mid');
  assert.equal(m.lines.filter(x => x.eid.startsWith('tie')).length, 7);
  assert.equal(m.nUnique, 30007); assert.ok(m.complete);
  // Karşı örnek: kapalı + 1 ms boşluklu düzen, aynı [start,end) sunucuda
  const a = (await srv.query(T0, mid)).split('\n').slice(1), b = (await srv.query(mid + 1, T1)).split('\n').slice(1);
  assert.equal([...a, ...b].filter(l => l.startsWith('tie')).length, 0, 'USGS düzeni bu 7 olayı kaybederdi');
});

test('tekrarlanan olay kimlikleri tekilleştirilir (katalog değişimiyle iki parçaya düşen olay)', async () => {
  const ev = mk(40000, T0, T1);
  const srv = fakeEmsc(ev);
  const p = await C.plan(srv.count, T0, T1);
  // İndirme sırasında bir olayın zamanı güncellenir: ilk parçada eski zamanla, sonraki parçada yeni zamanla görünür
  const moved = ev[10]; const target = p.chunks[p.chunks.length - 1].t0 + 1000;
  let flipped = false;
  const io = { ...srv, query: async (t0, t1) => { const r = await srv.query(t0, t1); if (!flipped) { flipped = true; moved.t = target; } return r; } };
  const log = await C.fetchAll(io, p, { pauseMs: 0 });
  const m = C.merge(log, p);
  assert.equal(m.dupesAcross, 1); assert.equal(m.nUnique, 40000); assert.equal(m.nRows, 40001);
  assert.ok(log.some(r => r.status === 'drift'), 'son parça beklenenden fazla aldı → yeniden sayım, sapma kaydı');
  assert.ok(m.complete);
});

test('katalog indirme sırasında büyürse: yeniden sayım, "drift" kaydı, katalog tam', async () => {
  const ev = mk(25000, T0, T1);
  const srv = fakeEmsc(ev);
  const p = await C.plan(srv.count, T0, T1);
  ev.push({ id: 'new1', t: T1 - 5000 }, { id: 'new2', t: T1 - 4000 });   // plan sonrası eklenen olaylar
  const log = await C.fetchAll(srv, p, { pauseMs: 0 });
  const m = C.merge(log, p);
  const last = log[log.length - 1];
  assert.equal(last.status, 'drift'); assert.equal(last.recount, last.received); assert.equal(last.received, last.expected + 2);
  assert.equal(m.nUnique, 25002); assert.ok(m.complete);
});

test('bir parça başarısız: katalog EKSİK, yeniden denemede yalnız başarısız parça indirilir', async () => {
  const ev = mk(50000, T0, T1);
  let broken = true;
  const srv = fakeEmsc(ev, { failOn: (t0) => broken && t0 > T0 && t0 < T0 + (T1 - T0) / 2 });
  const cache = new Map();
  const p = await C.plan(srv.count, T0, T1);
  const log1 = await C.fetchAll(srv, p, { pauseMs: 0, cache });
  const m1 = C.merge(log1, p);
  assert.equal(m1.complete, false); assert.ok(m1.failed >= 1);
  const f = log1.find(r => r.status === 'failed'); assert.equal(f.attempts, C.RETRIES + 1); assert.match(f.error, /503/);
  broken = false; const q0 = srv.nQuery;
  const log2 = await C.fetchAll(srv, p, { pauseMs: 0, cache });
  const m2 = C.merge(log2, p);
  assert.equal(srv.nQuery - q0, m1.failed, 'yalnız başarısız parçalar yeniden indirildi');
  assert.ok(log2.filter(r => r.status === 'ok').every(r => r.fromCache || log1.find(x => x.t0 === r.t0).status === 'failed'));
  assert.ok(m2.complete); assert.equal(m2.nUnique, 50000);
});

test('sessiz 20.000 kesmesi: parça yeniden bölünür, olay kaybı yok', async () => {
  const ev = mk(15000, T0, T1);
  const srv = fakeEmsc(ev);
  const p = await C.plan(srv.count, T0, T1);   // tek parça, beklenen 15.000
  for (let i = 0; i < 9000; i++) ev.push({ id: `late${i}`, t: T0 + 1000 + i * 1000 });   // indirmeden önce 9.000 olay eklendi
  const log = await C.fetchAll(srv, p, { pauseMs: 0 });
  const m = C.merge(log, p);
  assert.equal(log[0].status, 'resplit'); assert.equal(log[0].received, 20000);
  assert.equal(m.nUnique, 24000); assert.equal(m.gaps, 0); assert.equal(m.overlaps, 0); assert.ok(m.complete);
});

test('count XML ve sorgu parametreleri', () => {
  assert.equal(C.parseCount('<?xml version="1.0"?>\n<Counts>\n<Events>\n94644\n</Events>\n</Counts>\n'), 94644);
  assert.throws(() => C.parseCount('<html>hata</html>'));
  const qs = C.filterQS({ s: '37.500', n: '41.300', w: '21.500', e: '29.500' }, Date.UTC(2022, 0, 16, 18, 29, 27, 200), Date.UTC(2023, 0, 1), { magMin: '' });
  assert.match(qs, /starttime=2022-01-16T18:29:27\.200&endtime=2023-01-01T00:00:00\.000/);
  assert.match(qs, /minmagnitude=0/);
});
