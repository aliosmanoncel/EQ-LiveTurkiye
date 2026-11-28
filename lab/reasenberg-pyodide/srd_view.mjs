// srd_view.mjs — Aşama 2: S/R/D görünümü (harita katmanı + panel içi grafik). YALNIZ GÖRSEL.
//
// İlke: regionEvents, GK74 süzgeci ve sitenin bütün istatistikleri (Zaman–Magnitüd, b(t), Mc, G–R)
// DEĞİŞMEZ. Ana Zaman–Magnitüd grafiğine dokunulmaz: onun noktalarını Reasenberg'e göre süzüp
// istatistiğini ham bırakmak N uyuşmazlığını yeniden yaratırdı. Bu modül yalnız:
//   • Reasenberg görünümü seçiliyken bölge işaretlerini gizleyip yerine S/R/D katmanını çizer,
//   • panel içinde seçili görünümün zaman–büyüklük (ya da temsilciden geçen süre) grafiğini çizer.
// Hiçbir b, Mc ya da oran hesaplanmaz; seçili görünüme göre istatistik Aşama 3'ün (katalog başına
// uygunluk kapıları) işidir.

import { VIEWS, selectRoles, lagDays } from './partition.mjs';

export const COL = { S: '#60a5fa', R: '#f87171', D: '#fbbf24' };
const AD = { S: 'Tekil (S)', R: 'Küme temsilcisi (R)', D: 'Bağımlı (D)' };
const SUB = { 'D-': 'D⁻ temsilciden önce', 'D+': 'D⁺ temsilciden sonra', 'D0': 'D⁰ temsilciyle aynı an' };
export const V = { view: 'off', links: false, axis: 'time', layer: null };
const f = n => (+n).toLocaleString('tr-TR');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tOf = ev => id => { const e = ev.get(id); return e ? Date.parse(e.time) : NaN; };

// ── Panel denetimleri ───────────────────────────────────────────────────────
export function controlsHtml(p) {
  if (!p) return '';
  const opt = (k, ad) => `<option value="${k}"${V.view === k ? ' selected' : ''}>${ad}</option>`;
  return `<div style="margin-top:5px;border-top:1px solid #334;padding-top:4px"><b>Görünüm (harita + grafik)</b>` +
    `<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:2px">` +
    `<select id="rbView" style="background:#111;color:#ddd;border:1px solid #444;border-radius:4px;font-size:.74rem">` +
    opt('off', 'Kapalı (bölge işaretleri)') + Object.entries(VIEWS).map(([k, v]) => opt(k, v.ad)).join('') + `</select>` +
    `<label title="Her bağımlı olaydan kümesinin temsilcisine ince çizgi"><input type="checkbox" id="rbLinks"${V.links ? ' checked' : ''}> D→R bağı</label></div>` +
    `<div id="rbViewBody"></div></div>`;
}

// ── Harita katmanı ──────────────────────────────────────────────────────────
function popup(x, e, p, ev) {
  const c = x.cid >= 0 ? p.clusters.find(k => k.cid === x.cid) : null;
  const lag = lagDays(p, x, tOf(ev));
  return `<b style="color:${COL[x.cls]}">${AD[x.cls]}</b>${x.sub ? ` · ${SUB[x.sub]}` : ''}` +
    `<br>M ${(+e.mag).toFixed(1)}${e.mtype ? ' ' + esc(e.mtype) : ''} · ${e.dep == null ? 'derinlik —' : (+e.dep).toFixed(0) + ' km'}` +
    `<br><span style="color:#666">${esc(String(e.time).slice(0, 19).replace('T', ' '))} UTC</span>` +
    (c ? `<br>Küme ${c.cid}: pencerede ${f(c.nWin)} olay, ${f(c.nD)} bağımlı${c.repInWindow ? '' : ' · temsilci pencere dışında (geri tampon)'}` : '') +
    (lag != null ? `<br>Temsilciye göre ${lag >= 0 ? '+' : ''}${lag < 1 && lag > -1 ? (lag * 24).toFixed(1) + ' saat' : lag.toFixed(1) + ' gün'}` : '') +
    `<br><span style="color:#888">Reasenberg rolü; fiziksel öncü/artçı sınıflaması değildir.</span>`;
}

