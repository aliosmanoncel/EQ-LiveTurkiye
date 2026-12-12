// EQ-Live Dinamik Araştırma Posteri — Bilimsel Yorum Motoru (Aşama 2, 2026-11-29). index.html exportPosterAGU tarafından dinamik import ile
// kullanılır; poster KISA metinleri, uygulamadaki "Bilimsel yorum (ayrıntılı)" alanı UZUN metinleri gösterir. Ana şok yalnız kullanıcı seçimiyle.
//
// Girdi: "olgular" — sitenin kendi hesaplarından okunmuş değerler (index.html posterOlgular(); Aşama 2). Motor hiçbir şeyi yeniden
// hesaplamaz; yalnızca olguları önceden tanımlanmış kurallarla TR ve EN metne çevirir. Aynı girdi → aynı çıktı (deterministik).
// Çıktı: { baslik, altBaslik, giris, anaMesaj, sonuclar[], sinirliliklar[], buyukDepremler[], kurallar[], denetim }.
//   sonuclar[i] = { kural, oncelik, metin }  (öncelik küçük = önce; poster kutusu dolarsa sondakiler düşer). Sıra: ana şok öncesi
//   bulgu (A / artış / değişim yok / yetersiz) → zamansal pencere uyarısı (C) → ana şok sonrası (B) → sınırlılıklar.
//   veriYontem[] = veri ve Mc/b özeti (posterin Veri ve Yöntem kutusuyla örtüşür; Sonuçlar'a konmaz)
//   kurallar    = tetiklenen kural kimlikleri (izlenebilirlik); denetim = yasaklı iddia taraması (yasakliIddiaDenetimi)
//
// İlke (kullanıcı kararı): veri tarafından desteklenmeyen öncül deprem göstergesi, fiziksel mekanizma ya da nedensellik iddiası
// üretilmez. "öncül/precursor" sözcüğü yalnız olumsuzlayan cümlede geçebilir. Veri yetersizse ilgili sonuç yazılmaz, nedeni yazılır.

export const SURUM = 'poster-motoru/2.0.0 (2026-11-29)';
// Eşikler (TASARIM.md §4; kullanıcı onayıyla değiştirilebilir)
export const ESIK = {
  uzunSureYil: 3,          // ana şok öncesi ilk–son pencere arası ≥ 3 yıl → "uzun süreli"
  karisikTurPay: 0.9,      // en yaygın büyüklük türünün payı < %90 → "karışık büyüklük türleri"
  enAzOnceOlay: 150,       // ana şok öncesi M ≥ Mc olay sayısı bunun altındaysa öncesi "yetersiz" (P3: İzmit)
  enAzOncePencere: 3,      // posterdeki PRE ile aynı
  doyanTurler: ['mb', 'ml', 'md', 'ms'],   // büyük olayda doyabilen ölçekler (M ≥ 6'da not düşülür)
  buyukDepremEnCok: 5,
  seyrekPay: 0.1,          // baskın kaynaktan önce biten ve payı < %10 olan kaynak → seyrek erken kayıt (S5)
};
// Eşikler kesin bilimsel sınır değildir; otomatik uyarı ve yorum kurallarıdır. Eşik altı analizler sınırlılık notuyla sunulur (kullanıcı kararı 2026-11-29).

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

// Ana şok adayları (kullanıcı seçimi için; Aşama 2 kararı 3). Saf seçim: büyüklüğe göre en büyük n olay. Hiçbiri otomatik seçilmez.
export function anaSokAdaylari(olaylar, n = 8) {
  return (olaylar || []).filter(e => e && e.time != null && Number.isFinite(+(e.mw ?? e.mag)))
    .map(e => ({ t: +new Date(e.time), m: +(e.mw ?? e.mag), mtype: e.mtype || '', magAsil: +e.mag, yer: e.place || '', lat: e.lat, lon: e.lon }))
    .sort((a, b) => b.m - a.m || a.t - b.t).slice(0, n);
}

