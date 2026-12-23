// Canlı inceleme kipi (?kip=canli): vaka bellekte canlıya çevrilir, dosya ve kayıt değişmez; kaynak koşulu, adres ve izleme metni (2026-12-23). Ağ gerekmez.
// Kullanım: node scripts/test_canli_kip.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, e) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', m, c || e === undefined ? '' : JSON.stringify(e)); };
const blok = src.slice(src.indexOf('<!-- PRESET-BASLA'), src.indexOf('<!-- PRESET-BITIR')), PRESET = blok.slice(blok.indexOf('<script>') + 8, blok.lastIndexOf('</script>'));
const kok = path.join(__dirname, '..', 'presets'), oku = ad => JSON.parse(fs.readFileSync(path.join(kok, ad + '.json'), 'utf8'));
const depo = m => ({ getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } });
function ac(sorgu, kutu, yerel = {}) {   // kutu: 1. geçişin bıraktığı çözülmüş preset
  const loc = new URL('https://x.test/EQ/' + sorgu), dinle = {}, el = () => ({ style: {}, setAttribute() {}, appendChild() {}, remove() {} });
  const c = { URL, URLSearchParams, console, Event: class {}, AbortController, setTimeout: () => 0, clearTimeout() {}, fetch: () => new Promise(() => {}), location: loc, history: { replaceState(s, t, u) { if (u) loc.href = new URL(u, loc.href).href; } },
    localStorage: depo(yerel), sessionStorage: depo(kutu ? { eqlivePresetKutu: JSON.stringify({ t: Date.now(), ...kutu }) } : {}), window: { dispatchEvent() {}, stop() {}, addEventListener() {} },
    document: { readyState: 'complete', documentElement: el(), body: el(), createElement: el, addEventListener: (t, f) => (dinle[t] = dinle[t] || []).push(f) } };
  vm.createContext(c); vm.runInContext(PRESET, c); const q0 = new URL(loc.href).searchParams; (dinle.DOMContentLoaded || []).forEach(f => f());
  return { E: c.window.eqPreset, loc, q0, c };
}
const coz = ac('').E.coz, kutu = ad => { const j = oku(ad); return { ad, P: coz(j), vaka: j._vaka, olay: j._olay_sayisi, referans: j._referans }; };
for (const ad of JSON.parse(fs.readFileSync(path.join(kok, 'index.json'), 'utf8')).vakalar) {
  const K = kutu(ad), once = JSON.stringify(K), o = ac(`?preset=${ad}&kip=canli&izle=1`, K), canli = ['emsc', 'usgs'].includes(K.P.rsource || 'emsc');
  if (!canli) { ok(o.E.P.rfrom === K.P.rfrom && !/kip=/.test(o.loc.search), `${ad}: canlı sorgulanamayan kaynakta kip yok sayılır`); continue; }
  const { rfrom, rto, ...geri } = K.P;
  ok(JSON.stringify(o.E.P) === JSON.stringify(geri) && o.E.olay === null && o.E.referans === null && !o.q0.has('rfrom') && !o.q0.has('rto'), `${ad}: tarih, beklenen sayı ve referans çıkar; öteki ayarlar aynen kalır`);
  ok(JSON.stringify(K) === once && /kip=canli/.test(o.loc.search) && /kip=canli/.test(o.E.adres()) && /preset=/.test(o.E.adres()), `${ad}: kopyalanan bağlantı kipi korur`, o.E.adres());
  const n = ac(`?preset=${ad}&izle=1`, K); ok(n.E.P.rfrom === K.P.rfrom && n.E.P.rto === K.P.rto && n.E.olay === (K.olay ?? null) && n.E.referans === (K.referans || null), `${ad}: kip yokken sabit pencere ve referans yerinde`);
}
{ const K = kutu('muradiye-ercis-koridor'), a = ac('?preset=muradiye-ercis-koridor&kip=canli', { ...K, P: { ...K.P, rsource: 'afad' } });
  ok(a.E.P.rfrom === K.P.rfrom && !/kip=/.test(a.loc.search), 'AFAD kaynaklı vaka: kip yok sayılır ve adresten silinir', a.loc.search);
  const d = ac('?preset=muradiye-ercis-koridor&kip=canli', K), u = new URL(d.loc.href); u.searchParams.delete('preset'); d.c.history.replaceState(null, '', u); ok(!/kip=/.test(d.loc.search) && d.E.P === null, 'bölge kaldırılınca preset ve kip birlikte bırakılır', d.loc.search); }
{ const j = oku('muradiye-ercis-koridor'), ls = { eqliveVakalar: JSON.stringify({ surum: 1, vakalar: [{ ad: '_benim-x', j }] }) }, ilk = ls.eqliveVakalar, o = ac('?preset=_benim-x&kip=canli', null, ls);
  ok(o.E.P && !o.E.P.rfrom && ls.eqliveVakalar === ilk, 'kendi vakam: canlı açılır, kayıt değişmez'); ok(!/kip=|rfrom=|preset=/.test(new URL(o.E.acik()).search) && /rminlat=/.test(o.E.acik()), 'kendi vakam: paylaşılan açık adreste kip ve tarih yok'); }
// Düğme yalnız canlı sorgulanabilen kaynakta
{ const i = src.indexOf('\nconst vakaCanliDugme ='), D = i < 0 ? '' : src.slice(i + 1, src.indexOf('\n', i + 1)); if (!D) ok(false, 'vakaCanliDugme index.html içinde'); else {
  const c = { window: { eqPreset: ac('').E }, vakaDugme: () => 'düğme', vakaDil: t => t }; vm.createContext(c); const f = vm.runInContext(D + ';vakaCanliDugme', c);
  ok(f({ P: {} }) === 'düğme' && f({ P: { rsource: 'usgs' } }) === 'düğme' && [{ P: { rsource: 'afad' } }, { P: { rsource: 'scedc' } }, { hata: 'x' }].every(o => f(o) === null), '"Canlı aç" yalnız EMSC ve USGS vakalarında'); } }
// İzleme paneli metni son sorgudan okunur
{ const i = src.indexOf('\nconst bolgeCanliPencere ='), G = i < 0 ? '' : src.slice(i + 1, src.indexOf('\n', i + 1)); if (!G) ok(false, 'bolgeCanliPencere index.html içinde'); else {
  const c = { historicalMode: false, regionSource: 'emsc', regionPencereTarih: { from: '', to: '' }, canliKaynak: k => ['emsc', 'usgs'].includes(k) }; vm.createContext(c); const f = vm.runInContext(G + ';bolgeCanliPencere', c);
  const v = ek => f(Object.assign(c, { historicalMode: false, regionSource: 'emsc', regionPencereTarih: { from: '', to: '' } }, ek));
  ok(v({}) === true && [{ regionPencereTarih: { from: '2026-12-19', to: '' } }, { regionPencereTarih: { from: '', to: '2026-12-19' } }, { regionPencereTarih: null }, { regionSource: 'afad' }, { historicalMode: true }].every(x => v(x) === false), '"aynı pencere" yalnız tarihsiz canlı sorguda; tarih girilince ya da bölge kaldırılınca geçersiz'); }
  const iz = src.slice(src.indexOf('/* IZLEME-BASLA'), src.indexOf('/* IZLEME-BITIR')); ok(/bolgeCanliPencere\(\)/.test(iz) && !/get\('kip'\)/.test(iz) && /refImza = .*ayniPencere\(\)/.test(iz), 'izleme bloğu kipi adresten okumaz; değişince panel yeniden yazılır'); }
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
