// Testler: Bilimsel Yorum Motoru (lab/poster-motoru/yorum_motoru.mjs). Girdi: sitenin hesaplarından çıkarılmış olgular
// (analysis/2026-11-29_poster_motoru/olgular/*.json; scripts/tarayici/poster_olgular.js) ve yapay olgular.
// Kullanım (depo kökünde): node scripts/poster_motoru_tests/yorum_motoru.test.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { yorumla, yasakliIddiaDenetimi, ESIK } from '../../lab/poster-motoru/yorum_motoru.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const O = nm => JSON.parse(fs.readFileSync(path.join(ROOT, 'analysis/2026-11-29_poster_motoru/olgular', nm + '.json'), 'utf8'));
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };
const has = (r, k) => r.kurallar.includes(k), txt = r => [r.baslik, r.altBaslik, r.giris, r.anaMesaj, ...r.sonuclar.map(x => x.metin), ...r.veriYontem.map(x => x.metin)].join('\n');

// 1. Dört bölge × iki dil: yasaklı iddia yok, deterministik, başlıkta "öncesi" çerçevesi ve EMSC büyük harfli yer adı yok
for (const nm of ['adiyaman', 'izmit_dogu', 'van_bati', 'saimbeyli']) for (const dil of ['tr', 'en']) {
  const o = O(nm), r = yorumla(o, dil), r2 = yorumla(JSON.parse(JSON.stringify(o)), dil);
  ok(r.denetim.temiz && JSON.stringify(r) === JSON.stringify(r2) && !/Öncesi|before the M/i.test(r.baslik) && !/[A-Z]{4,} TURKEY/.test(r.baslik),
    `${nm}/${dil}: yasaklı iddia yok, deterministik, başlık bölge-merkezli (${r.kurallar.join(', ')})`);
}
// 2. Adıyaman: A + B + C; ana mesaj kullanıcının onayladığı ifade (#43)
{ const r = yorumla(O('adiyaman'), 'tr'), e = yorumla(O('adiyaman'), 'en');
  ok(has(r, 'K5-A-azalma') && has(r, 'K6-B-artci') && has(r, 'K7-C-tasma'), 'Adıyaman: Durum A, B, C tetiklendi');
  ok(r.anaMesaj === 'M7,8 öncesi dönemde uzun süreli b-değeri azalması gözlenmiştir (öncül deprem göstergesi olarak yorumlanmamalıdır).', 'Adıyaman TR ana mesaj = onaylı ifade');
  ok(e.anaMesaj === 'In the period before the M7.8 mainshock, a long-term b-value decrease was observed (not to be interpreted as an earthquake precursor).', 'Adıyaman EN ana mesaj = #43 ifadesi');
  ok(/fiziksel kökeni, katalog tamlığı ve büyüklük türü değişimleri açısından ayrıca değerlendirilmelidir/.test(txt(r)) && /Artçı deprem kümelenmesi ve küçük olayların eksik kaydedilmesi/.test(txt(r)) && /öncül deprem göstergesi olarak yorumlanmamalıdır/.test(r.sonuclar.find(x => x.kural === 'K7-C-tasma').metin), 'Adıyaman: Durum A/B/C metinleri kullanıcı önerisiyle');
  const o = O('adiyaman'); ok(txt(r).includes(String(o.tasma.n) + ' pencere') && txt(r).includes(o.gr.b.toFixed(2).replace('.', ',')), 'Adıyaman: sayılar olgulardan (taşma sayısı, b)'); }
// 3. İzmit: öncesi yetersiz → A yok, öncül/azalma iddiası yok
{ const r = yorumla(O('izmit_dogu'), 'tr');
  ok(has(r, 'K8-once-yetersiz') && !has(r, 'K5-A-azalma') && !/azalma gözlenmiştir/.test(txt(r)) && /yetersiz/.test(r.anaMesaj), `İzmit: ana şok öncesi yetersiz (${O('izmit_dogu').once.nOlayMc} olay < ${ESIK.enAzOnceOlay}); A üretilmedi`); }
// 4. Van: anlamlı ARTIŞ → A değil; ölçek notu (Ms → Mw)
{ const r = yorumla(O('van_bati'), 'tr');
  ok(has(r, 'K5-artis') && !has(r, 'K5-A-azalma') && has(r, 'K9-olcek') && /Ms 7,3/.test(txt(r)), 'Van: artış kuralı, A yok; Ms 7,3 → Mw ölçek notu'); }