// Dönemler (Aşama 2 kararı 5): katalog, analiz (M ≥ Mc, b(t) ve G-R'ye giren olaylar), grafik (Şekil 3 ekseni) ve yoğun kayıt dönemi
function donemler(o, f) {
  const k = o.katalog, d = o.donemler || {}, yil = f.yil, yy = p => p && p.t0 && p.t1 ? (yil(p.t0) === yil(p.t1) ? `${yil(p.t0)}` : `${yil(p.t0)}–${yil(p.t1)}`) : null;
  const kd = o.kaynakDonem || { [k.kaynak]: { n: k.N, t0: k.t0, t1: k.t1 } }, kAd = Object.keys(kd).sort((a, b) => kd[b].n - kd[a].n), bask = kd[kAd[0]];
  const erken = kAd.slice(1).filter(x => kd[x].t1 < bask.t0 && kd[x].n / k.N < ESIK.seyrekPay);
  return { katalog: yy({ t0: k.t0, t1: k.t1 }), analiz: yy(d.analiz) || yy({ t0: k.t0, t1: k.t1 }), grafik: yy(d.grafik), yogun: erken.length ? yy({ t0: bask.t0, t1: k.t1 }) : null,
    yogunKaynak: kAd[0], kd, kAd, bask, erken };
}

