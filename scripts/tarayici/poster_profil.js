// Poster yerleşim profilleri — tarayıcı testi ve PDF/PNG üretimi (CI dışı, elle; 2026-11-29). Depo kökü http://localhost:8772'de sunulur.
// Kullanım: SP=<çıktı klasörü> node scripts/tarayici/poster_profil.js     (pdftoppm ve pdftotext gerekir)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'); const SP = process.env.SP;
const IS = [['SSA-2025', 'tr'], ['AGU-2023', 'tr'], ['SSA-2025', 'en'], ['AGU-2023', 'en'], ['AGU-2026', 'tr'],
  ['OZEL', 'tr', 'g=120&y=90&birim=cm&yon=yatay&kenar=2', 'ozel_120x90cm_yatay'], ['OZEL', 'tr', 'g=84.1&y=118.9&birim=cm&yon=dikey&kenar=2', 'ozel_A0_dikey'],
  ['OZEL', 'tr', 'g=900&y=600&birim=mm&yon=yatay&kenar=15', 'ozel_90x60cm_kucuk'], ['OZEL', 'en', 'g=48&y=36&birim=in&yon=yatay&kenar=1', 'ozel_48x36in_en']];
(async () => { const b = await chromium.launch(), OUT = {};
  for (const [prof, dil, ek, adx] of IS) { const ad = adx || `${prof}_${dil}`;
    const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:8772/lab/poster-yerlesim/poster.html?profil=${prof}&dil=${dil}${ek ? '&' + ek : ''}`);
    await p.waitForFunction(() => window.__rapor && window.__rapor.tamam, null, { timeout: 60000 });
    const R = await p.evaluate(() => { const r = { ...window.__rapor }; if (r.yerlesim) r.yerlesim = { ok: r.yerlesim.ok, neden: r.yerlesim.neden, tuval: r.yerlesim.tuval, uyarilar: r.yerlesim.rapor && r.yerlesim.rapor.uyarilar, alternatifler: r.yerlesim.alternatifler, kutuSayisi: r.yerlesim.kutular && r.yerlesim.kutular.length }; return r; });
    R.hatalar = errs.filter(e => !/profil_olcusu_yok/.test(e));
    if (R.profilBilgi && R.yerlesim && R.yerlesim.ok && !R.sinirAsildi) {
      const pdf = path.join(SP, ad + '.pdf'); await p.pdf({ path: pdf, width: R.profilBilgi.genislik_mm + 'mm', height: R.profilBilgi.yukseklik_mm + 'mm', printBackground: true, preferCSSPageSize: true });
      const info = execFileSync('pdfinfo', [pdf]).toString(); R.pdf = { sayfa: +(info.match(/Pages:\s+(\d+)/) || [])[1], boyutPt: (info.match(/Page size:\s+([^\n]+)/) || [])[1] };
      execFileSync('pdftoppm', ['-png', '-r', '14', '-singlefile', pdf, path.join(SP, ad + '_onizleme')]);
      execFileSync('pdftoppm', ['-png', '-r', '150', '-singlefile', '-x', '0', '-y', '0', '-W', '2400', '-H', '1500', pdf, path.join(SP, ad + '_150dpi_kesit')]);
      R.pdfMetin = execFileSync('pdftotext', ['-layout', pdf, '-']).toString().replace(/\s+/g, ' ');
    } else await p.screenshot({ path: path.join(SP, ad + '_ret.png') });
    OUT[ad] = R; }
  fs.writeFileSync(path.join(SP, 'profil_rapor.json'), JSON.stringify(OUT, null, 1)); await b.close(); })();
