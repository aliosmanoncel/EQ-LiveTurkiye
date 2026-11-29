// EQ-Live Dinamik Poster — içerik duyarlı yerleşim motoru (PROTOTİP, 2026-11-29). SİTEYE BAĞLI DEĞİL; index.html değişmez.
// Temel ilke (kullanıcı kararı): "Posterin boyutu içeriğe uysun; içerik posterin boyutuna zorla uydurulmasın."
//  • Yazı küçültülmez, içerik silinmez ya da kısaltılmaz, uyarı metni eklenmez.
//  • Üç ayrı kavram (karıştırılmaz):
//      1. Kutu toleransı (layout tolerance)   — kutu, tasarım yüksekliğinin %10'una kadar büyüyebilir; fazlası raporlanır (yine büyür).
//      2. Tuval toleransı (canvas tolerance)   — tuval, tasarım boyunun en çok %5'i kadar uzayabilir (yerleşim rezervi).
//      3. Konferans sınırı (conference limit)  — seçilen toplantının fiziksel ölçüsü; taşma %0.
//  • Kutular çakışmaz; bir kutu büyürse altındakiler kayar; gerekirse taşınabilir paneller en kısa sütuna taşınır.
//  • Sığmazsa alternatif yerleşim önerilir (Portrait, daha büyük ölçü, panel ayırma); hiçbir şey sessizce kırpılmaz.
// Birimler: mm. Metin yükseklikleri çağıran tarafından (sabit puntoda) ölçülüp mm'ye çevrilerek verilir.

export const SURUM = 'poster-yerlesim/0.1.0 (2026-11-29)';
export const TOLERANS = { kutuBuyume: 0.10, tuvalRezerv: 0.05, konferansTasma: 0 };
const IN = 25.4;
// Toplantı ölçüleri — kullanıcının 2026-11-29'da ilettiği yönergeler (bu oturumda bağımsız doğrulanmadı; kaynak bağlantıları kayıtlı).
export const KONFERANS = {
  'SSA-2025': { ad: 'SSA 2025', genislik: 91 * IN, yukseklik: 44.75 * IN, kenar: 0, kaynak: 'https://www.seismosoc.org/meetings/presenter-information/', not: 'kullanılabilir pano alanı 91 × 44,75 in (G × Y)' },
  'AGU-2023': { ad: 'AGU Fall Meeting 2023', genislik: 72 * IN, yukseklik: 48 * IN, kenar: 1 * IN, kaynak: 'https://www.agu.org/Fall-Meeting-2023/Pages/Present/Presenter-Resources', not: 'en çok 72 × 48 in, 1 in kenar boşluğu' },
  'AGU-2026': { ad: 'AGU 2026', genislik: null, yukseklik: null, kenar: null, kaynak: 'https://www.agu.org/annual-meeting', not: 'iki sunum bir pano yüzünü paylaşıyor; ölçü yayımlanınca girilmeli' },
};
// Tasarım modları (toplantı ölçüsü değil, EQ-Live seçenekleri)
export const MODLAR = {
  dinamik: { ad: 'Dinamik', genislik: 1189, yukseklik: null, sutun: 3 },          // yükseklik içerikten; genişlik A0 yatay
  landscape: { ad: 'AGU/SSA Landscape', genislik: 1189, yukseklik: 841, sutun: 3 },   // A0 yatay oranı başlangıç
  portrait: { ad: 'AGU/SSA Portrait', genislik: 841, yukseklik: 1189, sutun: 2 },
};

