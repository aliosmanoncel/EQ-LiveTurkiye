// Testler: Bilimsel Yorum Motoru (lab/poster-motoru/yorum_motoru.mjs), Aşama 2. Girdi: sitenin KENDİ posterOlgular() fonksiyonundan
// çıkarılmış olgular (analysis/2026-11-29_poster_motoru/olgular/<bölge>.json = ana şok seçilmedi; <bölge>_anasok.json = kullanıcı seçti;
// scripts/tarayici/poster_olgular.js) ve yapay değişiklikler. Kullanım (depo kökünde): node scripts/poster_motoru_tests/yorum_motoru.test.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { yorumla, yasakliIddiaDenetimi, anaSokAdaylari, butunlukKontrolu, ESIK } from '../../lab/poster-motoru/yorum_motoru.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const O = nm => JSON.parse(fs.readFileSync(path.join(ROOT, 'analysis/2026-11-29_poster_motoru/olgular', nm + '.json'), 'utf8'));
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };
const has = (r, k) => r.kurallar.includes(k);
const txt = r => [r.baslik, r.altBaslik, r.giris, r.anaMesaj, ...r.sonuclar.flatMap(x => [x.kisa, x.uzun]), ...r.veriYontem.flatMap(x => [x.kisa, x.uzun])].join('\n');
const BOLGE = ['adiyaman', 'izmit_dogu', 'van_bati', 'saimbeyli'];

// 1. 4 bölge × 2 senaryo × 2 dil: yasaklı iddia yok; deterministik; başlık/giriş nötr (kararı 1); kısa ≤ uzun (kararı 4); kural kimlikleri tekil
for (const nm of BOLGE) for (const sen of ['', '_anasok']) for (const dil of ['tr', 'en']) {
  const o = O(nm + sen), r = yorumla(o, dil), r2 = yorumla(JSON.parse(JSON.stringify(o)), dil);
  ok(r.denetim.temiz && JSON.stringify(r) === JSON.stringify(r2) && !/Öncesi|before the M|precursor|öncül/i.test(r.baslik + r.altBaslik) && !/anlamlı bir değişim ya da hızlanma|significant change or acceleration/.test(r.giris)
    && r.sonuclar.every(x => x.kisa.length <= x.uzun.length) && new Set(r.kurallar).size === r.kurallar.length,
    `${nm}${sen}/${dil}: denetim temiz, deterministik, nötr başlık/giriş, kısa ≤ uzun (${r.sonuclar.map(x => x.kural).join(' → ')})`);
}
// 2. Ana şok seçilmedi (kararı 3): ana şok bulgusu yok; bölgesel, betimleyici; C yine uyarır ama "en büyük olay" der
for (const nm of BOLGE) { const o = O(nm), r = yorumla(o, 'tr');
  ok(o.anaSok === null && !['K5-A-azalma', 'K5-artis', 'K5-degisim-yok', 'K6-B-artci', 'K8-once-hesaplanamadi', 'K9-olcek'].some(k => has(r, k)) && /^Bölgesel/.test(r.altBaslik) && /hesaplanmıştır/.test(r.anaMesaj) && !/ana şok/i.test(r.anaMesaj + r.altBaslik + r.giris),
    `${nm} seçimsiz: ana şok bulgusu yok, bölgesel/betimleyici; ana mesaj: ${r.anaMesaj}`); }
{ const r = yorumla(O('adiyaman'), 'tr'), c = r.sonuclar.find(x => x.kural === 'K7-C-tasma');
  ok(c && /bölgenin en büyük olayını \(M7,8, 6 Şubat 2023\)/.test(c.uzun) && !/ana şok/.test(c.uzun) && /yorumlanmamalıdır/.test(c.kisa), 'Adıyaman seçimsiz: Durum C "bölgenin en büyük olayı" diye anar, kısa metin de uyarır'); }