export function applyMap(p, ev) {
  if (V.layer) { map.removeLayer(V.layer); V.layer = null; }
  const base = typeof regionLayer !== 'undefined' ? regionLayer : null;
  if (V.view === 'off' || !p) { if (base && !map.hasLayer(base)) map.addLayer(base); return; }
  if (base && map.hasLayer(base)) map.removeLayer(base);
  const sel = selectRoles(p, V.view);
  const nD = new Map(p.clusters.map(c => [c.cid, c.nD]));
  const renderer = L.canvas({ padding: 0.3 });
  const g = L.layerGroup();
  if (V.links && sel.some(x => x.cls === 'D')) {
    const rep = new Map(p.clusters.map(c => [c.cid, c.rep]));
    for (const x of sel) {
      if (x.cls !== 'D') continue;
      const a = ev.get(x.id), b = ev.get(rep.get(x.cid));
      if (a && b) L.polyline([[a.lat, a.lon], [b.lat, b.lon]], { renderer, color: COL.D, weight: 0.6, opacity: 0.45, interactive: false }).addTo(g);
    }
  }
  // Çizim sırası: D, S, sonra R üstte
  for (const cls of ['D', 'S', 'R']) for (const x of sel) {
    if (x.cls !== cls) continue;
    const e = ev.get(x.id); if (!e) continue;
    const r = cls === 'R' ? 4 + 1.6 * Math.log2(1 + (nD.get(x.cid) || 0)) : 3;
    L.circleMarker([e.lat, e.lon], { renderer, radius: r, color: cls === 'R' ? '#fff' : COL[cls], weight: cls === 'R' ? 1.2 : 0.6,
      fillColor: COL[cls], fillOpacity: cls === 'R' ? 0.9 : 0.65 }).bindPopup(popup(x, e, p, ev)).addTo(g);
  }
  V.layer = g.addTo(map);
}

// ── Panel içi grafik (SVG) ──────────────────────────────────────────────────
// x: takvim zamanı ya da (yalnız D) temsilciden geçen süre, log10 gün. y: büyüklük. İstatistik yok.
export function chartSvg(p, ev, W = 244, H = 132) {
  const sel = selectRoles(p, V.view);
  const lagMode = V.axis === 'lag' && V.view === 'dependent';
  const T = tOf(ev);
  const pts = [];
  for (const x of sel) {
    const e = ev.get(x.id); if (!e) continue;
    let xv = T(x.id);
    if (lagMode) { const l = lagDays(p, x, T); if (!(l > 0)) continue; xv = Math.log10(l); }
    if (Number.isFinite(xv) && Number.isFinite(+e.mag)) pts.push({ x: xv, y: +e.mag, cls: x.cls });
  }
  const L0 = 28, R0 = 6, T0 = 6, B0 = 18, w = W - L0 - R0, h = H - T0 - B0;
  if (!pts.length) return { svg: `<div style="color:#888">Bu görünümde çizilecek olay yok.</div>`, n: 0, skipped: sel.length };
  let [x0, x1] = [Math.min(...pts.map(q => q.x)), Math.max(...pts.map(q => q.x))];
  let [y0, y1] = [Math.floor(Math.min(...pts.map(q => q.y))), Math.ceil(Math.max(...pts.map(q => q.y)))];
  if (x1 === x0) { x0 -= 1; x1 += 1; } if (y1 === y0) y1 = y0 + 1;
  const sx = v => L0 + (v - x0) / (x1 - x0) * w, sy = v => T0 + (1 - (v - y0) / (y1 - y0)) * h;
  const dur = d => d < 1 / 1440 ? `${Math.max(1, Math.round(d * 86400))} sn` : d < 1 / 24 ? `${Math.round(d * 1440)} dk`
    : d < 1 ? `${(d * 24).toFixed(d < 0.5 ? 1 : 0)} sa` : `${d.toFixed(d < 10 ? 1 : 0).replace('.', ',')} g`;
  const xl = v => lagMode ? dur(10 ** v)
    : new Date(v).toISOString().slice(0, x1 - x0 > 2 * 365 * 86400e3 ? 4 : 10);
  const dots = ['D', 'S', 'R'].flatMap(c => pts.filter(q => q.cls === c).map(q =>
    `<circle cx="${sx(q.x).toFixed(1)}" cy="${sy(q.y).toFixed(1)}" r="${c === 'R' ? 2.6 : 1.6}" fill="${COL[c]}" fill-opacity="${c === 'R' ? 0.95 : 0.6}"${c === 'R' ? ' stroke="#fff" stroke-width=".5"' : ''}/>`)).join('');
  const yt = []; for (let m = y0; m <= y1; m++) yt.push(`<text x="${L0 - 4}" y="${sy(m) + 3}" text-anchor="end">${m}</text><line x1="${L0}" x2="${L0 + w}" y1="${sy(m)}" y2="${sy(m)}" stroke="#333" stroke-width=".5"/>`);
  const svg = `<svg width="${W}" height="${H}" style="display:block;font:9px sans-serif;fill:#9ab0c5;background:#0b0b0b;border:1px solid #333;border-radius:4px;margin-top:3px">` +
    yt.join('') + dots +
    `<text x="${L0}" y="${H - 5}">${xl(x0)}</text><text x="${L0 + w}" y="${H - 5}" text-anchor="end">${xl(x1)}</text>` +
    `<text x="${L0 + w / 2}" y="${H - 5}" text-anchor="middle" fill="#666">${lagMode ? 'temsilciden geçen süre (log)' : 'zaman'}</text>` +
    `<text x="4" y="${T0 + 8}" fill="#666">M</text></svg>`;
  return { svg, n: pts.length, skipped: sel.length - pts.length };
}

