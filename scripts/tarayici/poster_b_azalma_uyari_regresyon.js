// Poster ana mesajı — uzun süreli b AZALMASI uyarısı regresyonu (#43, 2026-12-12; CI dışı, elle).
// KOK/ref (#43 öncesi ana dal, 76f92da) ve KOK/F (bu dal) :PORT'tan sunulur. Ağ gerekmez; yerel Leaflet kopyası (LB).
//
// Yapay kataloglar (tohumlu, belirlenimci; G–R örneklemesi M = Mmin − log10(U)/b, 0.1 kutu):
//   azalma : ilk yarı b = B1, ikinci yarı b = B2 < B1  → ana şok öncesi ilk ↔ son b(t) penceresi anlamlı AZALMA
//   sabit  : tüm dönem b = 1.0                          → anlamlı değişim yok (normal durum)
//   artis  : ilk yarı b = B2, ikinci yarı b = B1        → anlamlı ARTIŞ (karşı durum)
// Her katalogda ana şok M6.8 (2020-06-15) ve birkaç artçı.
//
// Denetimler (kullanıcı koşulları 1–5):
//   A1 F/azalma: ana mesajda "öncül deprem göstergesi olarak yorumlanmamalıdır" (TR) ve
//      "not to be interpreted as an earthquake precursor" (EN) VAR; eski "…azaldı" ifadesi YOK.
//   A2 ref/azalma: eski ifade ("b-değeri %95 belirsizliği aşacak biçimde azaldı") VAR — test koşulu gerçekten tetikliyor.
//   N1 F/sabit ve F/artis: uyarı YOK; ana mesaj ref ile birebir aynı (normal durumda metin değişmedi).
//   H1 Her katalogda hesaplar ref ile birebir aynı: b(t) serisi, G–R (b, Mc, n), Benioff toplamı, zaman–büyüklük grafiği.
//   Q1 Uyarının üretildiği koşul: PRE.sig === true && !PRE.up (ilk ↔ son pencere b'si; bCiDiffSig) — sayfadaki
//      bCiDiffSig ile ilk ve son ana şok öncesi pencereden yeniden doğrulanır; artis/sabit için koşul yanlış.
// Ana mesaj, poster tuvaline yazılan metinden okunur (CanvasRenderingContext2D.fillText kaydı); index.html'e dokunulmaz.
// 2026-12-12 (#45 entegrasyonu): F'de ana şok yalnız KULLANICI SEÇİMİYLE belirlenir. Bu yüzden F'de poster iki kez üretilir:
//   seçimli (en büyük olay elle seçilir; posterMsSel + posterMsChange) ve seçimsiz. ref'te seçim arayüzü yoktur (otomatik ana şok).
//   S1 seçimsiz F: "M6,8 öncesi" değerlendirmesi ve uyarı YOK (yanlışlıkla deprem öncesi yorumu yapılmaz).
//   S2 hesaplar seçimli = seçimsiz = ref (ana şok seçimi hesap değiştirmez).
//   N1 (değişti): F'nin normal durumdaki mesajı poster motorundan gelir; ref ile metin eşitliği yerine yön doğruluğu denetlenir
//      (sabit: değişim yok; artis: artış) ve uyarı/azalma ifadesi bulunmaz.
// Kullanım: KOK altında ref/ ve F/ çalışma kopyaları; (cd KOK && python3 -m http.server PORT);
//           LB=/tmp/lb SP=/tmp/sp PORT=8788 node scripts/tarayici/poster_b_azalma_uyari_regresyon.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP || '.', PORT = +(process.env.PORT || 8788);
const B1 = 1.2, B2 = 0.8, N_YARI = 700;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function katalog(tur, seed) {
  const r = rng(seed), ev = [], t0 = Date.parse('2005-01-01T00:00:00Z'), tm = Date.parse('2012-12-31T00:00:00Z'), tA = Date.parse('2020-06-15T08:00:00Z');
  const bOf = yari => tur === 'sabit' ? 1.0 : tur === 'azalma' ? (yari ? B2 : B1) : (yari ? B1 : B2);
  const ekle = (t, m, i) => ev.push({ id: `${tur}_${i}`, time: new Date(t).toISOString(), lat: 38.0 + 0.5 * r(), lon: 38.0 + 0.5 * r(), dep: 10, mag: m, mtype: 'ml', place: 'TEST AREA', src: 'EMSC' });
  for (let k = 0; k < 2 * N_YARI; k++) {
    const yari = k >= N_YARI ? 1 : 0, t = yari ? tm + r() * (tA - 864e5 - tm) : t0 + r() * (tm - t0);
    const m = Math.round((1.95 - Math.log10(1 - r()) / bOf(yari)) * 10) / 10;
    ekle(t, Math.min(m, 6.0), k);
  }
  ev.push({ id: `${tur}_ana`, time: new Date(tA).toISOString(), lat: 38.25, lon: 38.25, dep: 12, mag: 6.8, mtype: 'mw', place: 'CENTRAL TURKEY', src: 'EMSC' });
  for (let k = 0; k < 40; k++) ekle(tA + 3600e3 * (1 + 40 * r()), Math.round((2.0 + 1.5 * r()) * 10) / 10, `a${k}`);
  return ev.sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}

