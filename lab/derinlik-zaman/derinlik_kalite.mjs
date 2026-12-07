// EQ-Live Derinlik–Zaman prototipi — derinlik kalite sınıflandırması (saf modül; 2026-11-29). SİTEYE BAĞLI DEĞİL.
// Kullanıcı kararları (2026-11-29):
//  • Olası sabit: tamsayı değer, kaynak+dönem grubunda pay ≥ %5, YEREL MAKSİMUM ve ±3 km komşularının ortanca sayısının ≥ 3 katı.
//  • %5 eşiği başlangıç ölçütüdür; bir değerin sık tekrarı TEK BAŞINA sabitlenmiş olduğunu kanıtlamaz → sık tekrar + yerel tepe birlikte
//    aranır; değerlendirme katalog (kaynak) ve dönem bazındadır.
//  • Bilinen varsayılan değerler ayrı metadata'dır (BILINEN_VARSAYILANLAR); yalnız gerekçe olarak eklenir, tek başına sınıf belirlemez.
//  • ISC-GEM dep_q = 'C' "sabit" değil, "düşük kaliteli derinlik çözümü" olarak işaretlenir.
//  • Eksik derinlik ASLA 0 km yapılmaz ('eksik'). Tam 0 km değerleri, ayrıştırıcıların eksik değeri 0'a çevirmesiyle karışabildiği
//    için ayrı sınıftadır ('sifir_belirsiz').
// Hiçbir derinlik değeri değiştirilmez; yalnız sınıf ve gerekçe eklenir.

export const SURUM = 'derinlik-kalite/1.0.0 (2026-11-29)';
export const ESIK = { sikPay: 0.05, tepeKat: 3, komsuKm: 3, enAzGrup: 50 };
export const DONEMLER = [[-Infinity, 1964, '<1964'], [1964, 1998, '1964–1997'], [1998, 2010, '1998–2009'], [2010, 2020, '2010–2019'], [2020, Infinity, '2020+']];

// Bilinen / gözlenen varsayılan derinlikler — METADATA. dayanak: 'yaygın' (yaygın bilinen uygulama; belgeyle doğrulanmalı) | 'gözlenen'
// (yalnız bu depodaki verilerde gözlenen sıklık; belgelenmiş varsayılan olduğu doğrulanmadı).
export const BILINEN_VARSAYILANLAR = [
  { kaynak: 'USGS', deger: 10, dayanak: 'yaygın', not: 'derinliği çözülemeyen sığ olaylarda sabit 10 km' },
  { kaynak: 'ISC', deger: 33, dayanak: 'yaygın', not: 'eski bültenlerde standart ("normal") derinlik' },
  { kaynak: 'ISC', deger: 10, dayanak: 'gözlenen', not: 'eq_historical ISC 1964–1997 %17' },
  { kaynak: 'ISC', deger: 35, dayanak: 'gözlenen', not: 'eq_historical ISC <1964 %37' },
  { kaynak: 'EMSC', deger: 10, dayanak: 'gözlenen', not: 'eq_historical EMSC 1998–2019 %17–18' },
  { kaynak: 'EMSC', deger: 2, dayanak: 'gözlenen', not: 'eq_historical EMSC 2010–2019 %23' },
  { kaynak: 'EMSC', deger: 5, dayanak: 'gözlenen', not: 'eq_historical EMSC %13–17' },
  { kaynak: 'AFAD', deger: 7, dayanak: 'gözlenen', not: 'AFAD 2020+ %25; belgelenmiş varsayılan olduğu doğrulanmadı' },
];

export const donemOf = t => { const y = new Date(t).getUTCFullYear(); return (DONEMLER.find(([a, b]) => y >= a && y < b) || DONEMLER[0])[2]; };
const sayi = v => v !== null && v !== undefined && v !== '' && Number.isFinite(+v);

// olaylar: [{ time, dep, src?, dep_q? }] → aynı sırada [{ sinif, gerekce[], grup }] ve grup özetleri
export function siniflandir(olaylar, o = {}) {
  const E = { ...ESIK, ...o }, kaynakAdi = e => String(e.src || o.kaynak || 'katalog').toUpperCase();
  const gruplar = new Map();
  olaylar.forEach((e, i) => { if (!sayi(e.dep) || +e.dep === 0) return; const g = `${kaynakAdi(e)}|${donemOf(e.time)}`;
    if (!gruplar.has(g)) gruplar.set(g, { kaynak: kaynakAdi(e), donem: donemOf(e.time), n: 0, say: new Map() });
    const G = gruplar.get(g); G.n++; const k = Math.round(+e.dep * 10) / 10; G.say.set(k, (G.say.get(k) || 0) + 1); });
  // Her grupta olası sabit değerler: tamsayı, pay ≥ %5 VE yerel tepe (± komsuKm içindeki diğer tamsayı değerlerin ortanca sayısının ≥ 3 katı)
  const ozet = [];
  for (const G of gruplar.values()) {
    G.sabit = new Map();
    if (G.n >= E.enAzGrup) for (const [v, c] of G.say) {
      if (Math.abs(v - Math.round(v)) > 1e-9 || c / G.n < E.sikPay) continue;
      const kom = []; for (let d = 1; d <= E.komsuKm; d++) kom.push(G.say.get(v - d) || 0, G.say.get(v + d) || 0);
      const med = kom.slice().sort((a, b) => a - b)[kom.length >> 1], yerelMaks = c >= (G.say.get(v - 1) || 0) && c >= (G.say.get(v + 1) || 0),
        tepe = yerelMaks && c >= E.tepeKat * Math.max(med, 1);   // yerel maksimum + çevresinin ≥ 3 katı (geniş yığılmanın komşuları işaretlenmez)
      const bil = BILINEN_VARSAYILANLAR.filter(b => b.kaynak === G.kaynak && b.deger === v);
      if (tepe) G.sabit.set(v, ['sik_tekrar', 'yerel_tepe', ...(bil.some(b => b.dayanak === 'yaygın') ? ['bilinen_varsayilan'] : bil.length ? ['onceden_gozlenen_kume'] : [])]);
    }
    ozet.push({ kaynak: G.kaynak, donem: G.donem, n: G.n, olasiSabit: [...G.sabit.keys()].sort((a, b) => a - b).map(v => ({ deger: v, pay: +(G.say.get(v) / G.n).toFixed(3), gerekce: G.sabit.get(v) })) });
  }
  const siniflar = olaylar.map(e => {
    const g = `${kaynakAdi(e)}|${donemOf(e.time)}`, dq = e.dep_q === 'C' ? ['dusuk_kalite_dep_q_C'] : [];
    if (!sayi(e.dep)) return { sinif: 'eksik', gerekce: ['derinlik_yok'], grup: g };
    if (+e.dep === 0) return { sinif: 'sifir_belirsiz', gerekce: ['tam_0_km', ...dq], grup: g };
    const G = gruplar.get(g), k = Math.round(+e.dep * 10) / 10;
    if (G && G.sabit.has(k)) return { sinif: 'olasi_sabit', gerekce: [...G.sabit.get(k), ...dq], grup: g };
    if (dq.length) return { sinif: 'dusuk_kalite', gerekce: dq, grup: g };
    return { sinif: 'olcum', gerekce: [], grup: g };
  });
  const sayac = siniflar.reduce((a, s) => (a[s.sinif] = (a[s.sinif] || 0) + 1, a), {});
  return { siniflar, ozet: ozet.sort((a, b) => a.kaynak.localeCompare(b.kaynak) || a.donem.localeCompare(b.donem)), sayac, surum: SURUM };
}
