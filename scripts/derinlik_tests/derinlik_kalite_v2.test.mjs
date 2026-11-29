// derinlik-kalite 2.0.0-prototip birim testleri (node --test). 1.0.0 referansının değişmediği de denetlenir.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import crypto from 'node:crypto';
import { siniflandir, rejimSegmentleri, bagimsizUyum, SURUM } from '../../lab/derinlik-zaman/derinlik_kalite_v2.mjs';
import * as V1 from '../../lab/derinlik-zaman/derinlik_kalite.mjs';

let tohum = 7; const rnd = () => (tohum = (tohum * 1664525 + 1013904223) >>> 0) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const uret = (N, f, p, yil = 2021, src = 'SIM') => Array.from({ length: N }, () => { let d; do d = f(); while (d <= 0.05); return { time: `${yil}-06-01`, src, dep: rnd() < p ? Math.round(d * 10) / 10 : Math.round(d) }; });
const sinifDegeri = (R, E, v) => { const s = new Set(); E.forEach((e, i) => { if (+e.dep === v) s.add(R.siniflar[i].sinif); }); return [...s]; };

test('1.0.0 referans dosyası değişmedi (SHA-256) ve sürüm adı', () => {
  const h = crypto.createHash('sha256').update(fs.readFileSync(new URL('../../lab/derinlik-zaman/derinlik_kalite.mjs', import.meta.url))).digest('hex');
  assert.equal(h, 'c04b5a91f5d49980e4c9bd1c9a01180579bec3075b68c32266e170fa78a0d27e'); assert.match(V1.SURUM, /^derinlik-kalite\/1\.0\.0/); assert.match(SURUM, /^derinlik-kalite\/2\.0\.0-aday/);
  const ha = crypto.createHash('sha256').update(fs.readFileSync(new URL('../../lab/derinlik-zaman/arsiv/derinlik_kalite_1.0.0.mjs', import.meta.url))).digest('hex'); assert.equal(ha, h);   // arşiv kopyası birebir
});
test('Ö1 rejim segmentleri: tamsayı yılları ile ondalıklı yıllar ayrı grup', () => {
  const E = [...[2020, 2021, 2022, 2023].flatMap(y => uret(200, () => 8 + 3 * gauss(), 0, y, 'EMSC')), ...[2024, 2025].flatMap(y => uret(200, () => 8 + 3 * gauss(), 0.6, y, 'EMSC'))];
  const S = rejimSegmentleri(E); assert.deepEqual(S.map(s => [s.rejim, s.y0, s.y1]), [['tamsayi', 2020, 2023], ['ondalikli', 2024, 2025]]);
});
test('Ö2 ondalıklı rejimde %5 nokta kütlesi yakalanır (1.0.0 yakalamaz)', () => {
  const E = uret(5000, () => 8 + 4 * gauss(), 0.3).map(e => rnd() < 0.05 ? { ...e, dep: 5 } : e);
  assert.deepEqual(sinifDegeri(siniflandir(E), E, 5), ['olasi_sabit']);
  assert.ok(!V1.siniflandir(E).ozet.some(o => o.olasiSabit.some(s => s.deger === 5)));
});
test('Ö2 dar gerçek küme (σ = 0,7 km) ondalıklı rejimde olası sabit sayılmaz (1.0.0 sayar)', () => {
  const E = uret(3000, () => 8 + 0.7 * gauss(), 0.3), R = siniflandir(E);
  assert.ok(!R.siniflar.some(s => s.sinif === 'olasi_sabit')); assert.ok(sinifDegeri(R, E, 8).includes('belirlenemez'));
  assert.ok(V1.siniflandir(E).ozet.some(o => o.olasiSabit.some(s => s.deger === 8)));
});
test('tamsayı rejiminde tepe → belirlenemez (çözünürlük yetersiz)', () => {
  const E = uret(3000, () => 8 + 4 * gauss(), 0).map(e => rnd() < 0.3 ? { ...e, dep: 5 } : e), R = siniflandir(E), i = E.findIndex(e => e.dep === 5);
  assert.equal(R.siniflar[i].sinif, 'belirlenemez'); assert.ok(R.siniflar[i].gerekce.includes('cozunurluk_yetersiz'));
});
test('Ö3 yakın adaylar: 2 km ve 5 km yığılmaları birbirini maskelemez', () => {
  const E = uret(6000, () => 8 + 4 * gauss(), 0).map(e => { const u = rnd(); return u < 0.22 ? { ...e, dep: 2 } : u < 0.36 ? { ...e, dep: 5 } : e; });
  const R = siniflandir(E); assert.deepEqual(sinifDegeri(R, E, 2), ['belirlenemez']); assert.deepEqual(sinifDegeri(R, E, 5), ['belirlenemez']);
});
test('Ö4 küçük grup (< 500) → adaylar belirlenemez', () => {
  const E = uret(200, () => 8 + 4 * gauss(), 0.3).map(e => rnd() < 0.3 ? { ...e, dep: 5 } : e), R = siniflandir(E), i = E.findIndex(e => e.dep === 5);
  assert.equal(R.siniflar[i].sinif, 'belirlenemez'); assert.ok(R.siniflar[i].gerekce.includes('kucuk_grup'));
});
test('Ö5 dep_q = A önceliklidir; eksik asla 0 olmaz; tam 0 ayrı sınıf; dep_q = C düşük kalite', () => {
  const E = [...uret(3000, () => 8 + 4 * gauss(), 0.3).map(e => rnd() < 0.2 ? { ...e, dep: 10 } : e), { time: '2021-01-01', src: 'SIM', dep: 10, dep_q: 'A' }, { time: '2021-01-01', src: 'SIM', dep: null }, { time: '2021-01-01', src: 'SIM', dep: 0 }, { time: '2021-01-01', src: 'SIM', dep: 13.3, dep_q: 'C' }];
  const R = siniflandir(E), n = E.length; assert.equal(R.siniflar[n - 4].sinif, 'olcum'); assert.deepEqual(R.siniflar[n - 4].gerekce, ['katalog_kalite_A']);
  assert.equal(R.siniflar[n - 3].sinif, 'eksik'); assert.equal(R.siniflar[n - 2].sinif, 'sifir_belirsiz'); assert.equal(R.siniflar[n - 1].sinif, 'dusuk_kalite');
  assert.equal(E[n - 3].dep, null);   // değer değiştirilmez
});
test('Ö6 bağımsız uyum: Wilson %95 GA', () => {
  const r = bagimsizUyum([...Array(2).fill({ dep: 5, depBagimsiz: 5.5, sinif: 'x' }), ...Array(12).fill({ dep: 5, depBagimsiz: 9, sinif: 'x' })]);
  assert.equal(r.x.n, 14); assert.equal(r.x.uyum, 0.143); assert.deepEqual(r.x.ga95, [0.04, 0.399]);
});
test('Ö1 histerezis: eşik çevresinde gidip gelen yıllar tek segment; dış segment seçeneği', () => {
  const ps = [0.12, 0.08, 0.13, 0.09, 0.11, 0.6, 0.55];   // ilk yıl ≥ %10 → ondalıklı; < %5 olmadıkça kalır
  const E = ps.flatMap((p, i) => uret(300, () => 8 + 3 * gauss(), p, 2010 + i, 'ISC'));
  assert.deepEqual(rejimSegmentleri(E).map(s => [s.rejim, s.y0, s.y1]), [['ondalikli', 2010, 2016]]);
  const dis = [{ kaynak: 'ISC', rejim: 'tamsayi', y0: 2010, y1: 2016 }], R = siniflandir(E, { segmentler: dis }); assert.ok(R.siniflar.every(s => /tamsayi/.test(s.grup)));
});
test('aday parametreler (kullanıcı kararı 2026-11-29): F ≥ 1,5 · N ≥ 500 · rejim %10/%15/%5', async () => {
  const { ESIK } = await import('../../lab/derinlik-zaman/derinlik_kalite_v2.mjs');
  assert.equal(ESIK.fEnAz, 1.5); assert.equal(ESIK.enAzGrup, 500); assert.equal(ESIK.rejimEsik, 0.10); assert.equal(ESIK.rejimGir, 0.15); assert.equal(ESIK.rejimCik, 0.05);
});
