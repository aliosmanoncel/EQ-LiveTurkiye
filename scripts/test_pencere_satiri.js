// Bölge Analizi zaman penceresinin açıklaması: vaka kutusu satırı ve tarih kutularının altındaki uyarı (2026-12-23). Ağ gerekmez.
// Kullanım: node scripts/test_pencere_satiri.js [index.html]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (c, m, e) => { c ? pass++ : fail++; console.log(c ? 'ok  ' : 'FAIL', m, c || e === undefined ? '' : JSON.stringify(e)); };
const fn = ad => { const i = src.indexOf('\nfunction ' + ad + '('); return i < 0 ? '' : src.slice(i + 1, src.indexOf('\n}\n', i) + 3); }, i0 = src.indexOf('\nconst canliKaynak ='), satir = i0 < 0 ? '' : src.slice(i0 + 1, src.indexOf('\n', i0 + 1));
if (!fn('pencereMetni')) { ok(false, 'pencereMetni index.html içinde'); process.exit(1); }
const el = {}, c = { Date, window: { eqPreset: { P: null } }, dil: 'tr', document: { getElementById: k => el[k] || (el[k] = { value: '', textContent: '', style: {} }) }, historicalMode: false, regionSource: 'emsc', hours: 2160, regionRect: {}, regionLoading: false, regionSonucEski: null, regionPencereTarih: null, regionWindowStart: null, regionWindowEnd: null };
vm.createContext(c); vm.runInContext('const vakaDil = (tr, en) => dil === "en" ? en : tr;\n' + satir + '\n' + ['pencereMetni', 'vakaPencere', 'bolgeTarihNotu'].map(fn).join('\n'), c);
const T0 = new Date('2025-12-22T00:00:00Z'), T1 = new Date('2026-12-22T23:59:59Z'), S = new Date('2026-12-23T15:10:00Z'), M = c.pencereMetni;
const ETKISIZ = 'Üstteki zaman düğmeleri bu katmanı değiştirmez.';
let t = M('', '', T0, S, true); ok(t === 'Canlı pencere: 2025-12-22 – 2026-12-23 (UTC), sorgu 15:10 UTC. Üstteki zaman düğmeleriyle değişir.', 'tarih yok: canlı', t);
t = M('2025-12-22', '2026-12-22', T0, T1, true); ok(t === 'Vakanın sabit penceresi: 2025-12-22 – 2026-12-22 (UTC). ' + ETKISIZ, 'iki tarih, vakanın: sabit', t);
t = M('2025-12-22', '2026-12-22', T0, T1, false); ok(t === 'Özel tarih aralığı aktif: 2025-12-22 – 2026-12-22 (UTC). ' + ETKISIZ, 'iki tarih, kullanıcının: özel', t);
t = M('2025-12-22', '', T0, S, true); ok(/^Vakanın bitişi açık penceresi: 2025-12-22 – sorgu anı \(2026-12-23 15:10 UTC\)/.test(t) && t.endsWith(ETKISIZ) && !/sabit/.test(t), 'yalnız başlangıç: bitişi açık, "sabit" denmez', t);
t = M('', '2026-12-22', T0, T1, false); ok(/^Özel bitiş tarihi aktif/.test(t) && /yalnız başlangıcı değiştirir/.test(t) && !t.includes(ETKISIZ), 'yalnız bitiş: zaman düğmeleri başlangıcı değiştirir', t);
c.dil = 'en'; ok(['', 'x'].every(a => ['', 'y'].every(b => [true, false].every(v => !/[çğıöşüÇĞİÖŞÜ]/.test(M(a, b, T0, T1, v))))), 'İngilizce kipte Türkçe metin yok'); c.dil = 'tr';

