// Çoklu katalog seçimi (2026-12-23): birleştirme, köken, bağlantı/preset biçimi, istatistik denetimi. Fonksiyonlar index.html'den okunur (kopya yok).
// (a) SHARE-CET + ISC 1900–1970 + ISC 1971–1997 + EMSC (+ kuyruk) gerçek veriyle  (b) ISC-GEM kapalı/açık  (c) rsources serileştirme, preset ve vaka yedeği
// Kuyruk dosyası (eq_annual_tr.json) saatlik değişir: (a)'da kuyruk yapay veriyle sınanır; gerçek dosyada yalnız değişmezler denetlenir.
// Ağ gerekmez. Kullanım (depo kökünde): node scripts/test_coklu_katalog.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const kok = path.join(__dirname, '..'), src = fs.readFileSync(process.argv[2] || path.join(kok, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('bulunamadı: ' + a); return src.slice(i, j); };
const fn = ad => { const i = src.indexOf('\nfunction ' + ad + '('); if (i < 0) throw new Error('bulunamadı: ' + ad); const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
const J = p => JSON.parse(fs.readFileSync(path.join(kok, p), 'utf8'));
let gecti = 0, kaldi = 0; const ok = (k, m, a) => { if (k) { gecti++; console.log('ok  ', m); } else { kaldi++; console.log('FAIL', m, a !== undefined ? JSON.stringify(a) : ''); } };
const c = { console, window: { addEventListener() {} }, document: { getElementById: () => ({ checked: false }) }, URLSearchParams }; vm.createContext(c);
vm.runInContext([fn('depNum'), src.match(/^const utcZaman = [^\n]*$/m)[0], fn('haversineKm'), fn('turNorm'), cut('/* COKLU-KATALOG-BASLA', '/* COKLU-KATALOG-BITIR */') + '*/'.slice(2),
  fn('normalizeEpicaEvent'), fn('filterHistoricalWindow'), cut('function gk74BuildMwOverride(', 'const GK74_CTX = '), cut('function iscgemWanted()', 'async function loadIscgem()'),
  'globalThis.X = { KK, KK_KUYRUK, kkCoz, kkYaz, kkBirlestir, kkDenetim, kkDur, kkKuyrukOlay, kkSay, kkNotMetni, filt: filterHistoricalWindow, hav: haversineKm, gem: iscgemApply };'].join('\n'), c);
const X = c.X, H = J('data/eq_historical.json'), P = J('data/epica_europe_historical.json'), T = +new Date(H.events.filter(e => e.src === 'EMSC').reduce((m, e) => e.time > m ? e.time : m, ''));
const grup = (ids, cat = H) => ids.map(id => { const k = X.KK.find(q => q.id === id); return { id, events: X.filt(cat, P, k.y0, k.y1 || undefined, k.epica || undefined).events }; });
const DORT = ['share-cet', 'isc-1900-1970', 'isc-1971-1997', 'emsc-1998'], kod = M => M.map(m => m.kod + ':' + m.duzey);

console.log('\n(a) Dört dönemli birleşik katalog');
const G = grup(DORT), once = G.flatMap(g => g.events).length, a = X.kkBirlestir(G, X.hav, T), tut = G.flatMap(g => g.events).filter(e => !a.elenen.has(e));
ok(G.every(g => g.events.length > 0), 'dört katalog da olay verir: ' + G.map(g => `${g.id} ${g.events.length}`).join(', '));
ok(a.elenen.size === 0 && a.rapor.kalan === once, `dönemler ayrık: tekilleştirme gerçek olay silmez (${once} → ${a.rapor.kalan})`, a.rapor);
ok(tut.every(e => e.sourceProvenance && DORT.includes(e.sourceProvenance.katalog)), 'her olayda sourceProvenance var');
ok(tut.every(e => { const k = X.KK.find(q => q.id === e.sourceProvenance.katalog), y = e.time.getUTCFullYear(); return y >= k.y0 && (!k.y1 || y <= k.y1); }), 'her olay kendi kataloğunun döneminde (1899/1900, 1970/71, 1997/98 sınırları)');
{ const L = X.filt(H, P, 1998, undefined, undefined).events, onceki = JSON.stringify(L.slice(0, 500)); const b = X.kkBirlestir([{ id: 'emsc-1998', events: L }], X.hav, T);
  ok(b.elenen.size === 0 && JSON.stringify(L.slice(0, 500).map(({ sourceProvenance, ...e }) => e)) === onceki, 'tek katalog: olaylar ve sıra öncekiyle aynı'); }
{ const s = grup(['share-cet'])[0].events, e = grup(['epica'])[0].events, b = X.kkBirlestir([{ id: 'share-cet', events: s }, { id: 'epica', events: e }], X.hav, T);
  ok(b.elenen.size === 0 && b.rapor.aday === 0, `SHARE-CET (${s.length}) ve EPICA (${e.length}) çakışmaz: birbirinin yerine değil, yanına seçilir`, b.rapor); }
// Yapay olaylar
const O = (id, t, s, o = {}) => ({ id, src: s, time: new Date(t), lat: 39, lon: 43, dep: 10, mag: 4, mw: 4, mtype: 'ml', ...o }), B = (...g) => X.kkBirlestir(g, X.hav, Date.parse('2026-09-14T08:42:45Z'));
{ const r = B({ id: 'isc-1971-1997', events: [O('i', '1997-12-31T23:59:58Z', 'ISC')] }, { id: 'emsc-1998', events: [O('e', '1998-01-01T00:00:03Z', 'EMSC', { lat: 39.2 })] });
  ok(r.rapor.yakin === 1 && r.rapor.katalog['isc-1971-1997'].dusen === 1 && r.rapor.ciftler['emsc-1998←isc-1971-1997'] === 1, '1997/98 sınırında 5 s ve 22 km arayla iki kaynak → tek olay, EMSC kalır', r.rapor); }
{ const e = O('e', '1998-01-01T00:00:03Z', 'EMSC'); B({ id: 'isc-1971-1997', events: [O('i', '1998-01-01T00:00:00Z', 'ISC', { mag: 4.4, mtype: 'mb' })] }, { id: 'emsc-1998', events: [e] });
  ok(e.sourceProvenance.karsilik[0].id === 'i' && e.sourceProvenance.karsilik[0].mag === 4.4 && e.mag === 4, 'düşen kaydın kimliği ve büyüklüğü kökende saklanır; kalan büyüklük değişmez'); }
{ const L = [O('p', '2026-10-01T00:00:00Z', 'EMSC'), O('q', '2026-10-01T00:00:08Z', 'EMSC', { lat: 39.05 })], r = B({ id: 'emsc-1998', events: L }); ok(r.elenen.size === 0, 'aynı kaynakta 8 s arayla iki artçı silinmez'); }
{ const r = B({ id: 'isc-1971-1997', events: [O('i1', '1998-01-01T00:00:00Z', 'ISC'), O('i2', '1998-01-01T00:00:06Z', 'ISC')] }, { id: 'emsc-1998', events: [O('e', '1998-01-01T00:00:01Z', 'EMSC')] }); ok(r.rapor.yakin === 1, 'eşleme bire bir: tek EMSC olayı iki ISC olayını düşürmez'); }
{ const mk = (dt, lat) => B({ id: 'isc-1971-1997', events: [O('i', +new Date('1998-01-01T00:00:00Z') + dt * 1000, 'ISC', { lat })] }, { id: 'emsc-1998', events: [O('e', '1998-01-01T00:00:00Z', 'EMSC')] }).rapor.yakin;
  ok(mk(16, 39) === 1 && mk(17, 39) === 0 && mk(0, 39.89) === 1 && mk(0, 39.91) === 0, 'tolerans sınırları: 16 s dahil, 17 s değil; 99 km dahil, 101 km değil'); }
{ const r = B({ id: 'share-cet', events: [O('', '1500-05-05T00:00:00Z', 'SHARE-CET', { tp: 'gun' })] }, { id: 'epica', events: [O('', '1500-05-05T00:00:00Z', 'EPICA', { tp: 'gun', lat: 39.1 }), O('', '1500-01-01T00:00:00Z', 'EPICA', { tp: 'yil' })] }); ok(r.elenen.size === 0 && r.rapor.aday === 1, '1900 öncesi: aday bildirilir, silinmez; yalnız yılı bilinen olay eşlenmez'); }
{ const st = O('s', '2026-09-14T08:42:45Z', 'EMSC'), r = B({ id: 'emsc-1998', events: [st] }, { id: 'emsc-kuyruk', events: [O('s', '2026-09-14T08:42:47Z', 'EMSC', { mag: 4.2 }), O('g', '2026-09-01T00:00:00Z', 'EMSC'), O('y', '2026-12-19T21:36:22Z', 'EMSC', { mag: 5.7, mtype: 'mw' })] });
  ok(r.rapor.kimlik === 1 && r.rapor.gecEk === 1 && r.rapor.katalog['emsc-kuyruk'].kalan === 1 && st.mag === 4, 'kuyruk: aynı kimlik düşer, geç ek alınmaz, sonrası eklenir; dondurulmuş büyüklük değişmez', r.rapor); }
{ const A = J('data/eq_annual_tr.json'), K = X.kkKuyrukOlay({ events: A.events.filter(e => e.mag >= 3) }), r = X.kkBirlestir([...grup(['emsc-1998']), { id: 'emsc-kuyruk', events: K }], X.hav, T);
  const kal = K.filter(e => !r.elenen.has(e)); ok(kal.every(e => +e.time > T) && r.rapor.kimlik + r.rapor.gecEk + kal.length === K.length, `gerçek kuyruk: ${K.length} olay → kimlik ${r.rapor.kimlik}, geç ek ${r.rapor.gecEk}, eklenen ${kal.length}`, r.rapor);
  { const L = [...G.find(g => g.id === 'emsc-1998').events], g2 = grup(['emsc-1998']), r2 = X.kkBirlestir([...g2, { id: 'emsc-kuyruk', events: K }], X.hav, T), tum = [...g2[0].events, ...K].filter(e => !r2.elenen.has(e)), s = X.kkSay(tum, r2.gec);
    ok(s.kimlik === r2.rapor.kimlik && s.yakin === r2.rapor.yakin && s.gecEk === r2.rapor.gecEk, 'sayım: bütün katalogda kkSay = rapor', s);
    const dogu = e => e.lon >= 36, a1 = X.kkSay(tum.filter(dogu), r2.gec.filter(dogu)), a2 = X.kkSay(tum.filter(e => !dogu(e)), r2.gec.filter(e => !dogu(e)));
    ok(a1.kimlik > 0 && a2.kimlik > 0 && a1.kimlik + a2.kimlik === s.kimlik && a1.gecEk + a2.gecEk === s.gecEk, `sayım: iki ayrık bölgenin toplamı bütüne eşit (${a2.kimlik} + ${a1.kimlik} = ${s.kimlik})`, [a1.gecEk, a2.gecEk]); }
  ok(Date.parse(A.starttime) <= T, 'statik katalog ile kuyruk arasında boşluk yok (kalırsa eq_historical.json yeniden üretilmeli)'); }

ok(X.kkNotMetni({ kimlik: 1234, yakin: 0, gecEk: 0 }, false, false) === '1.234 yinelenen kayıt düşürüldü; eşleştirme ölçütü (≤ 16 s, ≤ 100 km) geçicidir', 'poster notu TR');
ok(X.kkNotMetni({ kimlik: 1, yakin: 0, gecEk: 2 }, true, true) === '1 duplicate record removed in the region; 2 late additions to the frozen period not used; matching rule (≤ 16 s, ≤ 100 km) is provisional', 'poster notu EN (bölge, geç ek)');
ok(!/\d (kayıt|yinelenen)/.test(X.kkNotMetni(null, true, false)), 'sayım geçerli değilse sayı yazılmaz');

console.log('\n(b) ISC-GEM katmanı');
ok(/<input type="checkbox" id="histIscgem" onchange="onHistIscgemChange\(\)">/.test(src) && /<input type="checkbox" id="histKuyruk" onchange="kkKuyrukDegisti\(\)" disabled>/.test(src), 'ISC-GEM ve kuyruk varsayılan kapalı');
{ const k = src.indexOf('id="kkGrup"'), s = src.indexOf('id="regionLimitRow"'); ok(['id="histIscgem"', 'id="histIscgemGlobalRow"', 'id="magHint"', 'id="histHint"', 'data-hist="1998"', 'data-hist-src="SHARE-CET"'].every(q => { const i = src.indexOf(q, k); return src.indexOf('<div class="regionCtrl">') < k && i > k && i < s; }), 'denetimler Bölge Analizi › Kaynak içinde'); }
{ const AU = J('data/mw_authority.json').entries.filter(x => x.status === 'verified').map(x => ({ ...x, _t: Date.parse(x.time_utc) })), OV = J('data/mw_iscgem.json'), EK = J('data/iscgem_ek_1904_1962.json');
  c.__a = [H, OV.aktarim, EK.events, AU]; const cat = X.gem(...c.__a), g1 = grup(DORT, cat), r1 = X.kkBirlestir(g1, X.hav, T), L0 = G.flatMap(g => g.events), L1 = g1.flatMap(g => g.events);
  const n1 = L1.filter(e => e.msrc).length;
  ok(!L0.some(e => e.msrc), 'kapalı: hiçbir olayda aktarılmış büyüklük yok');
  ok(L1.length - L0.length === EK.events.length && r1.elenen.size === 0, `açık: ${EK.events.length} ek olay gelir, çift oluşmaz`, [L1.length - L0.length, r1.rapor]);
  ok(n1 === OV.aktarim.length + EK.events.length && L1.filter(e => e.msrc).every(e => e.sourceProvenance.buyukluk === e.msrc), `açık: ${n1} olayın büyüklük kaynağı kökende görünür (süzgeçte kaybolmaz)`, n1); }

console.log('\n(c) Bağlantı, preset ve vaka yedeği');
const coz = s => { const q = new URLSearchParams(s); return X.kkCoz(k => q.get(k)); };
ok(coz('').sources.join() === 'emsc' && !coz('').birlesik && coz('rsource=usgs').sources.join() === 'usgs' && coz('rsource=xyz').tek === 'emsc', 'eski bağlantılar: parametre yok → EMSC; rsource=usgs → [usgs]; geçersiz → EMSC');
{ const y = X.kkYaz(['emsc-1998', 'share-cet', 'isc-1971-1997', 'isc-1900-1970'], true, false); ok(y.rsources === 'share-cet,isc-1900-1970,isc-1971-1997,emsc-1998-present' && y.rgem === '', 'hedef senaryo tek ve kronolojik metin verir', y);
  const g = coz('rsources=' + y.rsources); ok(g.birlesik && g.kuyruk && !g.gem && JSON.stringify(X.kkYaz(g.sources, g.kuyruk, g.gem)) === JSON.stringify(y), 'yaz → çöz → yaz aynı'); }
{ let n = 0, kotu = 0; for (let m = 1; m < 32; m++) for (const k of [false, true]) for (const g of [false, true]) { const ids = X.KK.filter((_, i) => m >> i & 1).map(q => q.id), ku = k && ids.includes('emsc-1998'), y = X.kkYaz(ids, ku, g), z = coz(new URLSearchParams(y).toString()); n++;
    if (z.sources.slice().sort().join() !== ids.slice().sort().join() || z.kuyruk !== ku || z.gem !== g) kotu++; } ok(kotu === 0, `bütün seçimler (${n}) kayıpsız gidip gelir`, kotu); }
ok(coz('rsources=share-cet,yok-boyle').bilinmeyen.join() === 'yok-boyle' && !coz('rsources=yok-boyle&rsource=afad').birlesik && coz('rsources=yok-boyle&rsource=afad').tek === 'afad', 'tanınmayan katalog bildirilir; hiçbiri tanınmazsa rsource geçerli');
{ const W = { addEventListener() {}, dispatchEvent() {} }, d = { window: W, location: { search: '', href: 'https://x.test/', origin: 'https://x.test', pathname: '/', hash: '' }, history: { replaceState() {} }, URLSearchParams, URL, Event: class {}, localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { write() {}, addEventListener() {}, documentElement: {} }, console, setTimeout };
  const i = src.indexOf("const AD = /^[a-zA-Z0-9_-]+$/, KUTU"), a0 = src.lastIndexOf('(function () {', i), b0 = src.indexOf('</script>', i); vm.createContext(d); vm.runInContext(src.slice(a0, b0), d); const E = W.eqPreset;
  const geo = { rminlat: 38, rmaxlat: 40, rminlon: 42, rmaxlon: 44 };
  ok(E.coz({ ...geo, sources: ['share-cet', 'isc-1900-1970'] }).rsources === 'share-cet,isc-1900-1970' && !('sources' in E.coz({ ...geo, sources: ['epica'] })), 'preset JSON: sources[] dizisi rsources metnine çevrilir');
  ok(E.coz({ ...geo, rsources: 'share-cet,emsc-1998', rgem: 1 }).rgem === '1', 'preset JSON: rsources metni ve rgem okunur');
  ok(E.canliOlur({}) && E.canliOlur({ rsource: 'usgs' }) && !E.canliOlur({ rsources: 'epica' }), 'birleşik vakada "Canlı aç" sunulmaz');
  let h = 0; try { E.coz({ ...geo, rlimit: [1] }); } catch (e) { h++; } try { E.coz({ ...geo, sources: ['<b>'] }); } catch (e) { h++; } ok(h === 2, 'öteki alanlarda dizi ve geçersiz katalog adı reddedilir');
  let eski = 0; for (const f of fs.readdirSync(path.join(kok, 'presets')).filter(f => /\.json$/.test(f) && f !== 'index.json')) { const Q = E.coz(J('presets/' + f)), z = X.kkCoz(k => Q[k]); if (z.birlesik || z.tek !== (Q.rsource || 'emsc')) eski++; } ok(eski === 0, 'yayımlanmış presetlerin hepsi tek kaynakla açılır'); }
ok(["'rsource', 'rsources', 'rgem'"].every(q => src.split(q).length === 3) && /'rsource','rsources','rgem','rmagmin'/.test(src), 'yeni anahtarlar preset, vaka ve temizleme listelerinde');

console.log('\n(d) İstatistik denetimi');
const taban = { ids: DORT, kuyruk: false, evs: tut, donusum: 'none', basamak: [], bitisik: true, rapor: a.rapor, bati: 42, dogu: 44, statikSon: T };
{ const M = X.kkDenetim(taban), k = kod(M); ok(['TARIHSEL:dur', 'MC_T:dur', 'OLCEK:dur', 'KATALOG_SONU:uyar', 'TEKIL:bilgi'].every(q => k.includes(q)) && X.kkDur(M), 'dört dönem, ham, basamaksız → Mc/b durdurulur', k);
  ok(M.every(m => m.tr && m.en && !/undefined|NaN/.test(m.tr + m.en)), 'her iletinin Türkçesi ve İngilizcesi var'); }
{ const S = [['1904-01-01', 6], ['1970-01-01', 5.5], ['1998-01-01', 4]].map(([t, mc]) => ({ t: Date.parse(t), mc })), k = kod(X.kkDenetim({ ...taban, donusum: 'combined_dispatch', basamak: S }));
  ok(!k.some(q => /:dur$/.test(q)) && !k.some(q => /^TARIHSEL/.test(q)) && k.includes('OLCEK:uyar'), 'dönüşüm + 1904\'ten başlayan basamaklar → durdurma kalkar, ölçek uyarısı kalır', k); }
{ const M = X.kkDenetim({ ...taban, kuyruk: true }), t = M.find(m => m.kod === 'TEKIL'), q = M.find(m => m.kod === 'KUYRUK');
  ok(/geçici.*kalibre edilmedi/.test(t.tr) && /provisional.*not calibrated/.test(t.en) && /geçici.*Mc kestirimi değildir/.test(q.tr) && /provisional.*not an Mc estimate/.test(q.en) && /kalibre edilmedi/.test(a.rapor.tolerans.durum), '16 s/100 km ve M ≥ 3,0 geçici kural olarak etiketli (TR, EN, kayıt)'); }
ok(kod(X.kkDenetim({ ...taban, bitisik: false })).includes('BOSLUK:dur') && kod(X.kkDenetim({ ...taban, kuyruk: true, kuyrukBosluk: true })).includes('KUYRUK_BOSLUK:dur'), 'dönem ya da kuyruk boşluğu → durdurulur');
ok(kod(X.kkDenetim({ ...taban, bati: 28 })).includes('KAPSAM:uyar') && !kod(X.kkDenetim({ ...taban, bati: 28, ids: [...DORT, 'epica'] })).includes('KAPSAM:uyar') && !kod(X.kkDenetim(taban)).includes('KAPSAM:uyar'), 'SHARE-CET tek başına 32° D batısında uyarı verir; EPICA eklenince kalkar');
{ const L = tut.filter(e => e.sourceProvenance.katalog === 'emsc-1998'), k = kod(X.kkDenetim({ ...taban, ids: ['emsc-1998'], evs: L })); ok(!k.some(q => /^(MC_T|TARIHSEL|TEKIL)/.test(q)), 'tek katalogda dönem ve tekilleştirme iletisi yok', k); }
console.log(`${kaldi ? '!! FAIL' : 'PASS'}: ${gecti} geçti, ${kaldi} kaldı`); process.exit(kaldi ? 1 : 0);