export function yorumla(o, dil = 'tr') {
  const f = bicim(dil), { s, tam, tarih, yil, M, aralik, L } = f;
  const ad = bolgeAdi(o, f), k = o.katalog, ms = o.anaSok, on = o.once, so = o.sonra, ts = o.tasma, ref = o.refOlay || ms;
  const kurallar = [], sonuclar = [], sinir = [], veriYontem = [];
  const ekle = (kural, oncelik, kisa, uzun) => { kurallar.push(kural); sonuclar.push({ kural, oncelik, kisa, uzun, metin: uzun }); };
  const vy = (kural, kisa, uzun) => { kurallar.push(kural); veriYontem.push({ kural, kisa, uzun, metin: uzun }); };
  const D = donemler(o, f), tur = turOzeti(o, f);
  const kaynakListe = D.kAd.map(x => `${x} ${yil(D.kd[x].t0)}–${yil(D.kd[x].t1)} (${tam(D.kd[x].n)})`).join(', ');
  const msErken = !!(ms && D.erken.length && ms.t < D.bask.t0);

  // K0 başlık — araştırma alanı ve konu; dönem = ANALİZ dönemi (kararı 5). Deprem "öncesi" çerçevesi yok (kararı 1).
  kurallar.push('K0-baslik');
  const baslik = L(`${ad}: b-Değerinin Zamansal Değişimi ve Frekans–Büyüklük Dağılımı (${D.analiz})`,
    `${ad}: Temporal Variation of the b-Value and the Frequency–Magnitude Distribution (${D.analiz})`);
  const altBaslik = ms ? L(`Kullanıcının seçtiği ana şok: ${M(ms.m)}, ${tarih(ms.t)}${msErken ? ' (seyrek kayıt döneminde)' : ''} · betimleyici, geriye dönük analiz`,
    `User-selected mainshock: ${M(ms.m)}, ${tarih(ms.t)}${msErken ? ' (in the sparse-record era)' : ''} · descriptive, retrospective analysis`)
    : L('Bölgesel, betimleyici ve geriye dönük analiz', 'Regional, descriptive and retrospective analysis');

  // K1 giriş — nötr; tahmin, öncül arama ya da nedensellik çerçevesi yok (kararı 1)
  kurallar.push('K1-giris');
  const girisTR = `**Soru:** ${ad} bölgesinde b-değeri ${D.analiz} döneminde nasıl değişti ve bu değişimin ne kadarı katalog özelliklerinden (tamlık, büyüklük türü, kümelenme) kaynaklanıyor olabilir?${ms && !msErken ? ` Seçilen ${M(ms.m)} depreminin (${tarih(ms.t)}) öncesi ve sonrası ayrı raporlanır.` : ''} **Amaç:** b-değerinin zaman içindeki değişimini belirsizlikleriyle birlikte betimlemek. Analiz geriye dönüktür; nedensellik ya da öngörü iddiası taşımaz.`;
  const girisEN = `**Question:** How did the b-value in the ${ad} region change during ${D.analiz}, and how much of this change may arise from catalogue properties (completeness, magnitude type, clustering)?${ms && !msErken ? ` Windows before and after the selected ${M(ms.m)} earthquake (${tarih(ms.t)}) are reported separately.` : ''} **Aim:** to describe the temporal variation of the b-value with its uncertainties. The analysis is retrospective and makes no causal or forecasting claim.`;
  const giris = L(girisTR, girisEN);

  // Veri ve yöntem (posterin Veri ve Yöntem kutusuna "Dönemler" maddesi olarak; Sonuçlar'a girmez)
  vy('K2-donem', L(`**Dönemler:** katalog ${D.katalog}; analiz ${D.analiz}${D.grafik ? `; Şekil 3 ${D.grafik}` : ''}${D.yogun ? `; yoğun kayıt ${D.yogun} (${D.yogunKaynak})` : ''}.`,
      `**Periods:** catalogue ${D.katalog}; analysis ${D.analiz}${D.grafik ? `; Fig. 3 ${D.grafik}` : ''}${D.yogun ? `; dense recording ${D.yogun} (${D.yogunKaynak})` : ''}.`),
    L(`**Veri:** ${k.kaynak}; katalog dönemi ${tarih(k.t0)} – ${tarih(k.t1)}; analiz dönemi (M ≥ ${s(o.mc.deger, 1)}) ${D.analiz}${D.grafik ? `; Şekil 3 ekseni ${D.grafik}` : ''}; ${tam(k.N)} olay, M ${s(k.magMin, 1)}–${s(k.magMax, 1)}; kaynaklar: ${kaynakListe}; büyüklük türleri: ${tur.liste}${k.gk74 ? '; GK74 ile kümesizleştirilmiş' : '; kümesizleştirme uygulanmadı (artçılar dahil)'}.`,
      `**Data:** ${k.kaynak.replace('Tarihsel Katalog', 'Historical catalogue').replace('statik', 'static')}; catalogue period ${tarih(k.t0)} – ${tarih(k.t1)}; analysis period (M ≥ ${s(o.mc.deger, 1)}) ${D.analiz}${D.grafik ? `; Fig. 3 axis ${D.grafik}` : ''}; ${tam(k.N)} events, M ${s(k.magMin, 1)}–${s(k.magMax, 1)}; sources: ${kaynakListe}; magnitude types: ${tur.liste}${k.gk74 ? '; declustered with GK74' : '; not declustered (aftershocks included)'}.`));
  vy('K3-mc-b', L(`**Mc ve b:** Mc = ${s(o.mc.deger, 1)}; b = ${s(o.gr.b)}${aralik(o.gr)}.`, `**Mc and b:** Mc = ${s(o.mc.deger, 1)}; b = ${s(o.gr.b)}${aralik(o.gr)}.`),
    L(`**Mc ve b:** Mc = ${s(o.mc.deger, 1)} (maksimum eğrilik + 0,2); b = ${s(o.gr.b)}${aralik(o.gr)} (Aki–Utsu, N(≥Mc) = ${tam(o.gr.n)}). b(t): ${o.bt.N} olaylık kayan pencere, adım ${o.bt.adim}, ${o.bt.nPencere} pencere.`,
      `**Mc and b:** Mc = ${s(o.mc.deger, 1)} (maximum curvature + 0.2); b = ${s(o.gr.b)}${aralik(o.gr)} (Aki–Utsu, N(≥Mc) = ${tam(o.gr.n)}). b(t): ${o.bt.N}-event moving windows, step ${o.bt.adim}, ${o.bt.nPencere} windows.`));

  // K4 büyük depremler (katalogdan; bilgi amaçlı — hiçbiri ana şok ilan edilmez)
  const bd = (o.buyukler || []).slice().sort((a, b) => b.m - a.m).slice(0, ESIK.buyukDepremEnCok).sort((a, b) => a.t < b.t ? -1 : 1);
  const buyukDepremler = bd.map(e => `${tarih(e.t)} ${M(e.m)}${e.mtype && e.mtype.toLowerCase() !== 'mw' ? ` (${e.mtype} ${s(e.magAsil, 1)})` : ''}`);
  if (bd.length) kurallar.push('K4-buyuk');

  let anaMesaj = '';
  if (ms) {
    if (!on || on.yetersiz || on.nPencere < ESIK.enAzOncePencere) {
      // Karşılaştırma hesaplanamıyor (en az 3 pencere yok)
      const n = tam(on ? on.nOlayMc : 0);
      ekle('K8-once-hesaplanamadi', 1,
        L(`**Ana şok öncesi:** ${msErken ? 'seçilen olay seyrek kayıt döneminde; ' : ''}öncesinde M ≥ ${s(o.mc.deger, 1)} yalnız ${n} olay var; b(t) karşılaştırması yapılamadı.`, `**Before the mainshock:** ${msErken ? 'the selected event lies in the sparse-record era; ' : ''}only ${n} events with M ≥ ${s(o.mc.deger, 1)} precede it; no b(t) comparison was possible.`),
        L(`**Ana şok öncesi:** ${msErken ? `Seçilen olay (${M(ms.m)}, ${tarih(ms.t)}) seyrek kayıt döneminde yer alır; ` : ''}${M(ms.m)} depreminden önce M ≥ ${s(o.mc.deger, 1)} olay sayısı ${n}; en az ${ESIK.enAzOncePencere} pencere gerektiğinden deprem öncesi b karşılaştırması yapılamadı.`,
          `**Before the mainshock:** ${msErken ? `the selected event (${M(ms.m)}, ${tarih(ms.t)}) lies in the sparse-record era; ` : ''}only ${n} events with M ≥ ${s(o.mc.deger, 1)} precede the ${M(ms.m)} earthquake; at least ${ESIK.enAzOncePencere} windows are needed, so no pre-earthquake b comparison was possible.`));
      anaMesaj = L(`${M(ms.m)} öncesi dönem için katalog verisi yetersizdir; b(t) yalnızca betimleyicidir.`, `Catalogue data before the ${M(ms.m)} earthquake are insufficient; b(t) is descriptive only.`);
    } else {
      // Eşik altı veri (kararı 2): sonuç sunulur, sınırlılık notuyla
      const az = on.nOlayMc < ESIK.enAzOnceOlay;
      const azTR = az ? ` Eşik altı veri: öncesinde yalnız ${tam(on.nOlayMc)} olay (< ${ESIK.enAzOnceOlay}); sonuç sınırlıdır.` : '', azEN = az ? ` Below-threshold data: only ${tam(on.nOlayMc)} events before it (< ${ESIK.enAzOnceOlay}); the result is limited.` : '';
      if (az) kurallar.push('K8-once-az');
      const uzun = on.yil >= ESIK.uzunSureYil, dnm = `${yil(on.ilk.t)}–${yil(on.son.t)}`;
      const deg = `${s(on.ilk.b)}${aralik(on.ilk)} → ${s(on.son.b)}${aralik(on.son)}`, degK = `${s(on.ilk.b)} → ${s(on.son.b)}`;
      if (on.anlamli === true && on.fark < 0) {
        ekle('K5-A-azalma', 1,
          L(`**Ana şok öncesi b(t):** ${dnm} döneminde ${uzun ? 'uzun süreli ' : ''}azalma (${degK}; %95'te anlamlı). Kökeni tamlık ve büyüklük türü değişimleri açısından ayrıca değerlendirilmelidir.${azTR}`,
            `**b(t) before the mainshock:** ${uzun ? 'long-term ' : ''}decrease during ${dnm} (${degK}; significant at 95%). Its origin should be assessed against completeness and magnitude-type changes.${azEN}`),
          L(`**Ana şok öncesi b(t):** İncelenen dönemde (${dnm}, ${s(on.yil, 1)} yıl) b-değerinde ${uzun ? 'uzun süreli ' : ''}azalma gözlenmiştir (${deg}; fark %95 aralıklarının birleşiminden büyük). Bu değişimin fiziksel kökeni, katalog tamlığı ve büyüklük türü değişimleri açısından ayrıca değerlendirilmelidir.${azTR}`,
            `**b(t) before the mainshock:** A ${uzun ? 'long-term ' : ''}decrease in the b-value was observed during the study period (${dnm}, ${s(on.yil, 1)} yr; ${deg}; difference exceeds the combined 95% CIs). Its physical origin should be assessed separately against catalogue completeness and magnitude-type changes.${azEN}`));
        anaMesaj = L(`${M(ms.m)} öncesi dönemde ${uzun ? 'uzun süreli ' : ''}b-değeri azalması gözlenmiştir (öncül deprem göstergesi olarak yorumlanmamalıdır).`,
          `In the period before the ${M(ms.m)} mainshock, a ${uzun ? 'long-term ' : ''}b-value decrease was observed (not to be interpreted as an earthquake precursor).`);
      } else if (on.anlamli === true && on.fark > 0) {
        ekle('K5-artis', 1,
          L(`**Ana şok öncesi b(t):** ${dnm} döneminde artış (${degK}; %95'te anlamlı); tamlık ve büyüklük türü değişimleri etkileyebilir.${azTR}`, `**b(t) before the mainshock:** increase during ${dnm} (${degK}; significant at 95%); completeness and magnitude-type changes may affect it.${azEN}`),
          L(`**Ana şok öncesi b(t):** İncelenen dönemde (${dnm}) b-değerinde artış gözlenmiştir (${deg}; fark %95 aralıklarının birleşiminden büyük). Katalog tamlığı ve büyüklük türü değişimleri bu değişimi etkileyebilir.${azTR}`,
            `**b(t) before the mainshock:** An increase in the b-value was observed during the study period (${dnm}; ${deg}; difference exceeds the combined 95% CIs). Catalogue completeness and magnitude-type changes may affect this change.${azEN}`));
      } else {
        ekle('K5-degisim-yok', 1,
          L(`**Ana şok öncesi b(t):** ${dnm} döneminde %95 belirsizliği aşan değişim yok (${degK}).${azTR}`, `**b(t) before the mainshock:** no change beyond the 95% uncertainty during ${dnm} (${degK}).${azEN}`),
          L(`**Ana şok öncesi b(t):** ${dnm} döneminde ilk ve son pencere arasında %95 belirsizliği aşan bir b değişimi gözlenmedi (${deg}).${azTR}`, `**b(t) before the mainshock:** no b change beyond the 95% uncertainty between the first and last windows of ${dnm} (${deg}).${azEN}`));
      }
    }
    if (so && Number.isFinite(so.fark) && so.fark < 0) {
      ekle('K6-B-artci', 3,
        L(`**Ana şok sonrası:** b ${s(so.oncekiSon.b)} → ${s(so.ilk.b)}; artçı kümelenmesi ve küçük olayların eksik kaydı etkileyebilir.`, `**After the mainshock:** b ${s(so.oncekiSon.b)} → ${s(so.ilk.b)}; aftershock clustering and incomplete recording of small events may affect it.`),
        L(`**Ana şok sonrası:** Ana şok sonrasında b-değerinde değişim gözlenmiştir (${s(so.oncekiSon.b)} → ${s(so.ilk.b)}${so.anlamli ? '; fark %95 aralıklarının birleşiminden büyük' : '; fark %95 belirsizlik içinde'}). Artçı deprem kümelenmesi ve küçük olayların eksik kaydedilmesi sonuçları etkileyebilir.`,
          `**After the mainshock:** a change in the b-value was observed after the mainshock (${s(so.oncekiSon.b)} → ${s(so.ilk.b)}${so.anlamli ? '; difference exceeds the combined 95% CIs' : '; difference within the 95% uncertainty'}). Aftershock clustering and the incomplete recording of small events may affect the results.`));
    }
    const tt = (ms.mtype || '').toLowerCase();
    if (ms.m >= 6 && ESIK.doyanTurler.includes(tt)) {
      const donusum = ms.magAsil != null && Math.abs(ms.magAsil - ms.m) > 1e-6;
      sinir.push({ kural: 'K9-olcek', kisa: L(`ana şok ${ms.mtype} ölçeğinde (doyabilir)`, `mainshock in ${ms.mtype} (may saturate)`),
        metin: L(`Ana şok büyüklüğü katalogda ${ms.mtype} ${s(ms.magAsil, 1)} olarak verilmiştir${donusum ? ` ve Mw ${s(ms.m, 1)} değerine dönüştürülmüştür (${ms.mwYontem || 'dönüşüm'})` : ''}; büyük olaylarda bu ölçek doyabilir.`,
          `The mainshock magnitude is reported as ${ms.mtype} ${s(ms.magAsil, 1)}${donusum ? ` and converted to Mw ${s(ms.m, 1)} (${ms.mwYontem || 'conversion'})` : ''}; this scale may saturate for large events.`) });
    }
  }
  // Durum C — geleceğe taşan pencereler (#40). Ana şok seçilmemişse panelin başvuru olayı (en büyük M ≥ 6) "en büyük olay" diye anılır.
  if (ts && ts.n > 0 && o.bt.damga !== 'end' && ref) {
    const sec = !!(ms && ref && Math.abs(Date.parse(ms.t) - Date.parse(ref.t)) < 120000);
    const adTR = sec ? `${M(ref.m)} ana şokunu` : `bölgenin en büyük olayını (${M(ref.m)}, ${tarih(ref.t)})`, adEN = sec ? `the ${M(ref.m)} mainshock` : `the region's largest event (${M(ref.m)}, ${tarih(ref.t)})`;
    ekle('K7-C-tasma', 2,
      L(`**Zamansal pencere:** ${ts.n} pencere sonraki depremleri içeriyor (en erkeni ${tam(Math.round(ts.days))} gün önce); öncül deprem göstergesi olarak yorumlanmamalıdır.`, `**Temporal window:** ${ts.n} windows contain later earthquakes (earliest ${tam(Math.round(ts.days))} days before); not to be interpreted as an earthquake precursor.`),
      L(`**Zamansal pencere:** Ortalama zaman damgasıyla gösterilen bazı pencereler sonraki depremleri içermektedir (${ts.n} pencere ${adTR} içerip ondan önceye çizildi; en erkeni ${tam(Math.round(ts.days))} gün önce). Bu sonuçlar öncül deprem göstergesi olarak yorumlanmamalıdır.`,
        `**Temporal window:** some windows plotted at their mean time contain later earthquakes (${ts.n} windows contain ${adEN} but are plotted before it; the earliest ${tam(Math.round(ts.days))} days before). These results should not be interpreted as an earthquake precursor.`));
  }
  if (!anaMesaj) anaMesaj = L(`${ad}: b = ${s(o.gr.b)}${aralik(o.gr)}; b(t) ${D.analiz} için betimleyici olarak sunulmuştur.`, `${ad}: b = ${s(o.gr.b)}${aralik(o.gr)}; b(t) is presented descriptively for ${D.analiz}.`);

  // Sınırlılıklar (veriye göre; kısa: anahtar ifadeler, uzun: tam cümleler)
  sinir.unshift({ kural: 'S1-tamlik', kisa: L('tek Mc', 'single Mc'), metin: L(`Tek ve sabit Mc kullanıldı; tamlık zamanla değişirse b(t) yanlı olabilir.`, `A single, fixed Mc was used; b(t) may be biased if completeness changes over time.`) });
  if (tur.karisik) sinir.push({ kural: 'S2-tur', kisa: L('karışık büyüklük türleri', 'mixed magnitude types'), metin: L(`Katalog karışık büyüklük türleri içerir (${tur.liste}); ölçek farkları b(t)'de basamak üretebilir.`, `The catalogue mixes magnitude types (${tur.liste}); scale differences can produce steps in b(t).`) });
  if (D.erken.length) { const ne = D.erken.reduce((a, x) => a + D.kd[x].n, 0), ey0 = Math.min(...D.erken.map(x => yil(D.kd[x].t0))), ey1 = Math.max(...D.erken.map(x => yil(D.kd[x].t1)));
    const ip = o.bt && o.bt.ilkPencereT0 && o.bt.ilkPencereT1 ? [yil(o.bt.ilkPencereT0), yil(o.bt.ilkPencereT1)] : null;
    sinir.push({ kural: 'S5-erken', kisa: L(`${ey1 + 1} öncesi seyrek kayıt (${tam(ne)})`, `sparse records before ${ey1 + 1} (${tam(ne)})`),
      metin: L(`${ey0}–${ey1} arasında yalnız ${tam(ne)} seyrek kayıt (${D.erken.join(', ')}) var${ip && ip[0] <= ey1 ? `; ilk b(t) pencereleri bu kayıtları içerir (ilk pencere ${ip[0]}–${ip[1]})` : ''}. Analiz dönemini yoğun kayıt dönemiyle (${D.yogun}) sınırlamak için zaman penceresi daraltılabilir.`,
        `Only ${tam(ne)} sparse records (${D.erken.join(', ')}) exist for ${ey0}–${ey1}${ip && ip[0] <= ey1 ? `; the first b(t) windows include them (first window ${ip[0]}–${ip[1]})` : ''}. The time window can be narrowed to the dense-recording period (${D.yogun}).`) }); }
  if (k.mwDonusumlu > 0) sinir.push({ kural: 'S3-donusum', kisa: L('Mw dönüşümü', 'Mw conversion'), metin: L(`${tam(k.mwDonusumlu)} olayın büyüklüğü Mw'ye dönüştürülmüştür; dönüşüm belirsizliği b'ye yansır.`, `${tam(k.mwDonusumlu)} magnitudes were converted to Mw; conversion uncertainty propagates into b.`) });
  if (!k.gk74) sinir.push({ kural: 'S4-kume', kisa: L('kümesizleştirme yok', 'no declustering'), metin: L(`Kümesizleştirme uygulanmadı; artçı dizileri ve kısa süreli artçı eksikliği (STAI) b(t)'yi etkiler.`, `No declustering was applied; aftershock sequences and short-term aftershock incompleteness (STAI) affect b(t).`) });
  sinir.forEach(x => kurallar.push(x.kural));
  ekle('S-sinirliliklar', 4, L(`**Sınırlılıklar:** `, `**Limitations:** `) + sinir.map(x => x.kisa).join('; ') + '.', L(`**Sınırlılıklar:** `, `**Limitations:** `) + sinir.map(x => x.metin).join(' '));

  sonuclar.sort((a, b) => a.oncelik - b.oncelik);
  const cikti = { surum: SURUM, dil, baslik, altBaslik, giris, anaMesaj, sonuclar, veriYontem, sinirliliklar: sinir, buyukDepremler, donemler: { katalog: D.katalog, analiz: D.analiz, grafik: D.grafik, yogun: D.yogun }, kurallar };
  cikti.denetim = yasakliIddiaDenetimi([baslik, altBaslik, giris, anaMesaj, ...sonuclar.flatMap(x => [x.kisa, x.uzun]), ...veriYontem.flatMap(x => [x.kisa, x.uzun])].join(' '), dil);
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