// paneller: [{ id, sutun, tasarim (mm), gereken (mm), tasinabilir? }]
// o: { genislik, yukseklik|null, ust (başlık şeridi mm), alt (alt şerit mm), bosluk (mm), kenar (mm), sutun, konferans? }
export function yerlestir(paneller, o) {
  const T = { ...TOLERANS, ...(o.tolerans || {}) }, gap = o.bosluk ?? 12, kenar = o.kenar ?? 15, ust = o.ust ?? 120, alt = o.alt ?? 0;
  const K = o.konferans ? KONFERANS[o.konferans] : null;
  const limitY = K && K.yukseklik ? K.yukseklik - 2 * (K.kenar || 0) : Infinity, limitX = K && K.genislik ? K.genislik - 2 * (K.kenar || 0) : Infinity;
  const rapor = { uyarilar: [], tolerans: T, konferans: K ? K.ad : null, surum: SURUM };
  if (o.genislik > limitX + 1e-9) return { ok: false, neden: 'genislik_konferans_siniri', rapor, alternatifler: ['portrait', 'daha_kucuk_genislik'] };
  // 1) Kutu büyümesi: her panel en az tasarım yüksekliğinde, gerekirse içeriğe kadar büyür (küçültme YOK)
  const P = paneller.map(p => { const h = Math.max(p.tasarim, p.gereken), b = p.tasarim > 0 ? h / p.tasarim - 1 : 0;
    if (b > T.kutuBuyume + 1e-9) rapor.uyarilar.push({ tur: 'kutu_toleransi_asildi', id: p.id, buyume: +b.toFixed(3) });
    return { ...p, h, buyume: +b.toFixed(3) }; });
  const ns = o.sutun, sutunH = k => P.filter(p => p.sutun === k).reduce((a, p) => a + p.h, 0) + gap * Math.max(0, P.filter(p => p.sutun === k).length - 1);
  // Tasarım içerik yüksekliği (nominal tuvalden) ve izinli üst sınırlar
  const nomIc = o.yukseklik ? o.yukseklik - ust - alt - 2 * kenar : null;
  const enYuksekSutun = () => Math.max(...Array.from({ length: ns }, (_, k) => sutunH(k)));
  // 2) Denge: en uzun sütun nominali aşıyorsa taşınabilir panelleri en kısa sütuna taşı (yalnız iyileştiriyorsa)
  if (nomIc !== null) for (let it = 0; it < 6 && enYuksekSutun() > nomIc + 1e-9; it++) {
    const hs = Array.from({ length: ns }, (_, k) => sutunH(k)), uz = hs.indexOf(Math.max(...hs)), ks = hs.indexOf(Math.min(...hs));
    const aday = P.filter(p => p.sutun === uz && p.tasinabilir).sort((a, b) => b.h - a.h).find(p => Math.max(hs[uz] - p.h - gap, hs[ks] + gap + p.h) < hs[uz]);   // yalnız en uzun sütunu kısaltıyorsa
    if (!aday) break; aday.sutun = ks; rapor.uyarilar.push({ tur: 'panel_tasindi', id: aday.id, sutun: ks });
  }
  const gerekIc = enYuksekSutun();
  // 3) Tuval yüksekliği: dinamik modda içerikten; sabit modda nominal, gerekirse rezerv kadar uzar
  let H;
  if (o.yukseklik == null) H = gerekIc + ust + alt + 2 * kenar;
  else { H = o.yukseklik; const fark = gerekIc - nomIc;
    if (fark > 1e-9) { const izin = o.yukseklik * T.tuvalRezerv; if (fark <= izin + 1e-9) { H = o.yukseklik + fark; rapor.uyarilar.push({ tur: 'tuval_uzadi', mm: +fark.toFixed(1), oran: +(fark / o.yukseklik).toFixed(3) }); }
      else return { ok: false, neden: 'tuval_rezervi_yetmedi', gerekli: +(fark / o.yukseklik).toFixed(3), rapor, alternatifler: alternatifler(o) }; } }
  // 4) Konferans sınırı: %0 taşma
  if (H > limitY + T.konferansTasma * limitY + 1e-9) return { ok: false, neden: 'konferans_siniri', gerekliYukseklik: +H.toFixed(1), sinir: +limitY.toFixed(1), rapor, alternatifler: alternatifler(o) };
  // 5) Konumlar (çakışmasız, üstten alta)
  const W = o.genislik, sw = (W - 2 * kenar - gap * (ns - 1)) / ns, kutular = [];
  for (let k = 0; k < ns; k++) { let y = kenar + ust; P.filter(p => p.sutun === k).forEach(p => { kutular.push({ id: p.id, x: +(kenar + k * (sw + gap)).toFixed(2), y: +y.toFixed(2), w: +sw.toFixed(2), h: +p.h.toFixed(2), buyume: p.buyume }); y += p.h + gap; }); }
  return { ok: true, tuval: { genislik: W, yukseklik: +H.toFixed(1) }, kutular, rapor };
}
function alternatifler(o) { const a = []; if (o.sutun >= 3) a.push('portrait'); a.push('daha_buyuk_olcu_ya_da_dinamik', 'paneli_ayri_sayfaya_tasima'); return a; }

// Doğrulama: çakışma yok, tuval/konferans sınırı içinde, hiçbir kutu tasarımından küçük değil
export function dogrula(sonuc, paneller, o = {}) {
  if (!sonuc.ok) return { temiz: true, not: 'yerleşim yapılmadı (alternatif önerildi)' };
  const K = sonuc.kutular, hata = [];
  for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = K[i], b = K[j];
    if (a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6) hata.push(`cakisma:${a.id}/${b.id}`); }
  K.forEach(k => { if (k.y + k.h > sonuc.tuval.yukseklik + 1e-6) hata.push(`tuval_disi:${k.id}`); const p = paneller.find(q => q.id === k.id); if (k.h + 0.01 < Math.max(p.tasarim, p.gereken)) hata.push(`kucultuldu:${k.id}`); /* 0,01 mm: kutu konumları 2 basamağa yuvarlanır */ });
  return { temiz: hata.length === 0, hata };
}