// 5. Yapay: nedensel damga → C yok; ana şok yok → A/B/C/K8 yok; anlamsız fark → değişim yok
{ const o = O('adiyaman'); o.bt.damga = 'end'; ok(!has(yorumla(o, 'tr'), 'K7-C-tasma'), 'nedensel damga: Durum C yok');
  const p = O('adiyaman'); p.anaSok = null; p.once = null; p.sonra = null; p.tasma = null; const r = yorumla(p, 'tr');
  ok(!['K5-A-azalma', 'K6-B-artci', 'K7-C-tasma', 'K8-once-yetersiz'].some(k => has(r, k)) && /betimleyici/.test(r.anaMesaj) && r.denetim.temiz, 'ana şok yok: A/B/C/K8 yok, ana mesaj betimleyici');
  const q = O('adiyaman'); q.once.anlamli = false; const rq = yorumla(q, 'tr'); ok(has(rq, 'K5-degisim-yok') && !has(rq, 'K5-A-azalma') && !/azalma/.test(rq.anaMesaj), 'anlamsız fark: A yok, "değişim yok"');
  const s = O('adiyaman'); s.once.yil = 1.2; ok(!/uzun süreli/.test(yorumla(s, 'tr').anaMesaj), `kısa dönem (< ${ESIK.uzunSureYil} yıl): "uzun süreli" yazılmaz`);
  const t = O('adiyaman'); t.bolge.ad = null; ok(/°K/.test(yorumla(t, 'tr').baslik) && /°N/.test(yorumla(t, 'en').baslik), 'bölge adı yoksa başlıkta koordinat'); }
// 5b. Sıra: bulgular ve uyarılar önce, sınırlılıklar sonra; veri/Mc Sonuçlar'da yok; kural kimlikleri tekil
{ const r = yorumla(O('adiyaman'), 'tr'), k = r.sonuclar.map(x => x.kural);
  ok(k.join(',') === 'K5-A-azalma,K7-C-tasma,K6-B-artci,S-sinirliliklar' && r.veriYontem.map(x => x.kural).join(',') === 'K2-veri,K3-mc-b', `Adıyaman sıra: ${k.join(' → ')}`);
  ok(['adiyaman', 'izmit_dogu', 'van_bati', 'saimbeyli'].every(n => { const q = yorumla(O(n), 'tr').kurallar; return new Set(q).size === q.length; }), 'kural kimlikleri tekil'); }
// 5c. Dönem: seyrek erken ISC kayıtları başlığı uzatmaz; sınırlılık olarak yazılır
{ const r = yorumla(O('adiyaman'), 'tr'); ok(/\(1998–2026\)$/.test(r.baslik) && r.kurallar.includes('S5-erken') && /1905–1997 arasında yalnız 79 seyrek kayıt \(ISC\)/.test(txt(r)), `başlık dönemi 1998–2026; S5: ${r.sinirliliklar.find(x => x.kural === 'S5-erken').metin}`); }
// 5d. İzmit: en büyük olay (1967) seyrek dönemde → alt satır ve K8 bunu söyler; başlık dönemiyle çelişki yok
{ const r = yorumla(O('izmit_dogu'), 'tr'); ok(/bu dönemden önce, seyrek kayıt döneminde/.test(r.altBaslik) && /seyrek kayıt döneminde yer alır/.test(r.sonuclar[0].metin) && !/içerdiğinden/.test(r.giris), `İzmit alt satır: ${r.altBaslik}`); }
// 6. Yasaklı iddia denetimi kendisi
{ const v = [['Bu b düşüşü depremin öncülüdür.', 'tr', false], ['Bu sonuçlar öncül deprem göstergesi olarak yorumlanmamalıdır.', 'tr', true], ['Düşük b gerilim birikimine işaret eder.', 'tr', false],
    ['Ana şok b düşüşüne neden olmuştur.', 'tr', false], ['The decrease is a precursor.', 'en', false], ['not to be interpreted as an earthquake precursor.', 'en', true], ['This predicts the next event.', 'en', false]];
  ok(v.every(([m, d, beklenen]) => yasakliIddiaDenetimi(m, d).temiz === beklenen), 'yasaklı iddia denetimi: 7/7 örnek (olumsuzlama ayrımı)'); }
console.log(`\n${fail ? 'FAIL' : 'OK'}: ${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
