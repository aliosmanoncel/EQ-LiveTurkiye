// İzleme Aşama 4a (K3): Bölge Analizi'nin dondurulmuş EMSC referans dosyasını yükleme yolu. Ağ yok (fetch sahte), crypto.subtle
// yerine Node'un webcrypto'su. Kullanım (depo kökünde): node scripts/test_izleme_referans.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const KOK = path.join(__dirname, '..');
const src = fs.readFileSync(process.argv[2] || path.join(KOK, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, a) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const fn = ad => { const i = src.indexOf((src.includes('async function ' + ad + '(') ? 'async function ' : 'function ') + ad + '('); if (i < 0) return null;
  let d = 0; for (let j = src.indexOf('{', i); j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) return src.slice(i, j + 1); } };

const URL0 = 'https://www.seismicportal.eu/fdsnws/event/1/query?format=text&minlat=37.830&maxlat=38.581&minlon=37.610&maxlon=39.021&starttime=2025-12-22T00:00:00&endtime=2026-12-22T23:59:59&minmagnitude=0&limit=20000&orderby=time';
const SAT = ['1|2026-01-01T00:00:00.0Z|38.2|38.3|10|A|C|A|1|ml|1.2|A|TURKEY', '2|2026-01-02T00:00:00.0Z|38.3|38.4|5|A|C|A|2|ml|2.0|A|TURKEY'];
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const DOSYA = { surum: 1, preset: 'malatya-dafz-koridor', uretim: '2026-12-24T05:00:00Z', sorgu: { url: URL0 }, satir_sayisi: 2, poligon_ici: 2, sha256: sha(SAT.join('\n')), satirlar: SAT };

function ortam(cevap, E) {
  const ag = [];
  const ctx = { console, URL, URLSearchParams, JSON, Promise, Array, Object, String, Number, TextEncoder, ag,
    window: { crypto: crypto.webcrypto }, crypto: crypto.webcrypto,
    VAKA_SORGU: ['rlimit', 'rorder', 'rsource', 'rmagmin', 'rmagmax', 'rdepmin', 'rdepmax', 'rchunk', 'rfrom', 'rto', 'rcirc', 'rpoly'],
    fetchTimeout: (u, o) => { ag.push([u, o && o.cache]); return cevap instanceof Error ? Promise.reject(cevap) : Promise.resolve({ ok: cevap.status === 200, status: cevap.status, json: async () => JSON.parse(JSON.stringify(cevap.j)) }); } };
  ctx.window.eqPreset = E;
  vm.createContext(ctx);
  vm.runInContext('let regionReferansBellek = null;\n' + [fn('reproHex'), fn('reproSha256'), fn('regionReferansAday'), fn('regionReferansMetni')].join('\n') + '\nthis.f = { regionReferansAday, regionReferansMetni };', ctx);
  return ctx;
}
const E0 = () => ({ ad: 'malatya-dafz-koridor', referans: 'data/izleme/referans/malatya-dafz-koridor.json', olay: 2, hazir: true, kisaAdres: () => 'https://x/?preset=malatya-dafz-koridor' });
const kopya = d => JSON.parse(JSON.stringify(d));

