// Poster başlığında ana şokun yer adı — regresyon (CI dışı, elle; 2026-11-30). KOK/ref (origin/main) ve KOK/F (bu dal) :PORT'tan sunulur.
// (1) posterAnaSokAdi birim durumları (yalnız F); (2) gerçek EMSC/ISC Adıyaman katalogu (ana şok M7,8, 2023-02-06, place "CENTRAL TURKEY")
// ile TR ve EN poster: başlık ve Giriş'teki yer adı; hesaplar ref ile aynı; (3) "Bölge adı" elle girilmişken de Türkçe ad (tablo her zaman yüklenir).
// 2026-12-12 (#45 entegrasyonu): F'de ana şok yalnız kullanıcı seçimiyle belirlenir; F'de M7,8 elle seçilir (posterMsSel + posterMsChange).
// Seçimsiz F posteri de üretilir: deprem başlığı olmamalı, hesaplar aynı kalmalı. ref = güncel ana dal (otomatik ana şok).
// Denetimler sonda GEÇTİ/KALDI olarak yazılır; çıkış kodu 1 = en az biri KALDI.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LB = process.env.LB, SP = process.env.SP, PORT = +(process.env.PORT || 8788), ROOT = path.join(__dirname, '..', '..');
const iso = t => (/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z');
const ADI = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/gk74_ctx_adiyaman_catalog.json'), 'utf8')).events.map(e => ({ ...e, time: iso(e.time) }));
async function sayfa(b, s) { const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.js/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.js' })); await ctx.route(/leaflet@1\.9\.4\/dist\/leaflet\.css/, r => r.fulfill({ path: LB + '/leaflet-1.9.4/dist/leaflet.css' }));
  await ctx.route(/leaflet-heat\.js/, r => r.fulfill({ path: LB + '/leaflet.heat-0.2.0/dist/leaflet-heat.js' })); await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && !/leaflet/.test(u.href), r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${PORT}/${s}/index.html`);
  await p.waitForFunction(() => typeof map !== 'undefined' && map && typeof fetchRegionEvents === 'function'); await p.waitForTimeout(2000);
  const la = ADI.map(e => e.lat), lo = ADI.map(e => e.lon), bb = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  await p.evaluate(({ ev, bb }) => { events = ev.map(e => ({ ...e, time: new Date(e.time) })); historicalMode = true; liveEvents = []; histSelWindow = { start: new Date('1900-01-01T00:00:00Z'), end: new Date('2026-12-31T00:00:00Z'), contiguous: true };
    regionIsCircle = false; regionIsPolygon = false; const bnd = L.latLngBounds([bb[0] - 0.01, bb[2] - 0.01], [bb[1] + 0.01, bb[3] + 0.01]); regionRect = L.rectangle(bnd).addTo(map); return fetchRegionEvents(bnd); }, { ev: ADI, bb });
  await p.evaluate(() => { if (!showTimeMag) toggleTimeMag(); }); await p.waitForFunction(() => document.querySelector('#tmSvg circle') && window.lastBenioff, null, { timeout: 90000 }); await p.waitForTimeout(1200);
  return { ctx, p, errs }; }
async function anaSokSec(p, sec) { const var_ = await p.evaluate(sec => { if (typeof posterMsFill !== 'function') return false; posterMsFill();
    const el = document.getElementById('posterMsSel'), C = posterMsCands(); el.value = sec && C.length ? `${+C[0].time}|${C[0].mw ?? C[0].mag}` : ''; posterMsChange(); return true; }, sec);
  if (var_) await p.waitForTimeout(1500); return var_; }
async function poster(p, dil, bolge, ad) { await p.evaluate(({ dil, bolge }) => { document.getElementById('posterLang').value = dil; document.getElementById('posterRegion').value = bolge || ''; }, { dil, bolge });
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.evaluate(() => exportPosterAGU(1, null))]); if (ad) await dl.saveAs(path.join(SP, ad + '.png'));
  return p.evaluate(() => { const hsh = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16) + ':' + s.length; };
    return { baslik: window.__posterBaslik || null, hesap: { ser: hsh(JSON.stringify((lastBts.ser || lastBts.series).map(q => [q.t, q.b]))), gr: JSON.stringify(lastGrSimple), ben: lastBenioff.total, mt: hsh(document.getElementById('tmSvg').innerHTML) } }; }); }
(async () => { const b = await chromium.launch(), OUT = {};
  for (const s of ['ref', 'F']) { const { ctx, p, errs } = await sayfa(b, s); const R = OUT[s] = {};
    if (s === 'F') R.birim = await p.evaluate(async () => { await pbFeYukle(); const C = ['CENTRAL TURKEY', 'SOUTHERN GREECE', 'EASTERN TURKEY', '5 km SW of Manhattan Beach, CA', '12.3 km NNE of Ridgecrest, CA', 'Malatya (Pütürge)', 'Pazarcık, Kahramanmaraş', 'Elbistan (Kahramanmaraş)', '', 'SOME UNLISTED REGION'];
      return C.map(c => [c, posterAnaSokAdi(c, false), posterAnaSokAdi(c, true)]); });
    R.secim = await anaSokSec(p, true);
    R.tr = await poster(p, 'tr', '', s + '_tr'); R.en = await poster(p, 'en', '', s + '_en'); R.tr_bolge_elle = await poster(p, 'tr', 'Adıyaman–Malatya');
    if (R.secim) { await anaSokSec(p, false); R.tr_secimsiz = await poster(p, 'tr', ''); R.en_secimsiz = await poster(p, 'en', ''); }
    R.hata = errs; await ctx.close(); console.log(s, 'tamam'); }
  const F = OUT.F, ref = OUT.ref, D = [], d = (ad, ok, ayr) => D.push([ad, !!ok, ok ? '' : JSON.stringify(ayr)]);
  d('T1_F_TR_baslik_Orta_Turkiye', F.tr.baslik && F.tr.baslik.startsWith('M7,8 Orta Türkiye Depremi (6 Şubat 2023)'), F.tr.baslik);
  d('T2_F_EN_baslik_Central_Turkey', F.en.baslik && /M7\.8 Central Turkey Earthquake \(6 February 2023\)/.test(F.en.baslik), F.en.baslik);
  d('T3_F_bolge_elle_TR_baslik', F.tr_bolge_elle.baslik && F.tr_bolge_elle.baslik.startsWith('M7,8 Orta Türkiye Depremi'), F.tr_bolge_elle.baslik);
  d('T4_F_baslik_ref_ile_ayni', F.tr.baslik === ref.tr.baslik && F.en.baslik === ref.en.baslik, [F.tr.baslik, ref.tr.baslik, F.en.baslik, ref.en.baslik]);
  d('T5_F_secimsiz_deprem_basligi_yok', F.tr_secimsiz && !/Depremi|Öncesi/.test(F.tr_secimsiz.baslik || '') && !/Earthquake|before the/.test(F.en_secimsiz.baslik || ''), F.tr_secimsiz && [F.tr_secimsiz.baslik, F.en_secimsiz.baslik]);
  const num = h => ({ ser: h.ser, gr: h.gr, ben: h.ben });
  d('H1_hesap_F_ref_ayni', JSON.stringify(num(F.tr.hesap)) === JSON.stringify(num(ref.tr.hesap)), [num(F.tr.hesap), num(ref.tr.hesap)]);
  d('H2_hesap_secimli_secimsiz_ayni', F.tr_secimsiz && JSON.stringify(num(F.tr_secimsiz.hesap)) === JSON.stringify(num(F.tr.hesap)), F.tr_secimsiz && [num(F.tr_secimsiz.hesap), num(F.tr.hesap)]);
  d('B1_birim_FE_cevirisi', JSON.stringify(F.birim.slice(0, 3)) === JSON.stringify([['CENTRAL TURKEY', 'Orta Türkiye', 'Central Turkey'], ['SOUTHERN GREECE', 'Güney Yunanistan', 'Southern Greece'], ['EASTERN TURKEY', 'Doğu Türkiye', 'Eastern Turkey']]), F.birim.slice(0, 3));
  d('E1_sayfa_hatasi_yok', !F.hata.length && !ref.hata.length, [F.hata, ref.hata]);
  OUT.denetimler = D; fs.writeFileSync(path.join(SP, 'poster_anasok_adi_rapor.json'), JSON.stringify(OUT, null, 1));
  let h = 0; for (const [ad, ok, ayr] of D) { console.log(`${ok ? 'GEÇTİ' : 'KALDI'}  ${ad}${ayr ? '  ' + ayr.slice(0, 300) : ''}`); h += !ok; }
  console.log(`${D.length - h}/${D.length} geçti`); await b.close(); process.exit(h ? 1 : 0); })();
