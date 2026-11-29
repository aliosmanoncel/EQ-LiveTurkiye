// EQ-Live Derinlik–Zaman prototipi — panel (2026-11-29). SİTEYE BAĞLI DEĞİL: index.html değişmez.
// kur(w): sitenin penceresine (prototip.html içindeki iframe) çalışma anında bağlanır ve mevcut M–t grafiğinin (#tmSvg) ALTINA
// derinlik–zaman panelini ekler. M–t'ye dokunmaz (DOM'u okunur, değiştirilmez).
//  • Aynı olaylar: sitenin M–t listesi (lastTmEvList) ve aynı deterministik örnekleme (timeBalancedSample, VISUAL_SAMPLE_CAP).
//  • Aynı zaman ekseni: M–t noktalarının konumlarından x = a + b·t doğrusal eşlemesi çıkarılır (aynı PAD_L / genişlik).
//  • Aynı seçim: noktaya tıklamak sitenin tmSelectPoint(t, m) işlevini çağırır; M–t'den yapılan seçim derinlik panelinde işaretlenir.
//  • Eksik derinlik 0 km'ye ÇİZİLMEZ (alt şerit); tam 0 km "belirsiz" işaretiyle; olası sabit derinlik içi boş; dep_q=C kesikli.
//  • Kaynak/dönem şeridi (üstte), derinlik histogramı (sağda), bilimsel yorum sınırları (altta).
import { siniflandir, SURUM as KSURUM } from './derinlik_kalite.mjs';
export const SURUM = 'derinlik-panel/0.1.0 (2026-11-29)';
const W = 660, PAD_L = 40, PAD_R = 14, PLOT_W = W - PAD_L - PAD_R, SERIT = 16, PT = SERIT + 8, PLOT_H = 170, EKS = 18, ALT = 22, H = PT + PLOT_H + EKS + ALT;
const renk = m => m >= 5 ? '#ef4444' : m >= 4 ? '#f97316' : m >= 2.5 ? '#eab308' : '#06b6d4';   // M–t ile aynı sınıflar
const KR = { EMSC: '#2563eb', ISC: '#7c3aed', 'ISC-GEM': '#9333ea', USGS: '#059669', AFAD: '#dc2626', KANDILLI: '#b45309' };