(async () => {
  ok(['reproHex', 'reproSha256', 'regionReferansAday', 'regionReferansMetni'].every(fn), 'işlevler index.html içinde');

  // 1. Sağlam dosya: metin, satırlar değiştirilmeden geri verilir; önbellek atlanır
  let c = ortam({ status: 200, j: DOSYA }, E0()), r = await c.f.regionReferansMetni(URL0, E0());
  ok(r.metin === SAT.join('\n') && r.sha === DOSYA.sha256 && r.uretim === DOSYA.uretim, 'sağlam dosya: satırlar ve SHA-256 aynen', r.neden);
  ok(c.ag.length === 1 && c.ag[0][0] === 'data/izleme/referans/malatya-dafz-koridor.json' && c.ag[0][1] === 'no-cache', 'yalnız preset dosyası istenir, no-cache');

  r = await c.f.regionReferansMetni(URL0.replace('minmagnitude=0', 'minmagnitude=1'), E0());
  ok(r.metin === null && c.ag.length === 1, 'dosya oturumda bir kez indirilir; ayar değişince yeniden indirilmez, URL tutmadığı için kullanılmaz', c.ag.length);
  r = await c.f.regionReferansMetni(URL0, E0());
  ok(r.metin === SAT.join('\n') && c.ag.length === 1, 'belleğe alınan dosya yeniden kullanılır');

  // 2. Bozuk özet / değiştirilmiş satır
  let d = kopya(DOSYA); d.satirlar[1] = d.satirlar[1].replace('|2.0|', '|2.1|');
  r = await ortam({ status: 200, j: d }, E0()).f.regionReferansMetni(URL0, E0());
  ok(r.metin === null && /SHA-256/.test(r.neden.tr) && /SHA-256/.test(r.neden.en), 'satır değişmişse SHA-256 tutmaz → canlı sorgu', r);
  d = kopya(DOSYA); d.satir_sayisi = 3;
  r = await ortam({ status: 200, j: d }, E0()).f.regionReferansMetni(URL0, E0());
  ok(r.metin === null && /SHA-256/.test(r.neden.tr), 'satır sayısı tutmazsa reddedilir', r);

  // 3. Poligon içi sayı presetle tutmuyor
  d = kopya(DOSYA); d.poligon_ici = 3;
  r = await ortam({ status: 200, j: d }, E0()).f.regionReferansMetni(URL0, E0());
  ok(r.metin === null && /\(3\) presetle \(2\)/.test(r.neden.tr) && /\(3\) does not match the preset \(2\)/.test(r.neden.en), 'poligon içi sayı presetle tutmazsa → canlı sorgu', r);

  // 4. Dosya başka bir sorgu için üretilmiş
  r = await ortam({ status: 200, j: DOSYA }, E0()).f.regionReferansMetni(URL0.replace('minmagnitude=0', 'minmagnitude=1'), E0());
  ok(r.metin === null && /sorgusu bu sorguyla aynı değil/.test(r.neden.tr), 'URL birebir aynı değilse dosya kullanılmaz', r);

  // 5. Dosya yok / ağ hatası / biçim
  r = await ortam({ status: 404, j: null }, E0()).f.regionReferansMetni(URL0, E0());
  ok(r.metin === null && /henüz üretilmedi/.test(r.neden.tr) && /not been generated/.test(r.neden.en), '404: "henüz üretilmedi"', r);
  r = await ortam(new TypeError('Failed to fetch'), E0()).f.regionReferansMetni(URL0, E0());
  ok(r.metin === null && /okunamadı/.test(r.neden.tr), 'ağ hatası yakalanır', r);
  d = kopya(DOSYA); d.surum = 2;
  r = await ortam({ status: 200, j: d }, E0()).f.regionReferansMetni(URL0, E0());
  ok(r.metin === null && /biçimi tanınmıyor/.test(r.neden.tr), 'bilinmeyen sürüm reddedilir', r);
  const E1 = E0(); E1.olay = null; r = await ortam({ status: 200, j: DOSYA }, E1).f.regionReferansMetni(URL0, E1);
  ok(r.metin !== null, 'presette beklenen sayı yoksa yalnız özet ve sorgu denetlenir');

  // 6. Aday: preset _referans taşımalı; sorgu ayarı değişince dosya kullanılmaz
  const aday = E => ortam({ status: 200, j: DOSYA }, E).f.regionReferansAday();
  ok(aday(E0()) === true, 'değişmemiş preset: aday');
  ok(aday(Object.assign(E0(), { referans: null })) === false, '_referans yoksa aday değil');
  ok(aday(Object.assign(E0(), { ad: null })) === false, 'preset yoksa aday değil');
  ok(aday(Object.assign(E0(), { hazir: false, kisaAdres: () => { throw new Error('çağrılmamalı'); } })) === true, 'ilk açılışta (adres uzlaşmadan) aday');
  for (const k of ['rfrom', 'rto', 'rmagmin', 'rpoly', 'rchunk'])
    ok(aday(Object.assign(E0(), { kisaAdres: () => `https://x/?preset=malatya-dafz-koridor&${k}=1` })) === false, `${k} değişince canlı sorgu`);

  // 7. Statik: bağlantı noktaları
  ok(/regionReferans = null;\n\s+if \(provider === 'emsc' && regionReferansAday\(regionURL\(bounds, \{[^}]*\}\)\.search\)\)/.test(src) && /if \(!res\) res = await fetchTimeout\(url, \{\}, 10000\);/.test(src), 'fetchRegionEventsLive: dosya yoksa ya da reddedilirse aynı canlı sorgu');
  ok(/res = new Response\(ref\.metin, \{ status: 200/.test(src), 'dosya metni canlı yanıtla aynı ayrıştırma yolundan geçer (parseEMSCText)');
  ok(/E\.referans = typeof k\.referans === 'string' && \/\^data\\\/izleme\\\/referans\\\/\[a-z0-9-\]\+\\\.json\$\/\.test\(k\.referans\)/.test(src), 'E.referans yalnız depo içi data/izleme/referans/*.json');
  ok((src.match(/referans: j\._referans/g) || []).length === 2 && src.includes('referans: o.referans })'), '_referans preset yükleme yollarının hepsinde taşınır');
  ok(/function vakaOlay\(\)[\s\S]*?refNot\(\);\n\}/.test(src) && src.includes('Kaynak: dondurulmuş referans dosyası') && src.includes('Source: frozen reference file'), 'vaka kutusunda kaynak notu (TR/EN)');
  const iz = src.slice(src.indexOf('/* IZLEME-BASLA'), src.indexOf('/* IZLEME-BITIR */'));
  ok(!/regionReferans/.test(iz), 'İZLEME bloğu değişmedi (İ3)');

  // 8. Presetler
  const ix = JSON.parse(fs.readFileSync(path.join(KOK, 'presets', 'index.json'), 'utf8')).vakalar;
  for (const ad of ix) { const j = JSON.parse(fs.readFileSync(path.join(KOK, 'presets', ad + '.json'), 'utf8'));
    if (j._koridor && (j.rsource || 'emsc') === 'emsc' && j.rfrom && j.rto) ok(j._referans === `data/izleme/referans/${ad}.json` && Number.isInteger(j._olay_sayisi), `${ad}: _referans ve _olay_sayisi`);
    else ok(!('_referans' in j), `${ad}: EMSC koridor preseti değil, _referans yok`); }

  // 9. Depodaki referans dosyaları (varsa): özet, satır sayısı ve poligon içi sayı presetle tutar; sorgu presetin tarih penceresinde
  const RD = path.join(KOK, 'data', 'izleme', 'referans');
  const dosyalar = fs.existsSync(RD) ? fs.readdirSync(RD).filter(f => f.endsWith('.json')) : [];
  if (!dosyalar.length) console.log('bilgi: data/izleme/referans/ henüz yok (ilk üretim iş akışıyla PR olarak gelir)');
  for (const f of dosyalar) { const D = JSON.parse(fs.readFileSync(path.join(RD, f), 'utf8')), ad = f.slice(0, -5);
    const P = fs.existsSync(path.join(KOK, 'presets', f)) ? JSON.parse(fs.readFileSync(path.join(KOK, 'presets', f), 'utf8')) : null;
    ok(P && P._referans === `data/izleme/referans/${f}` && D.preset === ad, `${f}: presetine bağlı`);
    ok(D.surum === 1 && sha(D.satirlar.join('\n')) === D.sha256 && D.satirlar.length === D.satir_sayisi, `${f}: SHA-256 ve satır sayısı`);
    ok(P && D.poligon_ici === P._olay_sayisi && !D.sinirda, `${f}: poligon içi ${D.poligon_ici} = preset ${P && P._olay_sayisi}, sınırda değil`);
    ok(P && D.sorgu.url.includes(`&starttime=${P.rfrom}T00:00:00&endtime=${P.rto}T23:59:59&`), `${f}: sorgu penceresi presetinki`); }

  console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
})();
