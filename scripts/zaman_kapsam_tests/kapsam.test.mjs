// Testler: zaman kapsamı (lab/zaman-kapsam/kapsam.mjs) — kullanıcının A–E senaryoları ve eksen/etiket kuralları.
import { kapsam, yogunBaslangic, etiketler } from '../../lab/zaman-kapsam/kapsam.mjs';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };
const U = (y, m = 0, d = 1) => Date.UTC(y, m, d), Y = 31557600000; let s = 7; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
const olay = (y0, y1, n, src) => Array.from({ length: n }, () => ({ t: U(y0) + r() * (U(y1) - U(y0)), m: 3 + r() * 2, src }));
const pencereler = (ev, N = 100, adim = 10) => { const E = ev.slice().sort((a, b) => a.t - b.t), out = []; for (let i = 0; i + N <= E.length; i += adim) { const w = E.slice(i, i + N); out.push({ t0: w[0].t, t1: w[N - 1].t, t: w.reduce((a, e) => a + e.t, 0) / N, b: 1, lo: 0.8, hi: 1.2 }); } return out; };
const benioff = ev => { let a = 0; return ev.slice().sort((p, q) => p.t - q.t).map(e => ({ t: e.t, s: (a += Math.pow(10, 5.9 + 0.75 * e.m)) })); };
// A. Seçim 1900–2026, veri 2010'da başlıyor → eksen 2010'dan; seyrek dönem yok; seçim bilgi olarak korunur
{ const ev = olay(2010, 2026, 3000, 'EMSC'), k = kapsam({ secim: { t0: U(1900), t1: U(2026) }, olaylar: ev, bt: pencereler(ev), ben: benioff(ev) });
  ok(new Date(k.eksen.t0).getUTCFullYear() === 2010 && !k.seyrek && k.secim.t0 === U(1900) && k.bt.seyrekteKalan === 0, 'A: seçim 1900–2026, veri 2010 → eksen 2010; seyrek şerit yok; seçim korunur'); }
// B. Katalog 1900'de başlıyor (seyrek), b(t) için yeterli olay 1950'den sonra → yoğun başlangıç 1950 civarı; 1900–1949 şeritte
{ const ev = [...olay(1900, 1950, 60, 'ISC'), ...olay(1950, 2026, 4000, 'ISC')], k = kapsam({ olaylar: ev, bt: pencereler(ev), ben: benioff(ev) });
  ok(k.yogun.yil >= 1949 && k.yogun.yil <= 1952 && k.seyrek && k.seyrek.n >= 55 && k.bt.t0 >= k.eksen.t0 && k.ben.baslangicDegeri > 0 && k.ben.oncekiOlay === k.seyrek.n,
    `B: yoğun başlangıç ${k.yogun.yil}; seyrek ${k.seyrek && k.seyrek.n} olay şeritte (silinmez); b(t) eksen içinde; Benioff birikimi sıfırlanmaz (başlangıç değeri korunur)`); }
// C. Son yıllarda veri var ama son pencere oluşmuyor → b(t) son penceresinde biter (uzatılmaz), M–t son olaya kadar
{ const ev = [...olay(2000, 2020, 2000, 'EMSC'), ...olay(2020, 2026, 45, 'EMSC')], k = kapsam({ olaylar: ev, bt: pencereler(ev), ben: benioff(ev) });
  ok(k.bt.sonPencereSonu < k.mt.t1 && k.bt.t1 < k.mt.t1, `C: b(t) son pencerede biter (${new Date(k.bt.sonPencereSonu).getUTCFullYear()}), M–t ${new Date(k.mt.t1).getUTCFullYear()}'e kadar; uzatma yok`); }
// D. Hiç geçerli b(t) yok → "yok"; çizgi ve güven bandı üretilmez
{ const ev = olay(2015, 2016, 60, 'EMSC'), k = kapsam({ olaylar: ev, bt: pencereler(ev), ben: benioff(ev) }); ok(k.bt.yok && k.bt.n === 0, 'D: hiç pencere yok → b(t) "yok" (çizgi/bant yok)'); }
// E. Dar seçim (8 ay) → eksen veri aralığı; aylık etiketler, çakışmasız
{ const ev = Array.from({ length: 800 }, () => ({ t: U(2023) + r() * (U(2023, 8) - U(2023)), m: 3 + r() * 2, src: 'EMSC' })), k = kapsam({ secim: { t0: U(2023), t1: U(2023, 8) }, olaylar: ev, bt: pencereler(ev), ben: benioff(ev) }), E2 = etiketler(k.eksen.t0, k.eksen.t1, 606);
  ok(E2.adimYil < 1 && E2.liste.length >= 3 && E2.liste.every((x, i) => i === 0 || (x.t - E2.liste[i - 1].t) / (k.eksen.t1 - k.eksen.t0) * 606 >= 42), `E: dar dönem → ${E2.liste.length} aylık etiket (${E2.liste.map(x => x.etiket).join(', ')}), aralık ≥ 42 px`); }
// Etiketler: geniş aralık, dar ekran (mobil 300 px) → çakışma yok
{ const E3 = etiketler(U(1998), U(2026), 300); ok(E3.liste.every((x, i) => i === 0 || (x.t - E3.liste[i - 1].t) / (U(2026) - U(1998)) * 300 >= 42), `mobil 300 px: ${E3.adimYil} yıllık adım, ${E3.liste.length} etiket`); }
// Yoğun başlangıç: Adıyaman benzeri (79 seyrek kayıt 1905–1997, sonra yoğun) → 1998
{ const ev = [...olay(1905, 1998, 79, 'ISC'), ...olay(1998, 2026, 4150, 'EMSC')]; ok(yogunBaslangic(ev.map(e => e.t)).yil === 1998, 'Adıyaman benzeri: yoğun başlangıç 1998 (79 seyrek kayıt şeritte)'); }
{ // canlı EMSC bulgusu (2026-11-29): seçim sınırının birkaç saatlik UTC taşması sahte seyrek dönem üretmez; gerçek seyrek dönem korunur
  const ev = [{ t: Date.parse('1999-12-31T22:44:40Z'), m: 3 }]; for (let y = 2000; y <= 2026; y++) for (let i = 0; i < 200; i++) ev.push({ t: Date.UTC(y, 0, 1) + i * 1.5e8, m: 2.5 });
  const K = kapsam({ secim: { t0: Date.parse('1999-12-31T22:00:00Z'), t1: Date.parse('2026-11-28T21:59:59Z') }, olaylar: ev, bt: [], ben: [] });
  const K0 = kapsam({ olaylar: ev, bt: [], ben: [] });
  const ev2 = [{ t: Date.parse('1905-06-01T00:00:00Z'), m: 6 }, { t: Date.parse('1950-06-01T00:00:00Z'), m: 6 }, ...ev.slice(1)];
  const K2 = kapsam({ secim: { t0: Date.parse('1900-01-01T00:00:00Z'), t1: Date.parse('2026-12-31T00:00:00Z') }, olaylar: ev2, bt: [], ben: [] });
  ok(K.seyrek === null && K.yogun.yil === 1999 && K.mt.n === ev.length && K0.seyrek && K0.seyrek.n === 1 && K2.seyrek.n === 2 && K2.yogun.yil === 2000,
    `UTC kenar taşması: seyrek ${K.seyrek} (seçimsiz ${K0.seyrek && K0.seyrek.n}); gerçek seyrek dönem ${K2.seyrek.n} kayıt korunur`); }
console.log(`\n${fail ? 'FAIL' : 'OK'}: ${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