async function sayfa(b, s, ev) {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true, locale: 'tr-TR' });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' }));
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' }));
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {   // tuvale yazılan her metni kaydet (yalnız gözlem; çizim değişmez)
    window.__metin = []; const f0 = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { try { window.__metin.push(String(s)); } catch (_) {} return f0.call(this, s, ...a); };
  });
  await p.goto(`http://localhost:${PORT}/${s}/index.html`);
  await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(1500);
  await p.evaluate(({ ev }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = [];
    histSelWindow = { start: new Date('2004-01-01T00:00:00Z'), end: new Date('2021-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([37.98, 37.98], [38.52, 38.52]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev });
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); });
  await p.waitForFunction(() => document.querySelector('#tmSvg circle') && window.lastBenioff && typeof lastBts !== 'undefined' && lastBts, null, { timeout: 120000 }); await p.waitForTimeout(1200);
  return { ctx, p, errs };
}

async function anaSokSec(p, sec) {   // F: en büyük olayı ana şok olarak seç (sec=true) ya da seçimi kaldır; ref'te işlev yoktur
  const var_ = await p.evaluate(sec => { if (typeof posterMsFill !== 'function') return false; posterMsFill();
    const el = document.getElementById('posterMsSel'), C = posterMsCands(); el.value = sec && C.length ? `${+C[0].time}|${C[0].mw ?? C[0].mag}` : ''; posterMsChange(); return true; }, sec);
  if (var_) await p.waitForTimeout(1500); return var_;
}
async function poster(p, dil) {
  await p.evaluate(dil => { document.getElementById('posterLang').value = dil; document.getElementById('posterRegion').value = '';
    const m = document.getElementById('posterMessage'); if (m) m.value = ''; window.__metin = []; }, dil);
  await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.evaluate(() => exportPosterAGU(1, null))]);
  return p.evaluate(() => {
    const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
    const ser = (lastBts.ser || lastBts.series);
    const tA = Math.max(...events.map(e => e.mag)) === 6.8 ? events.find(e => e.mag === 6.8).time.getTime() : null;
    const pre = ser.filter(q => (q.t1 ?? q.t) < tA && Number.isFinite(q.b) && !q.inc);
    const kos = pre.length >= 3 ? { sig: bCiDiffSig(pre[pre.length - 1], pre[0]), up: pre[pre.length - 1].b > pre[0].b, bIlk: pre[0].b, bSon: pre[pre.length - 1].b, nPen: pre.length } : null;
    return { metin: window.__metin.join(' ').replace(/\s+/g, ' '), kosul: kos,
      hesap: { ser: hsh(JSON.stringify(ser.map(q => [q.t, q.b]))), gr: JSON.stringify(lastGrSimple), ben: lastBenioff.total, mt: hsh(document.getElementById('tmSvg').innerHTML) } };
  });
}

