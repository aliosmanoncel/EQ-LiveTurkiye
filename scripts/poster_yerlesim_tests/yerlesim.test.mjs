// Testler: içerik duyarlı yerleşim motoru (lab/poster-yerlesim/yerlesim.mjs). Kullanım: node scripts/poster_yerlesim_tests/yerlesim.test.mjs
import { yerlestir, dogrula, TOLERANS, KONFERANS } from '../../lab/poster-yerlesim/yerlesim.mjs';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };
// Örnek düzen (mm, A0 yatay 1189 × 841): 3 sütun; ust 120 mm başlık şeridi
const taban = () => [
  { id: 'giris', sutun: 0, tasarim: 110, gereken: 100 }, { id: 'alan', sutun: 0, tasarim: 160, gereken: 160 }, { id: 'zm', sutun: 0, tasarim: 150, gereken: 150, tasinabilir: true }, { id: 'yontem', sutun: 0, tasarim: 200, gereken: 200 },
  { id: 'sekil3', sutun: 1, tasarim: 560, gereken: 560 }, { id: 'kaynak', sutun: 1, tasarim: 100, gereken: 100 },
  { id: 'gr', sutun: 2, tasarim: 300, gereken: 300 }, { id: 'sonuc', sutun: 2, tasarim: 200, gereken: 200 }, { id: 'tartisma', sutun: 2, tasarim: 150, gereken: 150 } ];
const O = { genislik: 1189, yukseklik: 841, sutun: 3, ust: 120, kenar: 15, bosluk: 12 };
const ara = (s, id) => s.kutular.find(k => k.id === id);
{ const P = taban(), s = yerlestir(P, O); ok(s.ok && dogrula(s, P).temiz && s.tuval.yukseklik === 841, 'nominal içerik: yerleşir, çakışma yok, tuval 841 mm'); }
{ const P = taban(); P.find(p => p.id === 'sonuc').gereken = 215; const s = yerlestir(P, O);   // %7,5 büyüme → kutu toleransı içinde
  ok(s.ok && ara(s, 'sonuc').h === 215 && ara(s, 'tartisma').y > ara(s, 'sonuc').y + 215 - 1e-6 && !s.rapor.uyarilar.some(u => u.tur === 'kutu_toleransi_asildi') && dogrula(s, P).temiz, 'Sonuçlar %7,5 büyür; Tartışma aşağı kayar; tolerans içinde'); }
{ const P = taban(); P.find(p => p.id === 'sonuc').gereken = 250; const s = yerlestir(P, O);   // %25 → raporlanır; sütun 2 nominali aşar
  ok(s.rapor.uyarilar.some(u => u.tur === 'kutu_toleransi_asildi' && u.id === 'sonuc') && (s.ok ? dogrula(s, P).temiz && ara(s, 'sonuc').h === 250 : s.alternatifler.length > 0), `Sonuçlar %25: kutu toleransı aşımı raporlanır; ${s.ok ? 'tuval ' + s.tuval.yukseklik + ' mm' : 'alternatif: ' + s.alternatifler.join(', ')}`); }
{ const P = taban(); P.find(p => p.id === 'yontem').gereken = 240; P.find(p => p.id === 'sekil3').gereken = P.find(p => p.id === 'sekil3').tasarim = 400; const s = yerlestir(P, O);   // sütun 0 taşar → taşınabilir panel (zm) en kısa sütuna
  ok(s.ok && s.rapor.uyarilar.some(u => u.tur === 'panel_tasindi' && u.id === 'zm') && dogrula(s, P).temiz, 'Yöntem büyür → Zaman–büyüklük paneli en kısa sütuna taşınır'); }
{ const P = taban(); P.find(p => p.id === 'sekil3').gereken = 590; const s = yerlestir(P, O);   // +30 mm, rezerv %5 = 42 mm → tuval uzar
  ok(s.ok && s.tuval.yukseklik > 841 && s.tuval.yukseklik <= 841 * (1 + TOLERANS.tuvalRezerv) + 1e-6 && s.rapor.uyarilar.some(u => u.tur === 'tuval_uzadi') && dogrula(s, P).temiz, `tuval %5 rezerv içinde uzar (${s.tuval && s.tuval.yukseklik} mm)`); }
{ const P = taban(); P.find(p => p.id === 'sekil3').gereken = 700; const s = yerlestir(P, O);
  ok(!s.ok && s.neden === 'tuval_rezervi_yetmedi' && s.alternatifler.includes('portrait'), 'rezerv yetmezse yerleştirmez, alternatif önerir (yazı küçültmez)'); }
{ const P = taban(), s = yerlestir(P, { ...O, yukseklik: null }); ok(s.ok && Math.abs(s.tuval.yukseklik - (300 + 200 + 150 + 2 * 12 + 120 + 30)) < 1e-6, `dinamik mod: tuval yüksekliği içerikten (${s.tuval.yukseklik} mm)`); }
{ const P = taban(), s = yerlestir(P, { ...O, genislik: 2311, yukseklik: null, konferans: 'SSA-2025' }); ok(s.ok && s.tuval.yukseklik <= KONFERANS['SSA-2025'].yukseklik, 'SSA 2025 (91 × 44,75 in) dinamik: sınır içinde'); }
{ const P = taban(); P.find(p => p.id === 'sekil3').gereken = 1300; const s = yerlestir(P, { ...O, genislik: 1700, yukseklik: null, konferans: 'AGU-2023' });
  ok(!s.ok && s.neden === 'konferans_siniri' && s.sinir === +(48 * 25.4 - 2 * 25.4).toFixed(1), 'AGU 2023: 48 in − 2 × 1 in kenar aşılırsa yerleşim yok (%0 taşma)'); }
{ const s = yerlestir(taban(), { ...O, genislik: 2000, konferans: 'AGU-2023' }); ok(!s.ok && s.neden === 'genislik_konferans_siniri', 'AGU 2023: genişlik 70 in kullanılabilir alanı aşarsa reddedilir'); }
{ const P = taban(); P.find(p => p.id === 'giris').gereken = 60; const s = yerlestir(P, O); ok(ara(s, 'giris').h === 110, 'kutu tasarımından küçülmez (boş alan korunur)'); }
console.log(`\n${fail ? 'FAIL' : 'OK'}: ${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