// Uyarı: vaka kutusu ve preset olmadan da görünür
const not = (from, to, ek = {}) => { Object.assign(c, { historicalMode: false, regionSource: 'emsc' }, ek); el.regionDateFrom = { value: from }; el.regionDateTo = { value: to }; el.regionTarihNot = { textContent: 'eski', style: {} }; c.bolgeTarihNotu(); return el.regionTarihNot; };
ok(/^Özel başlangıç tarihi aktif: 2026-12-19/.test(not('2026-12-19', '').textContent) && not('2026-12-19', '').style.display === 'block', 'preset yokken özel tarih uyarısı görünür', not('2026-12-19', ''));
ok(not('', '').style.display === 'none' && not('', '').textContent === '', 'tarih yoksa uyarı gizli');
ok(/^⚠ Başlangıç bitişten sonra/.test(not('', '2025-01-31').textContent) && /⚠/.test(not('2026-02-01', '2026-01-01').textContent), 'ters aralık söylenir', not('', '2025-01-31').textContent);
ok(['afad', 'scedc', 'hk_local'].every(k => not('2026-12-19', '', { regionSource: k }).style.display === 'none') && not('2026-12-19', '', { historicalMode: true }).style.display === 'none', 'tarih kutularını canlı sorguda kullanmayan kaynaklarda gizli');
// Vaka satırı ekrandaki sonucun penceresini yazar, kutulardaki henüz sorgulanmamış tarihi değil
Object.assign(c, { historicalMode: false, regionSource: 'emsc', regionPencereTarih: { from: '2025-12-22', to: '2026-12-22' }, regionWindowStart: T0, regionWindowEnd: T1 }); c.window.eqPreset.P = { rfrom: '2025-12-22', rto: '2026-12-22' };
const sat = () => { c.vakaPencere(); return el.vakaPencere.textContent; }; el.regionDateFrom = { value: '2026-12-19' };
ok(/^Vakanın sabit penceresi/.test(sat()), 'vaka satırı son sorgudan okunur', sat()); c.regionLoading = true; ok(sat() === '', 'yüklemede boş'); c.regionLoading = false; c.regionSonucEski = {}; ok(sat() === '', 'hata durumunda boş');
// GK74 kısa pencere uyarısı
if (!fn('kisaPencereMetni') || !fn('gkPencereNotu')) ok(false, 'kisaPencereMetni ve gkPencereNotu index.html içinde'); else {
  const s0 = src.indexOf('\nconst GK_KISA_GUN ='); Object.assign(c, { regionDeclusterOn: true, regionEvents: [], baglam: false, regionCtxReady: () => c.baglam }); vm.runInContext(src.slice(s0 + 1, src.indexOf('\n', s0 + 1)) + '\n' + fn('kisaPencereMetni') + '\n' + fn('gkPencereNotu'), c);
  const g = n => c.kisaPencereMetni(new Date(+T1 - n * 864e5), T1);
  ok([1 / 24, 1, 2, 3].every(n => /^⚠ Kısa pencere \(≤ 3 gün\)/.test(g(n))) && [3.01, 7, 90, 365].every(n => g(n) === ''), 'uyarı 1 saat – 3 günde var, daha uzunda yok');
  ok(/^⚠/.test(c.kisaPencereMetni(new Date('2026-12-20T00:00:00Z'), new Date('2026-12-22T23:59:59Z'))) && c.kisaPencereMetni(null, null) === '' && c.kisaPencereMetni(T1, T0) === '', 'üç takvim günü uyarır; pencere yoksa ya da tersse boş');
  c.dil = 'en'; ok(/^⚠ Short window \(≤ 3 days\)/.test(g(1)) && !/[çğıöşüÇĞİÖŞÜ]/.test(g(1)), 'İngilizce karşılığı', g(1)); c.dil = 'tr';
  const n = ek => { Object.assign(c, { regionDeclusterOn: true, regionLoading: false, baglam: false, regionRect: {}, regionWindowStart: new Date(+T1 - 864e5), regionWindowEnd: T1 }, ek); el.gkPencereNot = { textContent: 'eski', style: {} }; c.gkPencereNotu(); return el.gkPencereNot; };
  ok(/^⚠/.test(n({}).textContent) && n({}).style.display === 'block', 'GK74 açık ve pencere kısa: görünür');
  ok([{ regionDeclusterOn: false }, { regionLoading: true }, { baglam: true }, { regionRect: null }, { regionWindowStart: T0 }].every(x => n(x).textContent === '' && n(x).style.display === 'none'), 'GK74 kapalı, yükleniyor, bağlamlı, bölge yok ya da pencere uzun: gizli');
}
console.log(`\n${pass} geçti, ${fail} başarısız`); process.exit(fail ? 1 : 0);