const UYARI_TR = 'öncül deprem göstergesi olarak yorumlanmamalıdır', UYARI_EN = 'not to be interpreted as an earthquake precursor';
const ESKI_TR = 'b-değeri %95 belirsizliği aşacak biçimde azaldı', ARTIS_TR = 'b-değeri %95 belirsizliği aşacak biçimde arttı (azalma yok)', YOK_TR = '%95 belirsizliği aşan b-değeri değişimi yok';
// Ana mesaj cümlesi: "M6,8 öncesi…" / "Before the M6.8…" ile başlayıp ilk noktaya kadar
// F (poster motoru): ana mesaj, Sonuçlar/Results kutusunun ilk cümlesidir ("Sonuçlar … ▪"). Aynı ifade, ayrı bir uyarı olan
// "Zamansal pencere … öncül deprem göstergesi olarak yorumlanmamalıdır" maddesinde de geçebilir; bu yüzden uyarı ana mesajda aranır.
const sonucMesaj = m => { const r = m.match(/(?:Sonuçlar|Results) (.*?)(?= ▪|$)/); return r ? r[1].trim() : null; };
const anaMesaj = m => { const r = m.match(/(M6,8 (?:ana şoku )?öncesi[^.]*\.|(?:In the period before|Before|A [^.]*? before|No [^.]*? before) the M6\.8[^.]*\.)/); return r ? r[1] : null; };

