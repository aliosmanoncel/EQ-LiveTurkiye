// Gerileme testi: Marmara MD dönemi b değerleri (analysis/tur_gecisi/RAPOR.md §11 ve §13; #243 sonrası, 2026-12-23).
// analysis/tur_gecisi/md_donemi_b.js çalıştırılır ve çıktısı rapordaki tabloyla satır satır karşılaştırılır.
// Amaç: Mc, ızgara, dönüşüm (KOERI Md zinciri) ya da Aki–Utsu hesabındaki sonraki değişikliklerin bu değerleri sessizce değiştirmemesi.
// Değerlerden biri değişirse test düşer; değişiklik bilerek yapıldıysa RAPOR.md §13 ve buradaki BEKLENEN birlikte güncellenir.
// Not: b = 1,4–2,1 değerleri fiziksel yorum için kullanılmaz (§11, §13); test yalnız hesabın kararlılığını sınar.
// Kullanım (depo kökünde): node scripts/test_md_donemi_b.js
'use strict';
const cp = require('child_process'), path = require('path');
const kok = path.join(__dirname, '..');
const BEKLENEN = {
  none: {   // ham büyüklük, sabit Mc (§11)
    '2005–2011': ['1.85 ± 0.12 (N 979)', '1.32 ± 0.17 (N 227)', '1.24 ± 0.26 (N 89)'],
    '2005–2005': ['2.15 ± 0.31 (N 180)', '1.94 ± 0.62 (N 38)', '1.97 ± 1.22 (N 10)'],
    '2006–2006': ['1.69 ± 0.30 (N 120)', '0.88 ± 0.35 (N 24)', '0.92 ± 0.50 (N 13)'],
    '2007–2007': ['2.30 ± 0.39 (N 132)', '1.93 ± 0.77 (N 24)', '— (N 6)'],
    '2008–2008': ['1.73 ± 0.27 (N 162)', '1.37 ± 0.41 (N 44)', '1.35 ± 0.64 (N 17)'],
    '2009–2009': ['1.78 ± 0.27 (N 166)', '1.40 ± 0.42 (N 42)', '1.67 ± 0.75 (N 19)'],
    '2010–2010': ['1.86 ± 0.33 (N 122)', '1.19 ± 0.46 (N 26)', '— (N 9)'],
    '2011–2011': ['1.47 ± 0.29 (N 97)', '0.99 ± 0.36 (N 29)', '1.03 ± 0.52 (N 15)'],
    '2012–2019': ['1.00 ± 0.08 (N 556)', '0.97 ± 0.12 (N 270)', '0.97 ± 0.16 (N 139)'] },
  combined_dispatch_md: {   // KOERI Md zinciri, Mw ölçeği (§13)
    '2005–2011': ['2.36', '1.37 ± 0.08 (N 1146)'], '2005–2005': ['2.45', '2.01 ± 0.38 (N 106)'],
    '2006–2006': ['2.36', '1.36 ± 0.24 (N 120)'], '2007–2007': ['2.36', '2.13 ± 0.36 (N 133)'],
    '2008–2008': ['2.36', '1.43 ± 0.21 (N 183)'], '2009–2009': ['2.26', '1.71 ± 0.19 (N 321)'],
    '2010–2010': ['2.26', '1.89 ± 0.22 (N 286)'], '2011–2011': ['2.26', '1.25 ± 0.13 (N 379)'],
    '2012–2019': ['2.34', '0.94 ± 0.04 (N 2317)'] } };
const cikti = cp.execFileSync(process.execPath, [path.join(kok, 'analysis', 'tur_gecisi', 'md_donemi_b.js')], { cwd: kok, encoding: 'utf8', maxBuffer: 1 << 24 });
const gozlenen = { none: {}, combined_dispatch_md: {} }; let mod = null;
for (const s of cikti.split('\n')) {
  if (s in gozlenen) { mod = s; continue; }
  const m = s.match(/^\s+(\d{4}–\d{4}): (.*)$/); if (!m || !mod) continue;
  gozlenen[mod][m[1]] = mod === 'none' ? m[2].split(' · ').map(p => p.replace(/^Mc [\d.]+ → /, '')) : (q => [q[1], q[2]])(m[2].match(/^Mc_Mw ([\d.]+) → (.*)$/));
}
let gecti = 0, kaldi = 0;
for (const [md, tablo] of Object.entries(BEKLENEN)) for (const [aralik, bek] of Object.entries(tablo)) {
  const g = gozlenen[md][aralik], ok = !!g && JSON.stringify(g) === JSON.stringify(bek);
  ok ? gecti++ : kaldi++;
  console.log(`${ok ? '  ok ' : '  !! '} ${md} ${aralik}: ${ok ? bek.join(' · ') : `beklenen ${bek.join(' · ')} | gözlenen ${g ? g.join(' · ') : 'satır yok'}`}`);
}
console.log(`\nPASS ${gecti} FAIL ${kaldi}`);
process.exit(kaldi ? 1 : 0);
