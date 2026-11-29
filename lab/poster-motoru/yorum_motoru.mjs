// EQ-Live Dinamik Araştırma Posteri — Bilimsel Yorum Motoru (aşama 1, 2026-11-29). SİTEYE BAĞLI DEĞİL.
//
// Girdi: "olgular" — sitenin kendi hesaplarından okunmuş değerler (scripts/tarayici/poster_olgular.js). Motor hiçbir şeyi yeniden
// hesaplamaz; yalnızca olguları önceden tanımlanmış kurallarla TR ve EN metne çevirir. Aynı girdi → aynı çıktı (deterministik).
// Çıktı: { baslik, altBaslik, giris, anaMesaj, sonuclar[], sinirliliklar[], buyukDepremler[], kurallar[], denetim }.
//   sonuclar[i] = { kural, oncelik, metin }  (öncelik küçük = önce; poster kutusu dolarsa sondakiler düşer). Sıra: ana şok öncesi
//   bulgu (A / artış / değişim yok / yetersiz) → zamansal pencere uyarısı (C) → ana şok sonrası (B) → sınırlılıklar.
//   veriYontem[] = veri ve Mc/b özeti (posterin Veri ve Yöntem kutusuyla örtüşür; Sonuçlar'a konmaz)
//   kurallar    = tetiklenen kural kimlikleri (izlenebilirlik); denetim = yasaklı iddia taraması (yasakliIddiaDenetimi)
//
// İlke (kullanıcı kararı): veri tarafından desteklenmeyen öncül deprem göstergesi, fiziksel mekanizma ya da nedensellik iddiası
// üretilmez. "öncül/precursor" sözcüğü yalnız olumsuzlayan cümlede geçebilir. Veri yetersizse ilgili sonuç yazılmaz, nedeni yazılır.

export const SURUM = 'poster-motoru/1.0.0 (2026-11-29)';
// Eşikler (TASARIM.md §4; kullanıcı onayıyla değiştirilebilir)
export const ESIK = {
  uzunSureYil: 3,          // ana şok öncesi ilk–son pencere arası ≥ 3 yıl → "uzun süreli"
  karisikTurPay: 0.9,      // en yaygın büyüklük türünün payı < %90 → "karışık büyüklük türleri"
  enAzOnceOlay: 150,       // ana şok öncesi M ≥ Mc olay sayısı bunun altındaysa öncesi "yetersiz" (P3: İzmit)
  enAzOncePencere: 3,      // posterdeki PRE ile aynı
  doyanTurler: ['mb', 'ml', 'md', 'ms'],   // büyük olayda doyabilen ölçekler (M ≥ 6'da not düşülür)
  buyukDepremEnCok: 5,
};

