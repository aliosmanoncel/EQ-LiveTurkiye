// Dinamik başlık birim testleri (node --test). Ad kaynağı zinciri, başlık türü, dil, eksik değer davranışı.
import test from 'node:test'; import assert from 'node:assert/strict';
import { baslikUret, feAdi, koordinatMetni } from '../../lab/zaman-kapsam/baslik.mjs';
const T = s => Date.parse(s);
const K_seyrek = { katalog: { t0: T('1905-12-04'), t1: T('2026-09-09'), n: 4231 }, yogun: { t: T('1993-03-25') }, seyrek: { t0: T('1905-12-04'), t1: T('1989-06-01'), n: 43 } };
const K_yok = { katalog: { t0: T('1998-01-01'), t1: T('2025-12-31'), n: 25206 }, yogun: { t: T('1998-01-01') }, seyrek: null };
const bb = [35.94, 38.761, 37.0532, 40.63];

test('ad zinciri: kullanıcı > literatür > Flinn–Engdahl > koordinat', () => {
  const ort = { places: ['CENTRAL TURKEY', 'CENTRAL TURKEY', 'EASTERN TURKEY'], bb, kapsam: K_seyrek };
  assert.equal(baslikUret({ ...ort, kullanici: ' Adıyaman ', literatur: 'X' }).ad, 'Adıyaman');
  assert.equal(baslikUret({ ...ort, kullanici: '', literatur: 'Öncel & Wilson (2006) — Marmara' }).ad, 'Öncel & Wilson (2006) — Marmara');
  const fe = baslikUret(ort); assert.equal(fe.ad, 'Orta Türkiye'); assert.match(fe.adKaynagi, /Flinn–Engdahl.*%67/);
  const ko = baslikUret({ ...ort, places: ['A', 'B', 'C'] }); assert.equal(ko.ad, koordinatMetni(bb)); assert.match(ko.adKaynagi, /ad kaynağı yok/);
});
test('başlık türü veriden: seyrek dönem varsa "Tarihsel ve güncel", yoksa "Aletsel dönem"; yıl aralığı katalogdan', () => {
  assert.equal(baslikUret({ kullanici: 'Adıyaman', bb, kapsam: K_seyrek }).baslik, 'Adıyaman – Tarihsel ve güncel deprem analizi (1905–2026)');
  assert.equal(baslikUret({ kullanici: 'Marmara', bb, kapsam: K_yok }).baslik, 'Marmara – Aletsel dönem deprem analizi (1998–2025)');
});
test('İngilizce ve ondalık ayırıcı', () => {
  const r = baslikUret({ kullanici: 'Adıyaman', bb, kapsam: K_seyrek, dil: 'en', gr: { mc: 3.2, b: 1.0123, lo: 0.97, hi: 1.05, n: 1200 }, mmaks: { m: 7.8, t: T('2023-02-06'), tur: 'Mw' } });
  assert.equal(r.baslik, 'Adıyaman – Historical and recent earthquake analysis (1905–2026)');
  assert.match(r.altBaslik, /Mmax 7\.8 \(Mw\), 2023-02-06/); assert.match(r.altBaslik, /b = 1\.01 \(95% CI: 0\.97–1\.05\), N\(M ≥ Mc\) = 1200/);
  const t = baslikUret({ kullanici: 'Adıyaman', bb, kapsam: K_seyrek, gr: { mc: 3.2, b: 1.0123, lo: 0.97, hi: 1.05 } });
  assert.match(t.altBaslik, /Mc = 3,2/); assert.match(t.altBaslik, /b = 1,01 \(%95 GA: 0,97–1,05\)/);
});
test('eksik değerler yazılmaz (tahmin yok)', () => {
  const r = baslikUret({ kullanici: 'Marmara', bb, kapsam: K_yok, gr: null });
  assert.doesNotMatch(r.altBaslik, /Mc|b =|Mmaks|Seyrek/);
});
test('Flinn–Engdahl: çoğunluk < %50 ise ad yok; bilinmeyen ad başlık harfiyle', () => {
  assert.equal(feAdi(['A', 'B', 'C', 'A']).fe, 'A');   // tam %50 → kabul (eşik ≥)
  assert.equal(feAdi(['A', 'B', 'C']), null);
  assert.equal(feAdi(['NORTHWESTERN IRAN', 'NORTHWESTERN IRAN']).tr, 'Northwestern Iran');
});