export function kur(w, o = {}) {
  const d = w.document, tm = d.getElementById('tmSvg'); if (!tm) throw new Error('tmSvg yok');
  const tmR = tm.getBoundingClientRect();
  const liste = w.eval('lastTmEvList') || [], cap = w.eval('VISUAL_SAMPLE_CAP'), ornek = w.timeBalancedSample(liste, cap);
  // M–t noktalarından zaman eşlemesi (ve aynı olay doğrulaması)
  const nokta = [...tm.querySelectorAll('circle[onclick^="tmSelectPoint"]')].map(c => ({ x: +c.getAttribute('cx'), t: +(c.getAttribute('onclick').match(/tmSelectPoint\((-?[0-9.e+]+)/) || [])[1] }));
  const ic = nokta.filter(p => p.x > PAD_L + 0.5 && p.x < W - PAD_R - 0.5).sort((a, b) => a.t - b.t), p1 = ic[0], p2 = ic[ic.length - 1];
  const b = (p2.x - p1.x) / (p2.t - p1.t), a = p1.x - b * p1.t, t0 = (PAD_L - a) / b, t1 = (PAD_L + PLOT_W - a) / b;
  const X = t => PAD_L + Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) * PLOT_W;
  const ayniOlaylar = nokta.length === ornek.length && nokta.every((p, i) => p.t === ornek[i].time.getTime());
  // Sınıflandırma: ham dep (değiştirilmeden); kaynak e.src, yoksa o.kaynak
  // Sınıflandırma BÜTÜN M–t listesi üzerinden (kaynak+dönem grupları kararlı olsun); örneklemdeki olaylar aynı nesnelerdir
  const KT = siniflandir(liste.map(e => ({ time: e.time, dep: e.dep, src: e.src || o.kaynak, dep_q: e.dep_q })), { kaynak: o.kaynak }), sMap = new Map(liste.map((e, i) => [e, KT.siniflar[i]]));
  const K = { ozet: KT.ozet, siniflar: ornek.map(e => sMap.get(e)), sayac: ornek.reduce((a2, e) => { const c = sMap.get(e).sinif; a2[c] = (a2[c] || 0) + 1; return a2; }, {}), sayacTum: KT.sayac };
  const sayilar = ornek.filter((e, i) => ['olcum', 'olasi_sabit', 'dusuk_kalite'].includes(K.siniflar[i].sinif)).map(e => +e.dep).sort((p, q) => p - q);
  const p99 = sayilar.length ? sayilar[Math.floor(0.99 * (sayilar.length - 1))] : 30, DMAX = Math.max(30, Math.ceil(p99 / 10) * 10);
  const Y = z => PT + Math.min(1, Math.max(0, z / DMAX)) * PLOT_H, derinDisi = sayilar.filter(z => z > DMAX).length;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // Kaynak/dönem şeridi (tam M–t listesinden)
  const kd = new Map(); liste.forEach(e => { const k = String(e.src || o.kaynak || 'katalog').toUpperCase(), t = e.time.getTime(); const v = kd.get(k) || { n: 0, a: t, b: t }; v.n++; v.a = Math.min(v.a, t); v.b = Math.max(v.b, t); kd.set(k, v); });
  let serit = ''; [...kd].sort((p, q) => p[1].a - q[1].a).forEach(([k, v], i) => { const xa = X(v.a), xb = Math.max(X(v.b), xa + 2), c = KR[k] || '#64748b', y0 = 3 + (i % 2) * 0;
    serit += `<rect x="${xa.toFixed(1)}" y="${y0}" width="${(xb - xa).toFixed(1)}" height="${SERIT - 6}" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="0.6"><title>${k}: ${new Date(v.a).getUTCFullYear()}–${new Date(v.b).getUTCFullYear()}, ${v.n} olay</title></rect>`
      + `<text x="${(xa + 3).toFixed(1)}" y="${y0 + 8}" font-size="7.5" fill="${c}">${k} ${new Date(v.a).getUTCFullYear()}–${new Date(v.b).getUTCFullYear()} (${v.n})</text>`; });
  // Noktalar
  let pts = '', eksik = '';
  const yazT = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  ornek.forEach((e, i) => { const S = K.siniflar[i], m = e.mw ?? e.mag, t = e.time.getTime(), x = X(t).toFixed(1), r = (1.2 + m * 0.55).toFixed(1), c = renk(m);
    const ip = `${yazT(t)} · M${m.toFixed(1)}${e.mtype ? ' (' + esc(e.mtype) + ')' : ''} · derinlik ${S.sinif === 'eksik' ? 'yok' : (+e.dep).toFixed(1) + ' km'} [${S.sinif}${S.gerekce.length ? ': ' + S.gerekce.join(' + ') : ''}] · ${(+e.lat).toFixed(3)}°K ${(+e.lon).toFixed(3)}°D · ${esc(e.src || o.kaynak || '')}`;
    const on = `onclick="tmSelectPoint(${t},${m.toFixed(2)})" data-t="${t}" style="cursor:pointer"`;
    if (S.sinif === 'eksik') { eksik += `<line x1="${x}" x2="${x}" y1="${PT + PLOT_H + EKS + 4}" y2="${PT + PLOT_H + EKS + 14}" stroke="${c}" stroke-width="1.2" ${on}><title>${ip}</title></line>`; return; }
    const y = Y(+e.dep).toFixed(1);
    if (S.sinif === 'sifir_belirsiz') pts += `<path d="M${x} ${+y - 3}l3 3-3 3-3-3z" fill="none" stroke="#475569" stroke-width="0.9" ${on}><title>${ip}</title></path>`;
    else if (S.sinif === 'olasi_sabit') pts += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="1.1" ${on}><title>${ip}</title></circle>`;
    else if (S.sinif === 'dusuk_kalite') pts += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-dasharray="1.5,1.2" stroke-width="0.8" ${on}><title>${ip}</title></circle>`;
    else pts += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="0.7" stroke="#111" stroke-width="0.4" ${on}><title>${ip}</title></circle>`; });
  // Eksenler
  let ax = `<line x1="${PAD_L}" y1="${PT}" x2="${PAD_L}" y2="${PT + PLOT_H}" stroke="#555"/><line x1="${PAD_L}" y1="${PT + PLOT_H}" x2="${W - PAD_R}" y2="${PT + PLOT_H}" stroke="#555"/>`;
  for (let z = 0; z <= DMAX; z += DMAX <= 40 ? 10 : 20) ax += `<line x1="${PAD_L}" x2="${W - PAD_R}" y1="${Y(z)}" y2="${Y(z)}" stroke="#2a2a2a" stroke-width="0.5"/><text x="${PAD_L - 6}" y="${Y(z) + 3}" fill="#888" font-size="9" text-anchor="end">${z}</text>`;
  const y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear(), ad = Math.max(1, Math.ceil((y1 - y0) / 8));
  for (let y = Math.ceil(y0 / ad) * ad; y <= y1; y += ad) { const x = X(Date.UTC(y, 0, 1)); ax += `<text x="${x.toFixed(1)}" y="${PT + PLOT_H + 12}" fill="#888" font-size="9" text-anchor="middle">${y}</text>`; }
  ax += `<text x="10" y="${PT + PLOT_H / 2}" fill="#9ab0c5" font-size="9" transform="rotate(-90 10 ${PT + PLOT_H / 2})" text-anchor="middle">Derinlik (km)</text>`
    + `<text x="${PAD_L}" y="${PT + PLOT_H + EKS + 12}" fill="#9ab0c5" font-size="8" text-anchor="end">yok →</text>`;
  const svg = `<svg id="derinlikSvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:auto">${serit}${ax}${pts}${eksik}<g id="derinlikSec"></g></svg>`;
  // Histogram (kullanıcı kararı 10:43): sabit aralıklar; ölçülmüş / olası sabit / düşük kalite ayrı renk; BÜTÜN M–t listesi (özetle aynı payda)
  const ARALIK = [[0, 5], [5, 10], [10, 15], [15, 20], [20, 30], [30, 50], [50, Infinity]], RK = { olcum: '#64748b', olasi_sabit: '#ea580c', dusuk_kalite: '#a3a3a3' };
  const hs = ARALIK.map(() => ({ olcum: 0, olasi_sabit: 0, dusuk_kalite: 0 })); let hN = 0;
  liste.forEach(e => { const c = sMap.get(e).sinif; if (!(c in RK)) return; const z = +e.dep, k = ARALIK.findIndex(([a2, b2]) => z >= a2 && z < b2); if (k >= 0) { hs[k][c]++; hN++; } });
  const hMax = Math.max(1, ...hs.map(h => h.olcum + h.olasi_sabit + h.dusuk_kalite));
  const hist = `<div id="derinlikHist" style="flex:1 1 220px;min-width:220px;max-width:360px;font-size:11px;color:#cbd5e1"><div style="margin-bottom:3px;color:#9ab0c5">Derinlik dağılımı (${liste.length} olay; derinliği olan ${hN})</div>`
    + ARALIK.map(([a2, b2], k) => { const h = hs[k], t2 = h.olcum + h.olasi_sabit + h.dusuk_kalite, bw = v => (100 * v / hMax).toFixed(2);
      return `<div style="display:flex;align-items:center;gap:6px;margin:2px 0"><span style="width:64px;text-align:right;flex:none">${b2 === Infinity ? `> ${a2}` : `${a2}–${b2}`} km</span><span style="flex:1;display:flex;height:11px;background:#1f2937">`
        + `<span title="ölçülmüş ${h.olcum}" style="width:${bw(h.olcum)}%;background:${RK.olcum}"></span><span title="olası sabit ${h.olasi_sabit}" style="width:${bw(h.olasi_sabit)}%;background:${RK.olasi_sabit}"></span><span title="düşük kalite ${h.dusuk_kalite}" style="width:${bw(h.dusuk_kalite)}%;background:${RK.dusuk_kalite}"></span></span>`
        + `<span style="width:78px;flex:none">${t2} (%${(100 * t2 / Math.max(1, hN)).toFixed(0)})</span></div>`; }).join('')
    + `<div style="margin-top:3px"><span style="color:${RK.olcum}">■</span> ölçülmüş · <span style="color:${RK.olasi_sabit}">■</span> olası sabit · <span style="color:${RK.dusuk_kalite}">■</span> düşük kalite</div></div>`;
  const histKontrol = hs.reduce((a2, h) => a2 + h.olcum + h.olasi_sabit + h.dusuk_kalite, 0) === hN && hN === (K.sayacTum.olcum || 0) + (K.sayacTum.olasi_sabit || 0) + (K.sayacTum.dusuk_kalite || 0);
  const n = ornek.length, N = liste.length, T2 = K.sayacTum, yz = v => (100 * (v || 0) / Math.max(1, N)).toFixed(1);
  const sinifToplam = ['olcum', 'olasi_sabit', 'dusuk_kalite', 'sifir_belirsiz', 'eksik'].reduce((a2, c) => a2 + (T2[c] || 0), 0);
  const ozet = `<b>Toplam katalog olayı (M–t listesi):</b> ${N} · <b>çizilen:</b> ${n}${N > n ? ' (görsel örnekleme; sınıflar tüm listeden)' : ''} · <b>ölçülmüş derinlik:</b> ${T2.olcum || 0} (%${yz(T2.olcum)}) · <b>olası sabit:</b> ${T2.olasi_sabit || 0} (%${yz(T2.olasi_sabit)}) · <b>düşük kalite:</b> ${T2.dusuk_kalite || 0} (%${yz(T2.dusuk_kalite)}) · <b>0 km (belirsiz):</b> ${T2.sifir_belirsiz || 0} · <b>eksik derinlik:</b> ${T2.eksik || 0}${derinDisi ? ` · ${derinDisi} çizilen olay > ${DMAX} km (eksen sınırında)` : ''}`;
  const sabitListe = K.ozet.filter(g => g.olasiSabit.length).map(g => `${g.kaynak} ${g.donem}: ${g.olasiSabit.map(v => `${v.deger} km (%${(100 * v.pay).toFixed(0)})`).join(', ')}`).join(' · ');
  const not = `<b>Gösterim:</b> dolu nokta ölçülmüş derinlik; içi boş nokta olası sabit derinlik (kaynak ve dönem içinde %5'ten sık ve yerel tepe); kesikli dış çizgi düşük kaliteli çözüm (ISC-GEM dep_q = C); ◇ tam 0 km (eksik değerle karışabilir); alt şerit derinliği olmayan olaylar. Olası sabit değerler: ${sabitListe || 'yok'}.<br><b>Yorum sınırı:</b> Derinlik–zaman dağılımı katalog kaynağına, ağ geometrisine ve konumlama yöntemine bağlıdır; sabitlenmiş ya da yuvarlanmış derinlikler yapay kümeler oluşturur. Bu grafik tek başına deprem göçünü, kırılma ilerlemesini ya da fiziksel bir mekanizmayı göstermez.`;
  let kap = d.getElementById('derinlikPanel'); if (!kap) { kap = d.createElement('div'); kap.id = 'derinlikPanel'; tm.insertAdjacentElement('afterend', kap); }
  kap.style.cssText = 'margin:4px 0 0;font-size:.68rem;color:#9ab0c5;line-height:1.4';
  // Histogram: yer varsa SAĞDA; panel dar ise (Time-Mag kenar paneli, mobil) derinlik grafiğinin ALTINDA. Derinlik grafiği her zaman
  // M–t ile aynı genişlikte ve sol kenarda kalır (zaman ekseni hizası bozulmaz).
  const ebeveyn = (tm.parentElement && tm.parentElement.clientWidth) || tmR.width, sagda = ebeveyn >= tmR.width + 120;
  kap.innerHTML = `<div style="display:flex;flex-wrap:${sagda ? 'nowrap' : 'wrap'};align-items:flex-start;gap:4px;margin-left:${(tmR.left - (tm.parentElement ? tm.parentElement.getBoundingClientRect().left : 0)).toFixed(0)}px"><div style="width:${tmR.width.toFixed(0)}px">${svg}</div>${hist}</div><div id="derinlikOzet" style="margin-top:2px">${ozet}</div><div style="margin-top:2px">${not}</div>`;
  // Seçim: sitenin tmSelectPoint'i sarılır (özgün davranış korunur); seçilen olay derinlik panelinde halkayla işaretlenir
  if (!w.__tmSelOzgun) { w.__tmSelOzgun = w.tmSelectPoint; w.tmSelectPoint = function (t, m) { const r = w.__tmSelOzgun.apply(this, arguments); try { isaretle(w, t); } catch (e) {} return r; }; }
  const rapor = { histogramSagda: sagda, histogram: hs.map((h, k) => ({ aralik: ARALIK[k][1] === Infinity ? `>${ARALIK[k][0]}` : `${ARALIK[k][0]}-${ARALIK[k][1]}`, ...h })), payda: { N, sinifToplam, tutarli: sinifToplam === N, histogram: histKontrol }, surum: SURUM, kalite: KSURUM, n, nTum: liste.length, sayacTum: K.sayacTum, ayniOlaylar, mtNokta: nokta.length, eksen: { t0: new Date(t0).toISOString(), t1: new Date(t1).toISOString() }, dmax: DMAX, sayac: K.sayac, ozet: K.ozet, derinDisi };
  w.__derinlikRapor = rapor; return rapor;
}
function isaretle(w, t) { const d = w.document, g = d.getElementById('derinlikSec'), el = d.querySelector(`#derinlikSvg [data-t="${t}"]`); if (!g) return; g.innerHTML = '';
  if (!el) return; const bb = el.getBBox(); g.innerHTML = `<circle cx="${(bb.x + bb.width / 2).toFixed(1)}" cy="${(bb.y + bb.height / 2).toFixed(1)}" r="6" fill="none" stroke="#f8fafc" stroke-width="1.6"/>`; }