// 3. Ana şok seçildi: Adıyaman A + C + B, onaylı ana mesaj; C "ana şok" der
{ const r = yorumla(O('adiyaman_anasok'), 'tr'), e = yorumla(O('adiyaman_anasok'), 'en');
  ok(has(r, 'K5-A-azalma') && has(r, 'K6-B-artci') && has(r, 'K7-C-tasma') && /M7,8 ana şokunu/.test(r.sonuclar.find(x => x.kural === 'K7-C-tasma').uzun), 'Adıyaman seçili: A, B, C; C "M7,8 ana şokunu"');
  ok(r.anaMesaj === 'M7,8 ana şoku öncesinde uzun dönemli b-değeri azalması gözlenmiştir.' && e.anaMesaj === 'A long-term b-value decrease was observed before the M7.8 mainshock.', 'Adıyaman seçili: TR/EN sonuç başlığı = AGU/SSA ifadesi (kullanıcı 09:47)');
  ok(r.posterSonuc.length === 4 && /1,58 \(%95 GA: 1,30–1,93\) → 0,92 \(%95 GA: 0,75–1,12\)/.test(r.posterSonuc[0]) && /b = 0,43 \(%95 GA/.test(r.posterSonuc[1]) && /fark %95 güven aralıklarının birleşik genişliğini aşmaktadır; ana şok öncesi–sonrası fark da aşmaktadır/.test(r.posterSonuc[2]) && /Gutenberg–Richter:\*\* b = 0,95 \(%95 GA: 0,92–0,99\); Mc = 3,2/.test(r.posterSonuc[3]), 'Adıyaman seçili: 4 nicel sonuç maddesi (güven aralıklarıyla)');
  ok(r.posterTartisma.some(t => /sınanmadığından/.test(t)) && r.posterTartisma.some(t => /STAI/.test(t)) && !r.posterSonuc.some(t => /yorumlan|değerlendiril|EQ-Live|uygulama/.test(t)), 'Tartışma ayrı; Sonuçlar yorum/uyarı/yazılım ifadesi içermez');
  ok(/Kullanıcının seçtiği ana şok: M7,8, 6 Şubat 2023/.test(r.altBaslik) && /fiziksel kökeni, katalog tamlığı ve büyüklük türü değişimleri açısından ayrıca değerlendirilmelidir/.test(txt(r)) && /Artçı deprem kümelenmesi ve küçük olayların eksik kaydedilmesi/.test(txt(r)), 'Adıyaman seçili: alt satır seçimi belirtir; Durum A/B metinleri');
  ok(r.sonuclar.map(x => x.kural).join(',') === 'K5-A-azalma,K7-C-tasma,K6-B-artci,S-sinirliliklar', `Adıyaman seçili sıra: ${r.sonuclar.map(x => x.kural).join(' → ')}`); }
// 4. İzmit seçili: 1967 olayı seyrek dönemde → karşılaştırma yapılamadı; Van seçili: artış (A değil), ölçek notu
{ const r = yorumla(O('izmit_dogu_anasok'), 'tr');
  ok(has(r, 'K8-once-hesaplanamadi') && !has(r, 'K5-A-azalma') && /seyrek kayıt döneminde/.test(r.altBaslik) && /karşılaştırması yapılamamıştır/.test(r.anaMesaj), `İzmit seçili: ${r.sonuclar[0].kisa}`); }
{ const r = yorumla(O('van_bati_anasok'), 'tr');
  ok(has(r, 'K5-artis') && !has(r, 'K5-A-azalma') && has(r, 'K9-olcek') && /Ms 7,3/.test(r.sinirliliklar.find(x => x.kural === 'K9-olcek').metin), 'Van seçili: artış kuralı, A yok; Ms 7,3 ölçek notu'); }
// 5. Eşik altı veri (kararı 2): sonuç sınırlılık notuyla sunulur
{ const o = O('adiyaman_anasok'); o.once.nOlayMc = 120; const r = yorumla(o, 'tr'), a = r.sonuclar.find(x => x.kural === 'K5-A-azalma');
  ok(has(r, 'K8-once-az') && a && /Eşik altı veri: öncesinde yalnız 120 olay \(< 150\); sonuç sınırlıdır/.test(a.kisa) && /sınırlıdır/.test(a.uzun), 'eşik altı (120 < 150 olay): A sunulur, sınırlılık notuyla'); }
// 6. Dönemler (kararı 5): başlık = analiz dönemi; Dönemler maddesi katalog / analiz / Şekil 3 / yoğun kayıt ayrımını verir
{ const o = O('adiyaman'), r = yorumla(o, 'tr'), d = r.veriYontem[0];
  ok(/\(1905–2026\)$/.test(r.baslik) && d.kural === 'K2-donem' && /katalog 1905–2026; analiz 1905–2026; Şekil 3 1905–2026; yoğun kayıt 1998–2026 \(EMSC\)/.test(d.kisa) && has(r, 'S5-erken'),
    `dönemler: ${d.kisa}`); }
{ const o = O('adiyaman'); o.donemler.analiz = { t0: '1998-01-25T00:00:00Z', t1: '2026-08-28T00:00:00Z' }; ok(/\(1998–2026\)$/.test(yorumla(o, 'tr').baslik), 'başlık analiz dönemini izler (yapay 1998–2026)'); }
// 7. Yapay: nedensel damga → C yok; anlamsız fark → değişim yok; kısa dönem → "uzun süreli" yok; ad yoksa koordinat
{ const o = O('adiyaman_anasok'); o.bt.damga = 'end'; ok(!has(yorumla(o, 'tr'), 'K7-C-tasma'), 'nedensel damga: Durum C yok');
  const q = O('adiyaman_anasok'); q.once.anlamli = false; const rq = yorumla(q, 'tr'); ok(has(rq, 'K5-degisim-yok') && /anlamlı b-değeri değişimi gözlenmemiştir/.test(rq.anaMesaj), 'anlamsız fark: "değişim gözlenmemiştir"');
  const s = O('adiyaman_anasok'); s.once.yil = 1.2; ok(!/uzun (süreli|dönemli)/.test(yorumla(s, 'tr').anaMesaj), `kısa dönem (< ${ESIK.uzunSureYil} yıl): "uzun süreli" yazılmaz`);
  const t = O('adiyaman'); t.bolge.ad = null; ok(/°K/.test(yorumla(t, 'tr').baslik) && /°N/.test(yorumla(t, 'en').baslik), 'bölge adı yoksa başlıkta koordinat'); }
// 8. Aday listesi: en büyük olaylar, hiçbiri otomatik seçilmez (yalnız liste)
{ const A = anaSokAdaylari([{ time: '2020-01-01T00:00:00Z', mag: 5.1 }, { time: '2021-01-01T00:00:00Z', mag: 6.2, mw: 6.4 }, { time: '2019-01-01T00:00:00Z', mag: 4 }, { time: null, mag: 9 }], 2);
  ok(A.length === 2 && A[0].m === 6.4 && A[1].m === 5.1, 'aday listesi: Mw öncelikli büyüklük sırası, zamansız olay yok'); }
// 10. Aşama 3: bulgular üç bölümde; Bilimsel Bütünlük Kontrolü tüm gerçek senaryolarda temiz
for (const nm of BOLGE) for (const sen of ['', '_anasok']) for (const dil of ['tr', 'en']) { const o = O(nm + sen), r = yorumla(o, dil), B = butunlukKontrolu(r, o);
  ok(B.temiz && /^\*\*(Gözlem|Observations):\*\*/.test(r.posterBulgular[0]) && /^\*\*(Değerlendirme ve sınırlılıklar|Assessment and limitations):\*\*/.test(r.posterBulgular[1]),
    `${nm}${sen}/${dil}: bütünlük temiz (${B.kontroller.length} kontrol), bölümler: ${r.posterBulgular.map(x => x.match(/^\*\*([^:]+)/)[1]).join(' / ')}`); }
// 11. Bütünlük kontrolü çelişkiyi yakalar (motor çıktısı sonradan bozulursa ya da olgular değişirse)
{ const o = O('adiyaman_anasok'), r = yorumla(o, 'tr'), o2 = JSON.parse(JSON.stringify(o)); o2.once.anlamli = false;
  ok(!butunlukKontrolu(r, o2).temiz && butunlukKontrolu(r, o2).kontroller.some(k => k.id === 'A-anlamli-azalma' && !k.gecti), 'çelişki: anlamlı değilken "anlamlı azalma" metni → A-anlamli-azalma başarısız');
  const r3 = JSON.parse(JSON.stringify(r)); r3.anaMesaj = 'Bölgede b-değeri azalması öncü depremi işaret eder.';
  r3.denetim = yasakliIddiaDenetimi(r3.anaMesaj, 'tr'); const B3 = butunlukKontrolu(r3, O('adiyaman'));
  ok(!B3.temiz && ['yasak-iddia', 'ana-sok-secimi'].every(id => B3.kontroller.some(k => k.id === id)) && B3.kontroller.some(k => k.id === 'yasak-iddia' && !k.gecti), 'çelişki: yasaklı iddia ve seçimsiz ana mesaj → başarısız');
  const o4 = JSON.parse(JSON.stringify(O('adiyaman'))); o4.tasma.n = 0; ok(butunlukKontrolu(yorumla(O('adiyaman'), 'tr'), o4).kontroller.some(k => k.id === 'C-tasma' && !k.gecti), 'çelişki: taşma yokken taşma uyarısı → C-tasma başarısız'); }
// 9. Yasaklı iddia denetimi
{ const v = [['Bu b düşüşü depremin öncülüdür.', 'tr', false], ['Bu azalma öncü depremi işaret eder.', 'tr', false], ['Bu sonuçlar öncül deprem göstergesi olarak yorumlanmamalıdır.', 'tr', true], ['Düşük b gerilim birikimine işaret eder.', 'tr', false],
    ['Ana şok b düşüşüne neden olmuştur.', 'tr', false], ['The decrease is a precursor.', 'en', false], ['not to be interpreted as an earthquake precursor.', 'en', true], ['This predicts the next event.', 'en', false]];
  ok(v.every(([m, d, beklenen]) => yasakliIddiaDenetimi(m, d).temiz === beklenen), 'yasaklı iddia denetimi: 8/8 örnek (olumsuzlama ayrımı; Türkçe harf sınırı)'); }
console.log(`\n${fail ? 'FAIL' : 'OK'}: ${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