(async () => {
  const b = await chromium.launch(), OUT = { parametreler: { B1, B2, N_YARI } }, D = [];
  const KAT = { azalma: katalog('azalma', 43), sabit: katalog('sabit', 4343), artis: katalog('artis', 434343) };
  for (const k of Object.keys(KAT)) for (const s of ['ref', 'F']) {
    const { ctx, p, errs } = await sayfa(b, s, KAT[k]);
    const secimVar = await anaSokSec(p, true);
    const tr = await poster(p, 'tr'), en = await poster(p, 'en');
    OUT[`${s}/${k}`] = { tr_mesaj: anaMesaj(tr.metin), en_mesaj: anaMesaj(en.metin), kosul: tr.kosul, hesap: tr.hesap, hata: errs,
      tr_uyari: tr.metin.includes(UYARI_TR), en_uyari: en.metin.includes(UYARI_EN), tr_eski: tr.metin.includes(ESKI_TR), secimVar, tr_metin: tr.metin,
      tr_sonuc: sonucMesaj(tr.metin), en_sonuc: sonucMesaj(en.metin) };
    if (secimVar) { await anaSokSec(p, false); const tr0 = await poster(p, 'tr'), en0 = await poster(p, 'en');
      OUT[`${s}/${k}/secimsiz`] = { tr_mesaj: anaMesaj(tr0.metin), en_mesaj: anaMesaj(en0.metin), hesap: tr0.hesap,
        tr_uyari: tr0.metin.includes(UYARI_TR), en_uyari: en0.metin.includes(UYARI_EN), tr_sonuc: sonucMesaj(tr0.metin), en_sonuc: sonucMesaj(en0.metin), tr_metin: tr0.metin,
        oncesi: /Öncesi Sismisite|Ana şok öncesi b\(t\)|M6,8 öncesi/.test(tr0.metin) || /before the M6\.8|Pre-mainshock b\(t\)/.test(en0.metin) }; }
    await ctx.close(); console.log(s, k, 'tamam');
  }
  const o = OUT, d = (ad, ok, ayr) => D.push([ad, !!ok, ok ? '' : JSON.stringify(ayr)]);
  d('A1_F_azalma_uyari_TR', (o['F/azalma'].tr_sonuc || '').includes(UYARI_TR), o['F/azalma'].tr_sonuc);
  d('A1_F_azalma_uyari_EN', (o['F/azalma'].en_sonuc || '').includes(UYARI_EN), o['F/azalma'].en_sonuc);
  d('A1_F_azalma_eski_ifade_yok', !o['F/azalma'].tr_eski, o['F/azalma'].tr_mesaj);
  d('A2_ref_azalma_eski_ifade_var', o['ref/azalma'].tr_eski && !o['ref/azalma'].tr_uyari, o['ref/azalma'].tr_mesaj);
  for (const k of ['sabit', 'artis']) {
    const v = o[`F/${k}`];
    d(`N1_F_${k}_ana_mesajda_uyari_yok`, v.tr_sonuc && v.en_sonuc && !v.tr_sonuc.includes(UYARI_TR) && !v.en_sonuc.includes(UYARI_EN), [v.tr_sonuc, v.en_sonuc]);
    d(`N1_F_${k}_ana_mesajda_azalma_yok`, !/azalma|azaldı|decrease/i.test((v.tr_sonuc || '') + (v.en_sonuc || '')), [v.tr_sonuc, v.en_sonuc]);
  }
  d('N1_sabit_sonuc_degisim_yok', /Ana şok öncesi b\(t\): [^▪]*%95 belirsizliği aşan değişim yok/.test(o['F/sabit'].tr_metin), (o['F/sabit'].tr_metin.match(/Ana şok öncesi b\(t\):[^▪]*/) || [])[0]);
  d('N1_artis_sonuc_artis', /Ana şok öncesi b\(t\): [^▪]*döneminde artış/.test(o['F/artis'].tr_metin), (o['F/artis'].tr_metin.match(/Ana şok öncesi b\(t\):[^▪]*/) || [])[0]);
  for (const k of Object.keys(KAT)) {
    const s0 = o[`F/${k}/secimsiz`];
    d(`S1_${k}_secimsiz_oncesi_yorumu_yok`, s0 && !s0.oncesi && s0.tr_sonuc && !s0.tr_sonuc.includes(UYARI_TR) && !/öncesi/.test(s0.tr_sonuc), s0 && [s0.tr_sonuc, s0.en_sonuc]);
    d(`S2_${k}_hesap_secimli_secimsiz_ayni`, s0 && JSON.stringify(s0.hesap) === JSON.stringify(o[`F/${k}`].hesap), s0 && [s0.hesap, o[`F/${k}`].hesap]);
  }
  // S3 (2026-12-12): harita yıldızı, alt yazısı ve lejantı seçimle tutarlı — seçimliyse "ana şok", seçimsizse "en büyük olay"
  for (const k of Object.keys(KAT)) {
    const v = o[`F/${k}`], s0 = o[`F/${k}/secimsiz`];
    d(`S3_${k}_secimli_alt_yazi_ana_sok`, /Yıldız: ana şok \(M6,8/.test(v.tr_metin) && !/Yıldız: en büyük olay/.test(v.tr_metin), (v.tr_metin.match(/Yıldız: [^)]*\)/) || [])[0]);
    d(`S3_${k}_secimsiz_alt_yazi_en_buyuk_olay`, s0 && /Yıldız: en büyük olay \(M6,8/.test(s0.tr_metin) && !/Yıldız: ana şok/.test(s0.tr_metin), s0 && (s0.tr_metin.match(/Yıldız: [^)]*\)/) || [])[0]);
  }
  d('S0_F_secim_arayuzu_var', Object.keys(KAT).every(k => o[`F/${k}`].secimVar), Object.keys(KAT).map(k => o[`F/${k}`].secimVar));
  for (const k of Object.keys(KAT)) d(`H1_${k}_hesaplar_ref_ile_ayni`, JSON.stringify(o[`F/${k}`].hesap) === JSON.stringify(o[`ref/${k}`].hesap), [o[`F/${k}`].hesap, o[`ref/${k}`].hesap]);
  d('Q1_azalma_kosulu_dogru', o['F/azalma'].kosul && o['F/azalma'].kosul.sig === true && o['F/azalma'].kosul.up === false, o['F/azalma'].kosul);
  d('Q1_artis_kosulu_yanlis', o['F/artis'].kosul && !(o['F/artis'].kosul.sig === true && !o['F/artis'].kosul.up), o['F/artis'].kosul);
  d('Q1_sabit_kosulu_yanlis', o['F/sabit'].kosul && o['F/sabit'].kosul.sig !== true, o['F/sabit'].kosul);
  d('E1_sayfa_hatasi_yok', Object.values(o).every(v => !v.hata || !v.hata.length), Object.fromEntries(Object.entries(o).filter(([, v]) => v.hata && v.hata.length).map(([k, v]) => [k, v.hata])));
  OUT.denetimler = D; fs.writeFileSync(path.join(SP, 'poster_b_azalma_uyari_rapor.json'), JSON.stringify(OUT, null, 1));
  let h = 0; for (const [ad, ok, ayr] of D) { console.log(`${ok ? 'GEÇTİ' : 'KALDI'}  ${ad}${ayr ? '  ' + ayr.slice(0, 300) : ''}`); h += !ok; }
  console.log(`${D.length - h}/${D.length} geçti`); await b.close(); process.exit(h ? 1 : 0);
})();
