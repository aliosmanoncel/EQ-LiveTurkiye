// EQ-Live dinamik poster başlığı — saf modül (2026-11-29). SİTEYE BAĞLI DEĞİL; yalnız verilen değerlerden metin üretir.
// İlke: bölge adı UYDURULMAZ. Ad, açık bir kaynak zincirinden alınır ve kaynağı başlık altında yazılır:
//   1) kullanıcı girdisi (sitenin "Bölge adı" alanı)  2) seçili literatür bölgesi (sitenin Araştırma Bölgesi etiketi)
//   3) katalogdaki Flinn–Engdahl bölge adı (EMSC/ISC "place" alanı; olayların ≥ %50'si aynı bölgedeyse)  4) koordinat kutusu.
// Başlık türü veriden belirlenir: seyrek tarihsel dönem varsa "Tarihsel ve güncel", yoksa "Aletsel dönem".
// İstatistikler (N, Mmaks, Mc, b, %95 GA) sitenin kendi değerlerinden gelir; burada yeniden hesaplanmaz.

const FE_TR = { 'CENTRAL TURKEY': 'Orta Türkiye', 'WESTERN TURKEY': 'Batı Türkiye', 'EASTERN TURKEY': 'Doğu Türkiye', 'TURKEY': 'Türkiye',
  'SEA OF MARMARA': 'Marmara Denizi', 'AEGEAN SEA': 'Ege Denizi', 'BLACK SEA': 'Karadeniz', 'TURKEY-SYRIA BORDER REGION': 'Türkiye–Suriye sınır bölgesi',
  'TURKEY-IRAN BORDER REGION': 'Türkiye–İran sınır bölgesi', 'DODECANESE ISLANDS, GREECE': 'Onikiadalar (Yunanistan)', 'CYPRUS REGION': 'Kıbrıs bölgesi' };
const baslikHarf = s => s.toLowerCase().replace(/(^|[\s\-(,])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const sayiTR = (v, d) => (+v).toFixed(d).replace('.', ',');
const sayiD = (v, d, en) => en ? (+v).toFixed(d) : sayiTR(v, d);
const yil = t => new Date(t).getUTCFullYear();

// Flinn–Engdahl çoğunluk adı: places = ['CENTRAL TURKEY', ...]; pay ≥ esik değilse null
export function feAdi(places, esik = 0.5) {
  const c = new Map(); let n = 0;
  for (const p of places) { if (!p) continue; const k = String(p).trim().toUpperCase(); if (!k) continue; n++; c.set(k, (c.get(k) || 0) + 1); }
  if (!n) return null; const [k, v] = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
  return v / n >= esik ? { fe: k, pay: v / n, tr: FE_TR[k] || baslikHarf(k), en: baslikHarf(k) } : null;
}

export function koordinatMetni(bb, en) {   // bb: [latMin, latMax, lonMin, lonMax]
  const f = v => sayiD(Math.abs(v), 2, en), ns = v => v >= 0 ? (en ? 'N' : 'K') : (en ? 'S' : 'G'), ew = v => v >= 0 ? (en ? 'E' : 'D') : (en ? 'W' : 'B');
  return `${f(bb[0])}–${f(bb[1])}° ${ns(bb[1])}, ${f(bb[2])}–${f(bb[3])}° ${ew(bb[3])}`;
}

// girdi: { kullanici, literatur, places[], bb, kapsam (kapsam.mjs çıktısı), gr ({mc,b,lo,hi,n}), mmaks ({m, t, tur}), kaynaklar[], dil }
export function baslikUret(g) {
  const en = g.dil === 'en', L = (tr, e) => en ? e : tr, K = g.kapsam;
  let ad = null, adKaynagi = null;
  if (g.kullanici && g.kullanici.trim()) { ad = g.kullanici.trim(); adKaynagi = L('kullanıcı girdisi', 'user input'); }
  else if (g.literatur && g.literatur.trim()) { ad = g.literatur.trim(); adKaynagi = L('seçili literatür bölgesi', 'selected literature region'); }
  else { const fe = feAdi(g.places || []); if (fe) { ad = en ? fe.en : fe.tr; adKaynagi = L(`katalogdaki Flinn–Engdahl bölgesi (olayların %${Math.round(fe.pay * 100)}'i)`, `catalogue Flinn–Engdahl region (${Math.round(fe.pay * 100)}% of events)`); } }
  if (!ad) { ad = koordinatMetni(g.bb, en); adKaynagi = L('koordinat kutusu (ad kaynağı yok)', 'coordinate box (no name source)'); }
  const y0 = yil(K.katalog.t0), y1 = yil(K.katalog.t1), donem = y0 === y1 ? `${y0}` : `${y0}–${y1}`;
  const tur = K.seyrek ? L('Tarihsel ve güncel deprem analizi', 'Historical and recent earthquake analysis') : L('Aletsel dönem deprem analizi', 'Instrumental-period earthquake analysis');
  const baslik = `${ad} – ${tur} (${donem})`;
  // Alt başlık: yalnız mevcut değerler; eksik değer yazılmaz (tahmin yok)
  const p = [];
  p.push(`${L('Bölge', 'Region')}: ${koordinatMetni(g.bb, en)}`);
  p.push(`${L('Katalog', 'Catalogue')}: ${(g.kaynaklar || []).join(' + ') || '—'}, ${K.katalog.n.toLocaleString(en ? 'en-GB' : 'tr-TR')} ${L('olay', 'events')}`);
  if (K.seyrek) p.push(`${L('Seyrek tarihsel dönem', 'Sparse historical period')} ${yil(K.seyrek.t0)}–${yil(K.seyrek.t1)} (${K.seyrek.n} ${L('kayıt', 'records')})`);
  p.push(`${L('Yoğun kayıt dönemi', 'Dense-record period')} ${yil(K.yogun.t)}–${y1}`);
  if (g.mmaks) p.push(`M${L('maks', 'max')} ${sayiD(g.mmaks.m, 1, en)}${g.mmaks.tur ? ` (${g.mmaks.tur})` : ''}, ${new Date(g.mmaks.t).toISOString().slice(0, 10)}`);
  if (g.gr && Number.isFinite(g.gr.mc)) p.push(`Mc = ${sayiD(g.gr.mc, 1, en)}`);
  if (g.gr && Number.isFinite(g.gr.b)) p.push(`b = ${sayiD(g.gr.b, 2, en)}${Number.isFinite(g.gr.lo) && Number.isFinite(g.gr.hi) ? ` (${L('%95 GA', '95% CI')}: ${sayiD(g.gr.lo, 2, en)}–${sayiD(g.gr.hi, 2, en)})` : ''}${Number.isFinite(g.gr.n) ? `, N(M ≥ Mc) = ${g.gr.n}` : ''}`);
  return { baslik, altBaslik: p.join(' · '), ad, adKaynagi, adNotu: `${L('Bölge adı kaynağı', 'Region-name source')}: ${adKaynagi}`, donem };
}