const AY_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const AY_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function bicim(dil) {
  const TR = dil === 'tr';
  const s = (v, n = 2) => { if (v === null || v === undefined || !Number.isFinite(+v)) return '—'; const x = (+v).toFixed(n); return TR ? x.replace('.', ',') : x; };
  const tam = v => (+v).toLocaleString(TR ? 'tr-TR' : 'en-US');
  const tarih = iso => { const d = new Date(iso); return TR ? `${d.getUTCDate()} ${AY_TR[d.getUTCMonth()]} ${d.getUTCFullYear()}` : `${d.getUTCDate()} ${AY_EN[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const yil = iso => new Date(iso).getUTCFullYear();
  const ay = iso => iso.slice(0, 7);
  const yuzde = (a, b) => TR ? `%${s(100 * a / b, 0)}` : `${s(100 * a / b, 0)}%`;
  const M = m => 'M' + s(m, 1);
  const aralik = w => w && Number.isFinite(+w.lo) && Number.isFinite(+w.hi) ? ` [${s(w.lo)}–${s(w.hi)}]` : '';
  const L = (tr, en) => TR ? tr : en;
  return { TR, s, tam, tarih, yil, ay, yuzde, M, aralik, L };
}

// Bölge adı: kullanıcı adı yoksa koordinat (EMSC'nin İngilizce büyük harfli Flinn–Engdahl adı başlıkta kullanılmaz)
function bolgeAdi(o, f) {
  if (o.bolge && o.bolge.ad) return o.bolge.ad;
  const [a, b, c, d] = o.bolge.bbox;
  return f.L(`${f.s(a)}–${f.s(b)}°K, ${f.s(c)}–${f.s(d)}°D`, `${f.s(a)}–${f.s(b)}°N, ${f.s(c)}–${f.s(d)}°E`);
}

function turOzeti(o, f) {
  const t = o.katalog.turler, N = o.katalog.N, ks = Object.keys(t).sort((a, b) => t[b] - t[a]);
  const enCok = ks.length ? t[ks[0]] / N : 1;
  const liste = ks.slice(0, 4).map(k => `${k} ${f.yuzde(t[k], N)}`).join(', ') + (ks.length > 4 ? f.L(', diğer', ', other') : '');
  return { liste, karisik: enCok < ESIK.karisikTurPay, baskin: ks[0] };
}

export function yorumla(o, dil = 'tr') {
  const f = bicim(dil), { s, tam, tarih, yil, M, aralik, L } = f;
  const ad = bolgeAdi(o, f), k = o.katalog, ms = o.anaSok, on = o.once, so = o.sonra, ts = o.tasma;
  const kurallar = [], sonuclar = [], sinir = [], veriYontem = [];
  const ekle = (kural, oncelik, metin) => { kurallar.push(kural); sonuclar.push({ kural, oncelik, metin }); };
  const vy = (kural, metin) => { kurallar.push(kural); veriYontem.push({ kural, metin }); };   // posterin Veri ve Yöntem kutusunda zaten var; Sonuçlar'a girmez
  // Dönem: baskın kaynağın başlangıcından itibaren. Daha erken, payı < %10 seyrek kaynak kayıtları (ör. 1998 öncesi ISC) başlığı
  // "1905–2026" gibi yanıltıcı biçimde uzatmasın; ayrı sınırlılık olarak yazılır (S5).
  const kd = o.kaynakDonem || { [k.kaynak]: { n: k.N, t0: k.t0, t1: k.t1 } }, kAd = Object.keys(kd).sort((a, b) => kd[b].n - kd[a].n), bask = kd[kAd[0]];
  const erken = kAd.slice(1).filter(x => kd[x].t1 < bask.t0 && kd[x].n / k.N < 0.1);
  const y0 = yil(erken.length ? bask.t0 : k.t0), y1 = yil(k.t1), donem = y0 === y1 ? `${y0}` : `${y0}–${y1}`;
  const kaynakListe = kAd.map(x => `${x} ${yil(kd[x].t0)}–${yil(kd[x].t1)} (${tam(kd[x].n)})`).join(', ');
  const tur = turOzeti(o, f);

  // K0 başlık — bölge ve bilimsel konu; deprem "öncesi" çerçevesi kullanılmaz (öncül yorumu davet eder)
  kurallar.push('K0-baslik');
  const baslik = L(`${ad}: b-Değerinin Zamansal Değişimi ve Frekans–Büyüklük Dağılımı (${donem})`,
    `${ad}: Temporal Variation of the b-Value and the Frequency–Magnitude Distribution (${donem})`);
  // En büyük olay baskın kaynağın döneminden önceyse (ör. İzmit-doğu: 1967 M7,4, seyrek ISC dönemi) başlık dönemiyle çelişmesin
  const msErken = !!(ms && erken.length && ms.t < bask.t0);
  const altBaslik = msErken ? L(`Katalogdaki en büyük olay (${M(ms.m)}, ${tarih(ms.t)}) bu dönemden önce, seyrek kayıt döneminde · betimleyici, geriye dönük analiz`,
    `The largest catalogued event (${M(ms.m)}, ${tarih(ms.t)}) precedes this period, in the sparse-record era · descriptive, retrospective analysis`)
    : ms ? L(`Dönem, ${M(ms.m)} ${tarih(ms.t)} depremini içerir · betimleyici, geriye dönük analiz`,
    `The period includes the ${M(ms.m)} earthquake of ${tarih(ms.t)} · descriptive, retrospective analysis`)
    : L('Betimleyici, geriye dönük analiz', 'Descriptive, retrospective analysis');

  // K1 giriş — nötr soru; tahmin ya da nedensellik iddiası taşımaz
  kurallar.push('K1-giris');
  const giris = L(`**Soru:** ${ad} bölgesinde b-değeri ${donem} döneminde nasıl değişti ve bu değişimin ne kadarı katalog özelliklerinden (tamlık, büyüklük türü, kümelenme) kaynaklanıyor olabilir?${ms && !msErken ? ` Dönem ${M(ms.m)} depremini (${tarih(ms.t)}) içerdiğinden deprem öncesi ve sonrası pencereler ayrı raporlanır.` : ''} **Amaç:** b-değerinin zaman içindeki değişimini belirsizlikleriyle birlikte betimlemek. Analiz geriye dönüktür; nedensellik ya da öngörü iddiası taşımaz.`,
    `**Question:** How did the b-value in the ${ad} region change during ${donem}, and how much of this change may arise from catalogue properties (completeness, magnitude type, clustering)?${ms && !msErken ? ` Because the period includes the ${M(ms.m)} earthquake (${tarih(ms.t)}), windows before and after it are reported separately.` : ''} **Aim:** to describe the temporal variation of the b-value with its uncertainties. The analysis is retrospective and makes no causal or forecasting claim.`);

  // K2 veri
  vy('K2-veri', L(`**Veri:** ${k.kaynak}; ${tarih(k.t0)} – ${tarih(k.t1)}; ${tam(k.N)} olay, M ${s(k.magMin, 1)}–${s(k.magMax, 1)}; kaynaklar: ${kaynakListe}; büyüklük türleri: ${tur.liste}${k.gk74 ? '; GK74 ile kümesizleştirilmiş' : '; kümesizleştirme uygulanmadı (artçılar dahil)'}.`,
    `**Data:** ${k.kaynak.replace('Tarihsel Katalog', 'Historical catalogue').replace('statik', 'static')}; ${tarih(k.t0)} – ${tarih(k.t1)}; ${tam(k.N)} events, M ${s(k.magMin, 1)}–${s(k.magMax, 1)}; sources: ${kaynakListe}; magnitude types: ${tur.liste}${k.gk74 ? '; declustered with GK74' : '; not declustered (aftershocks included)'}.`));
  // K3 Mc ve b
  vy('K3-mc-b', L(`**Mc ve b:** Mc = ${s(o.mc.deger, 1)} (maksimum eğrilik + 0,2); b = ${s(o.gr.b)}${aralik(o.gr)} (Aki–Utsu, N(≥Mc) = ${tam(o.gr.n)}). b(t): ${o.bt.N} olaylık kayan pencere, adım ${o.bt.adim}, ${o.bt.nPencere} pencere.`,
    `**Mc and b:** Mc = ${s(o.mc.deger, 1)} (maximum curvature + 0.2); b = ${s(o.gr.b)}${aralik(o.gr)} (Aki–Utsu, N(≥Mc) = ${tam(o.gr.n)}). b(t): ${o.bt.N}-event moving windows, step ${o.bt.adim}, ${o.bt.nPencere} windows.`));

  // K4 büyük depremler (katalogdan; M = Mw varsa Mw)
  const bd = (o.buyukler || []).slice().sort((a, b) => b.m - a.m).slice(0, ESIK.buyukDepremEnCok).sort((a, b) => a.t < b.t ? -1 : 1);
  const buyukDepremler = bd.map(e => `${tarih(e.t)} ${M(e.m)}${e.mtype && e.mtype.toLowerCase() !== 'mw' ? ` (${e.mtype} ${s(e.magAsil, 1)})` : ''}`);
  if (bd.length) kurallar.push('K4-buyuk');

  let anaMesaj = '';
  if (ms) {
    // K8 veri yetersizliği (ana şok öncesi)
    const yetersiz = !on || on.yetersiz || on.nPencere < ESIK.enAzOncePencere || on.nOlayMc < ESIK.enAzOnceOlay;
    if (yetersiz) {
      ekle('K8-once-yetersiz', 1, L(`**Ana şok öncesi:** ${msErken ? `En büyük olay (${M(ms.m)}, ${tarih(ms.t)}) seyrek kayıt döneminde yer alır; ` : ''}${M(ms.m)} depreminden önce M ≥ ${s(o.mc.deger, 1)} olay sayısı ${tam(on ? on.nOlayMc : 0)}; b(t) karşılaştırması için yetersiz olduğundan deprem öncesi b değişimi değerlendirilmedi.`,
        `**Before the mainshock:** ${msErken ? `the largest event (${M(ms.m)}, ${tarih(ms.t)}) lies in the sparse-record era; ` : ''}only ${tam(on ? on.nOlayMc : 0)} events with M ≥ ${s(o.mc.deger, 1)} precede the ${M(ms.m)} earthquake; this is insufficient for a b(t) comparison, so no pre-earthquake b change was assessed.`));
      anaMesaj = L(`${M(ms.m)} öncesi dönem için katalog verisi yetersizdir; b(t) yalnızca betimleyicidir.`, `Catalogue data before the ${M(ms.m)} earthquake are insufficient; b(t) is descriptive only.`);
    } else {
      const uzun = on.yil >= ESIK.uzunSureYil, dnm = `${yil(on.ilk.t)}–${yil(on.son.t)}`;
      const deg = `${s(on.ilk.b)}${aralik(on.ilk)} → ${s(on.son.b)}${aralik(on.son)}`;
      if (on.anlamli === true && on.fark < 0) {
        // Durum A (kullanıcı metni)
        ekle('K5-A-azalma', 1, L(`**Ana şok öncesi b(t):** İncelenen dönemde (${dnm}, ${s(on.yil, 1)} yıl) b-değerinde ${uzun ? 'uzun süreli ' : ''}azalma gözlenmiştir (${deg}; fark %95 aralıklarının birleşiminden büyük). Bu değişimin fiziksel kökeni, katalog tamlığı ve büyüklük türü değişimleri açısından ayrıca değerlendirilmelidir.`,
          `**b(t) before the mainshock:** A ${uzun ? 'long-term ' : ''}decrease in the b-value was observed during the study period (${dnm}, ${s(on.yil, 1)} yr; ${deg}; difference exceeds the combined 95% CIs). Its physical origin should be assessed separately against catalogue completeness and magnitude-type changes.`));
        anaMesaj = L(`${M(ms.m)} öncesi dönemde ${uzun ? 'uzun süreli ' : ''}b-değeri azalması gözlenmiştir (öncül deprem göstergesi olarak yorumlanmamalıdır).`,
          `In the period before the ${M(ms.m)} mainshock, a ${uzun ? 'long-term ' : ''}b-value decrease was observed (not to be interpreted as an earthquake precursor).`);
      } else if (on.anlamli === true && on.fark > 0) {
        ekle('K5-artis', 1, L(`**Ana şok öncesi b(t):** İncelenen dönemde (${dnm}) b-değerinde artış gözlenmiştir (${deg}; fark %95 aralıklarının birleşiminden büyük). Katalog tamlığı ve büyüklük türü değişimleri bu değişimi etkileyebilir.`,
          `**b(t) before the mainshock:** An increase in the b-value was observed during the study period (${dnm}; ${deg}; difference exceeds the combined 95% CIs). Catalogue completeness and magnitude-type changes may affect this change.`));
      } else {
        ekle('K5-degisim-yok', 1, L(`**Ana şok öncesi b(t):** ${dnm} döneminde ilk ve son pencere arasında %95 belirsizliği aşan bir b değişimi gözlenmedi (${deg}).`,
          `**b(t) before the mainshock:** no b change beyond the 95% uncertainty between the first and last windows of ${dnm} (${deg}).`));
      }
    }
    // Durum B (kullanıcı metni): ana şok sonrası b düşüşü
    if (so && Number.isFinite(so.fark) && so.fark < 0) {
      ekle('K6-B-artci', 3, L(`**Ana şok sonrası:** Ana şok sonrasında b-değerinde değişim gözlenmiştir (${s(so.oncekiSon.b)} → ${s(so.ilk.b)}${so.anlamli ? '; fark %95 aralıklarının birleşiminden büyük' : '; fark %95 belirsizlik içinde'}). Artçı deprem kümelenmesi ve küçük olayların eksik kaydedilmesi sonuçları etkileyebilir.`,
        `**After the mainshock:** a change in the b-value was observed after the mainshock (${s(so.oncekiSon.b)} → ${s(so.ilk.b)}${so.anlamli ? '; difference exceeds the combined 95% CIs' : '; difference within the 95% uncertainty'}). Aftershock clustering and the incomplete recording of small events may affect the results.`));
    }
    // Durum C (kullanıcı metni): geleceğe taşan pencereler (#40)
    if (ts && ts.n > 0 && o.bt.damga !== 'end') {
      ekle('K7-C-tasma', 2, L(`**Zamansal pencere:** Ortalama zaman damgasıyla gösterilen bazı pencereler sonraki depremleri içermektedir (${ts.n} pencere ${M(ms.m)} ana şokunu içerip ondan önceye çizildi; en erkeni ${tam(Math.round(ts.days))} gün önce). Bu sonuçlar öncül deprem göstergesi olarak yorumlanmamalıdır.`,
        `**Temporal window:** some windows plotted at their mean time contain later earthquakes (${ts.n} windows contain the ${M(ms.m)} mainshock but are plotted before it; the earliest ${tam(Math.round(ts.days))} days before). These results should not be interpreted as an earthquake precursor.`));
    }
    // K9 ana şok büyüklük ölçeği
    const tt = (ms.mtype || '').toLowerCase();
    if (ms.m >= 6 && ESIK.doyanTurler.includes(tt)) {
      const donusum = ms.magAsil != null && Math.abs(ms.magAsil - ms.m) > 1e-6;
      sinir.push({ kural: 'K9-olcek', metin: L(`Ana şok büyüklüğü katalogda ${ms.mtype} ${s(ms.magAsil, 1)} olarak verilmiştir${donusum ? ` ve Mw ${s(ms.m, 1)} değerine dönüştürülmüştür (${ms.mwYontem || 'dönüşüm'})` : ''}; büyük olaylarda bu ölçek doyabilir.`,
        `The mainshock magnitude is reported as ${ms.mtype} ${s(ms.magAsil, 1)}${donusum ? ` and converted to Mw ${s(ms.m, 1)} (${ms.mwYontem || 'conversion'})` : ''}; this scale may saturate for large events.`) });
    }
  }
  if (!anaMesaj) anaMesaj = L(`${ad}: b = ${s(o.gr.b)}${aralik(o.gr)}; b(t) ${donem} için betimleyici olarak sunulmuştur.`, `${ad}: b = ${s(o.gr.b)}${aralik(o.gr)}; b(t) is presented descriptively for ${donem}.`);

  // Sınırlılıklar (her zaman; veriye göre)
  sinir.unshift({ kural: 'S1-tamlik', metin: L(`Tek ve sabit Mc kullanıldı; tamlık zamanla değişirse b(t) yanlı olabilir.`, `A single, fixed Mc was used; b(t) may be biased if completeness changes over time.`) });
  if (tur.karisik) sinir.push({ kural: 'S2-tur', metin: L(`Katalog karışık büyüklük türleri içerir (${tur.liste}); ölçek farkları b(t)'de basamak üretebilir.`, `The catalogue mixes magnitude types (${tur.liste}); scale differences can produce steps in b(t).`) });
  if (erken.length) { const ne = erken.reduce((a, x) => a + kd[x].n, 0), ey0 = Math.min(...erken.map(x => yil(kd[x].t0))), ey1 = Math.max(...erken.map(x => yil(kd[x].t1)));
    const ip = o.bt && o.bt.ilkPencereT0 && o.bt.ilkPencereT1 ? [yil(o.bt.ilkPencereT0), yil(o.bt.ilkPencereT1)] : null;
    sinir.push({ kural: 'S5-erken', metin: L(`${ey0}–${ey1} arasında yalnız ${tam(ne)} seyrek kayıt (${erken.join(', ')}) var${ip && ip[0] <= ey1 ? `; ilk b(t) pencereleri bu kayıtları içerir (ilk pencere ${ip[0]}–${ip[1]})` : ''}.`,
      `Only ${tam(ne)} sparse records (${erken.join(', ')}) exist for ${ey0}–${ey1}${ip && ip[0] <= ey1 ? `; the first b(t) windows include them (first window ${ip[0]}–${ip[1]})` : ''}.`) }); }
  if (k.mwDonusumlu > 0) sinir.push({ kural: 'S3-donusum', metin: L(`${tam(k.mwDonusumlu)} olayın büyüklüğü Mw'ye dönüştürülmüştür; dönüşüm belirsizliği b'ye yansır.`, `${tam(k.mwDonusumlu)} magnitudes were converted to Mw; conversion uncertainty propagates into b.`) });
  if (ms && !k.gk74) sinir.push({ kural: 'S4-kume', metin: L(`Kümesizleştirme uygulanmadı; artçı dizileri ve kısa süreli artçı eksikliği (STAI) ana şok sonrası b'yi etkiler.`, `No declustering was applied; aftershock sequences and short-term aftershock incompleteness (STAI) affect b after the mainshock.`) });
  sinir.forEach(x => kurallar.push(x.kural));
  ekle('S-sinirliliklar', 4, L(`**Sınırlılıklar:** `, `**Limitations:** `) + sinir.map(x => x.metin).join(' '));

  sonuclar.sort((a, b) => a.oncelik - b.oncelik);
  const cikti = { surum: SURUM, dil, baslik, altBaslik, giris, anaMesaj, sonuclar, veriYontem, sinirliliklar: sinir, buyukDepremler, kurallar };
  cikti.denetim = yasakliIddiaDenetimi([baslik, altBaslik, giris, anaMesaj, ...sonuclar.map(x => x.metin), ...veriYontem.map(x => x.metin)].join(' '), dil);
  return cikti;
}

// Yasaklı iddia denetimi: öncül/tahmin/nedensellik/mekanizma iddiası, yalnız olumsuzlayan cümlede geçebilir.
const YASAK = {
  tr: [/öncü(l|sü)?\b/i, /habercisi/i, /tahmin/i, /öngör/i, /neden ol(muş|du|ur)/i, /yol aç(mış|tı|ar)/i, /tetikle/i, /gerilim (artışı|birikimi|birikti)/i, /mekanizma/i, /kanıtla/i, /gösterge(si)?\b/i],
  en: [/precursor/i, /\bforecast/i, /\bpredict/i, /\bcaused\b/i, /\btrigger/i, /stress (increase|accumulat|build)/i, /mechanism/i, /\bprove/i, /\bindicator\b/i],
};
const OLUMSUZ = { tr: /(yorumlanmamalı|değildir|taşımaz|içermez|yapılmamıştır|yoktur|değerlendirilmedi)/i, en: /(\bnot\b|\bno\b|\bnever\b|\bwithout\b)/i };
export function yasakliIddiaDenetimi(metin, dil = 'tr') {
  const cumleler = metin.replace(/\*\*/g, '').split(/(?<=[.!?])\s+/), ihlal = [];
  for (const c of cumleler) for (const r of YASAK[dil]) if (r.test(c) && !OLUMSUZ[dil].test(c)) ihlal.push({ desen: String(r), cumle: c });
  return { temiz: ihlal.length === 0, ihlal };
}
