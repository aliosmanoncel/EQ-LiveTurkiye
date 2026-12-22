// Ana harita (loadData): depo dosyalarındaki 'Z' eksiz AFAD/USGS zamanları UTC okunur (2026-12-23). Ağ gerekmez.
// Kullanım (depo kökünde): node scripts/test_veri_saat.js [index.html]   — kendini üç saat diliminde çalıştırır
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
if (!process.env.VERI_SAAT) {
  let kod = 0; for (const tz of ['Europe/Istanbul', 'America/New_York', 'UTC']) { console.log('— ' + tz); kod |= cp.spawnSync(process.execPath, [__filename, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, TZ: tz, VERI_SAAT: '1' } }).status; }
  process.exit(kod ? 1 : 0);
}
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, a) => { if (c) pass++; else { fail++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const al = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(a); return s.slice(i, j); };
const SIMDI = Date.UTC(2026, 11, 22, 22, 0, 0), once = dk => new Date(SIMDI - dk * 60e3).toISOString();
async function yukle(kaynak, h, zamanlar, uretimDk, z = false) {
  class D extends Date { constructor(...a) { a.length ? super(...a) : super(SIMDI); } static now() { return SIMDI; } }
  const st = [], c = { Date: D, Math, JSON, Object, console, setTimeout: f => f(), GLOBAL_MODE: false, liveMarkers: null, map: {}, loadSeq: 0, retryCount: 0, activeR: 0, events: [], depNum: x => x, cancelRetry() {}, setHeatRadius() {}, liveEv: () => [], renderHeat() {}, updateStats() {}, renderTimeMag() {},
    canliRevizyonUygula() {}, scheduleRetry: () => st.push('yeniden dene'), getEqUrl: () => 'u', getSourceChain: () => [], setStatus: m => st.push(m),
    fetchTimeout: async () => ({ ok: true, json: async () => ({ generated: once(uretimDk).slice(0, 19) + 'Z', events: zamanlar.map((dk, i) => ({ id: 'e' + i, lat: 39, lon: 40, mag: 2, time: z ? once(dk) : once(dk).slice(0, 19) })) }) }) };
  c.window = c; vm.createContext(c); vm.runInContext(al('const HOURS_LABEL =', '\n\n') + '\n' + al('async function loadData(', '\n}\n') + '\n}', c);
  await c.loadData(kaynak, h); return { ev: c.events, st, gen: c.__eqGenerated };
}
(async () => {
  for (const k of ['afad', 'usgs']) {
    let r = await yukle(k, 1, [10, 30, 70], 5);
    ok(r.ev.length === 2 && r.ev[0].time.getTime() === SIMDI - 600e3, k + ': 1 saatlik pencerede son 1 saatin olayları görünür, saatleri doğru', [r.ev.length, r.ev[0] && r.ev[0].time, r.st]);
    r = await yukle(k, 24, [60, 21.5 * 60, 23.5 * 60, 24.5 * 60], 5);
    ok(r.ev.length === 3, k + ': 24 saatte pencerenin en eski saatleri düşmez, dışı alınmaz', r.ev.length);
    ok(r.gen.getTime() === SIMDI - 300e3 && r.gen > r.ev[0].time, k + ': gözlem penceresi sonu (Omori) olaylarla aynı saatte', r.gen);
  }
  let r = await yukle('emsc', 24, [60, 23.5 * 60], 5, true);
  ok(r.ev.length === 2 && r.ev[0].time.getTime() === SIMDI - 3600e3, 'EMSC (Z ekli) değişmez', r.ev.length);
  r = await yukle('afad', 1, [310, 330], 300);
  ok(r.ev.length === 0 && /AFAD dosyası en son 2026-12-22 17:00 UTC'de güncellendi; seçili pencereyi \(1s\) kapsamıyor/.test(r.st.join()), 'eski AFAD dosyası: "kayıt yok" yerine güncelleme zamanı yazılır', r.st);
  r = await yukle('afad', 1, [90], 5);
  ok(/kayıt yok/.test(r.st.join()), 'güncel AFAD dosyasında olay yoksa "kayıt yok"', r.st);
  ok(/time: utcZaman\(c\[1\]\.trim\(\)\)/.test(al('function parseEMSCText(', '\n}\n')), 'metin biçimli sorgu yanıtı da UTC okunur');
  console.log(`${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