export function bodyHtml(p, ev) {
  if (V.view === 'off') return `<div style="color:#888;margin-top:2px">Seçilince bölge işaretleri gizlenir, yerine S/R/D katmanı çizilir.</div>`;
  const sel = selectRoles(p, V.view);
  const cnt = c => sel.filter(x => x.cls === c).length;
  const legend = ['S', 'R', 'D'].filter(c => VIEWS[V.view].roles.includes(c))
    .map(c => `<span style="color:${COL[c]}">● ${c} ${f(cnt(c))}</span>`).join(' · ');
  const axis = V.view === 'dependent'
    ? `<label style="margin-left:6px"><input type="checkbox" id="rbLagAxis"${V.axis === 'lag' ? ' checked' : ''}> temsilciden geçen süre (D⁺, log)</label>` : '';
  const ch = chartSvg(p, ev);
  return `<div style="margin-top:3px">${legend}${axis}</div>${ch.svg}` +
    `<div style="color:#9ab0c5">Görünüm N = <b>${f(sel.length)}</b>${ch.skipped ? ` · grafikte ${f(ch.n)} (${f(ch.skipped)} olay D⁻/D⁰ ya da zamansız, log eksende gösterilemez)` : ''}` +
    (V.view === 'reps' ? ' · R sembol boyu ∝ log₂(1 + kümedeki D)' : '') + `</div>` +
    `<div style="color:#888">Yalnız görsel: bu görünüm için b, Mc ya da oran hesaplanmaz; sitenin grafik ve istatistikleri değişmez.</div>`;
}

// Panel olaylarını bağla; her değişiklikte harita + gövde yeniden çizilir
export function wire(p, ev) {
  const $ = id => document.getElementById(id);
  const redraw = () => { const b = $('rbViewBody'); if (b) b.innerHTML = bodyHtml(p, ev); applyMap(p, ev);
    const la = $('rbLagAxis'); if (la) la.onchange = () => { V.axis = la.checked ? 'lag' : 'time'; redraw(); }; };
  const s = $('rbView'); if (s) s.onchange = () => { V.view = s.value; redraw(); };
  const k = $('rbLinks'); if (k) k.onchange = () => { V.links = k.checked; redraw(); };
  redraw();
}

// Reasenberg kapanınca ya da sonuç yoksa: katmanı kaldır, bölge işaretlerini geri getir (seçim korunur)
export function clearMap() {
  if (V.layer) { map.removeLayer(V.layer); V.layer = null; }
  const base = typeof regionLayer !== 'undefined' ? regionLayer : null;
  if (base && !map.hasLayer(base)) map.addLayer(base);
}
