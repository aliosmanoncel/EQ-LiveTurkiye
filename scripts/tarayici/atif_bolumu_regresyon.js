// Tarayıcı regresyon testi — Bilimsel atıf, DOI ve yazılım lisansı bölümü (2026-12-07).
// Denetimler (her biri başarısızsa çıkış kodu 1):
//  C1 Alt çubukta "📑 Atıf · DOI · Lisans" bağlantısı görünür: masaüstü 1366 ve mobil 390/360 (mobilde kaydırmadan, ekran içinde).
//  C2 Bağlantı pencereyi açar; pencerede beş bölüm var: Concept DOI ve Version DOI (doğru doi.org bağlantılarıyla), GitHub,
//     APA 7 metni (beklenen metinle birebir), "Hangi DOI" tablosu, MIT ve veri lisansı uyarısı, kaynak kodu ve teknik rapor bağlantısı.
//  C3 "APA 7 atfını kopyala" panoya beklenen metni yazar.
//  C4 Esc ile kapanır; adres sonunda #atif ile sayfa açılınca pencere açık gelir; kapatınca #atif adresten silinir.
//  L1 TR/EN düğmesi: EN seçilince başlıklar, kopyala düğmesi ve alt çubuk bağlantısı İngilizce; APA metni iki dilde AYNI;
//     seçim hatırlanır; #cite adresi pencereyi İngilizce açar. L2 Varsayılan dil tarayıcı diline göre: tr → TR, diğerleri → EN.
//  C5 Harita ve araçlar etkilenmez: pencere açılıp kapandıktan sonra katman aç/kapa çalışır, harita merkezi ve yakınlaştırma
//     değişmez, durum satırı (statusTxt) pencereden etkilenmez.
//  E  Sayfa hatası yok.
// Ağ gerekmez. Ortam: LB, SP, PORT (bkz. turkiye_entegrasyon_regresyon.js).
// Kullanım: LB=/tmp/lb SP=/tmp/sp PORT=8773 node scripts/tarayici/atif_bolumu_regresyon.js
const { chromium } = require('playwright');
const LB = process.env.LB, SP = process.env.SP || '.', PORT = process.env.PORT || '8773';
const APA = 'Öncel, A. O. (2026). EQ-LiveTürkiye: canlı sismisite haritası ve AFAD–EMSC ham katalog arşivi [EQ-LiveTürkiye: Live seismicity map and archive of raw AFAD–EMSC earthquake catalogues] (Version 1.0.0) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24947011';
const sonuc = {}, hatalar = [], bekle = ms => new Promise(r => setTimeout(r, ms));
const dogrula = (ad, kosul, ayrinti) => { sonuc[ad] = kosul ? 'GEÇTİ' : 'KALDI'; if (!kosul) hatalar.push(ad + ': ' + JSON.stringify(ayrinti)); };
(async () => {
  const b = await chromium.launch(); const tumErr = [];
  const sayfa = async (w, h, ek = '', locale = 'tr-TR') => {
    const ctx = await b.newContext({ locale, viewport: { width: w, height: h }, serviceWorkers: 'block', isMobile: w < 600, hasTouch: w < 600, permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    if (ctx.routeWebSocket) await ctx.routeWebSocket(/./, ws => ws.close());
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js', contentType: 'application/javascript' }));
    await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css', contentType: 'text/css' }));
    await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js', contentType: 'application/javascript' }));
    await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
    await p.goto(`http://localhost:${PORT}/index.html${ek}`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => typeof map !== 'undefined' && typeof toggleLayer === 'function', null, { timeout: 60000 }); await bekle(1500);
    return { p, ctx, errs }; };
  const baglanti = p => p.evaluate(() => { const a = document.getElementById('citeLink'); if (!a) return null; const r = a.getBoundingClientRect();
    const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { metin: a.textContent.trim(), gorunur: r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, ustte: !!(ust && (ust === a || a.contains(ust))) }; });
  const acik = p => p.evaluate(() => document.getElementById('citeDlg').open);
  for (const [ad, w, h] of [['masaustu', 1366, 860], ['mobil390', 390, 844], ['mobil360', 360, 640]]) {
    const { p, ctx, errs } = await sayfa(w, h);
    const bg = await baglanti(p);
    dogrula(`C1_${ad}_baglanti_gorunur`, bg && bg.gorunur && bg.ustte && /Atıf · DOI · Lisans/.test(bg.metin), bg);
    const once = await p.evaluate(() => ({ merkez: map.getCenter().toString(), z: map.getZoom(), durum: document.getElementById('statusTxt').textContent }));
    await p.click('#citeLink'); await bekle(300);
    const icerik = await p.evaluate(() => { const d = document.getElementById('citeDlg'); return {
      acik: d.open, baslik: d.querySelector('h2').textContent, metin: d.innerText,
      concept: document.getElementById('citeConcept').href, version: document.getElementById('citeVersion').href,
      apa: document.getElementById('citeApa').textContent.replace(/\s+/g, ' ').trim(),
      linkler: [...d.querySelectorAll('a')].map(a => a.href) }; });
    if (ad === 'masaustu') {
      dogrula('C2_bes_bolum', icerik.acik && icerik.baslik === 'Scientific Citation, DOI and Software License' &&
        icerik.concept === 'https://doi.org/10.5281/zenodo.24947010' && icerik.version === 'https://doi.org/10.5281/zenodo.24947011' &&
        icerik.apa === APA && ['1. Akademik kayıt', '2. Nasıl atıf verilir?', '3. Hangi DOI kullanılmalı?', '4. Yazılım lisansı', '5. Kaynak koduna ve belgelere erişim'].every(t => icerik.metin.includes(t)) &&
        /MIT License/.test(icerik.metin) && /ayrıca değerlendirilmelidir/.test(icerik.metin) && /Genel proje atfı/.test(icerik.metin) && /Belirli bir sürüme atıf/.test(icerik.metin) &&
        icerik.linkler.includes('https://github.com/aliosmanoncel/EQ-LiveTurkiye') && icerik.linkler.includes('https://aliosmanoncel.blogspot.com/p/eq-live-turkiye-technical-report.html') && icerik.linkler.some(u => /VERI_LISANSLARI\.md$/.test(u)), { ...icerik, metin: icerik.metin.slice(0, 200) });
      await p.click('#citeCopy'); await bekle(300);
      const pano = await p.evaluate(() => navigator.clipboard.readText()).catch(e => 'hata: ' + e.message);
      dogrula('C3_apa_kopyala', pano === APA, pano);
    }
    await p.screenshot({ path: `${SP}/ATIF-${ad}-pencere.png` });
    await p.keyboard.press('Escape'); await bekle(300);
    const kapandi = !(await acik(p));
    await p.evaluate(() => { toggleLayer('risk'); }); await bekle(500);
    const sonra = await p.evaluate(() => ({ merkez: map.getCenter().toString(), z: map.getZoom(), durum: document.getElementById('statusTxt').textContent, risk: !!(riskLayer && map.hasLayer(riskLayer)) }));
    dogrula(`C5_${ad}_harita_etkilenmez`, kapandi && sonra.risk && sonra.merkez === once.merkez && sonra.z === once.z && !/Atıf|DOI/.test(sonra.durum), { once, sonra, kapandi });
    tumErr.push(...errs.map(e => ad + ': ' + e)); await ctx.close();
  }
  // L1 — TR/EN
  { const { p, ctx, errs } = await sayfa(1366, 860);
    await p.click('#citeLink'); await bekle(200);
    const tr = await p.evaluate(() => ({ h3: [...document.querySelectorAll('#citeDlg h3')].map(h => h.innerText.trim())[0], apa: document.getElementById('citeApa').textContent.replace(/\s+/g, ' ').trim() }));
    await p.click('.citeLang[data-lang="en"]'); await bekle(200);
    const en = await p.evaluate(() => ({ h3: [...document.querySelectorAll('#citeDlg h3')].map(h => h.innerText.trim()), kopya: document.getElementById('citeCopy').innerText.trim(), link: document.getElementById('citeLink').textContent,
      apa: document.getElementById('citeApa').textContent.replace(/\s+/g, ' ').trim(), lang: document.getElementById('citeDlg').getAttribute('lang'),
      gizliTr: [...document.querySelectorAll('#citeDlg [data-l="tr"]')].every(e => e.offsetParent === null) }));
    await p.screenshot({ path: `${SP}/ATIF-masaustu-EN.png` });
    await p.keyboard.press('Escape'); await p.reload(); await bekle(2000);
    const hatir = await p.evaluate(() => document.getElementById('citeLink').textContent);
    await p.evaluate(() => { localStorage.setItem('eqliveCiteLang', 'tr'); }); await p.goto(`http://localhost:${PORT}/index.html#cite`); await bekle(2000);
    const cite = await p.evaluate(() => ({ acik: document.getElementById('citeDlg').open, lang: document.getElementById('citeDlg').getAttribute('lang') }));
    dogrula('L1_tr_en_dugmesi', tr.h3 === '1. Akademik kayıt' && en.h3[0] === '1. Academic record' && en.h3[4] === '5. Access to source code and documentation' && en.kopya === '📋 Copy APA 7 citation' &&
      en.link === '📑 Cite · DOI · License' && en.apa === APA && tr.apa === APA && en.lang === 'en' && en.gizliTr && hatir === '📑 Cite · DOI · License' && cite.acik && cite.lang === 'en',
      { tr, en, hatir, cite }); tumErr.push(...errs); await ctx.close(); }
  // L2 — dili İngilizce olan tarayıcıda varsayılan EN
  { const { p, ctx, errs } = await sayfa(1366, 860, '', 'en-US');
    const l2 = await p.evaluate(() => ({ link: document.getElementById('citeLink').textContent, lang: document.getElementById('citeDlg').getAttribute('lang') }));
    dogrula('L2_ingilizce_tarayici_varsayilan_EN', l2.link === '📑 Cite · DOI · License' && l2.lang === 'en', l2); tumErr.push(...errs); await ctx.close(); }
  // C4 — #atif ile açılış, kapatınca adres temizlenir
  { const { p, ctx, errs } = await sayfa(1366, 860, '#atif');
    const a = await acik(p); await p.click('#citeClose'); await bekle(200);
    const k = await p.evaluate(() => ({ acik: document.getElementById('citeDlg').open, hash: location.hash }));
    dogrula('C4_atif_adresi', a && !k.acik && k.hash === '', { a, k }); tumErr.push(...errs); await ctx.close(); }
  dogrula('E_sayfa_hatasi_yok', tumErr.length === 0, tumErr);
  await b.close();
  console.log(JSON.stringify({ sonuc, hatalar }, null, 1));
  process.exit(hatalar.length ? 1 : 0);
})();
