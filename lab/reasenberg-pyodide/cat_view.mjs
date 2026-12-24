// cat_view.mjs — Aşama 3: Ham / Bağımsız / Bağımlı serilerinin GÖRÜNÜRLÜĞÜ (harita + panel grafiği). YALNIZ GÖRSEL.
//
// Yöntem (GK74 | Reasenberg) 📊 Analiz kataloğu satırındaki seçimden gelir; bu modül analiz kataloğunu
// (applyGk74Filter / regionCatalog) DEĞİŞTİRMEZ ve hiçbir b, Mc ya da oran hesaplamaz. Aç-kapa düğmeleri yalnız
// hangi serilerin çizileceğini belirler. Hiçbir seri açık değilken haritada sitenin kendi bölge işaretleri
// (analiz kataloğu) görünür.
//
//   GK74        bağımsız = keep (ana şok)  bağımlı = ayıklanan; bağ hedefi = onu ayıklayan olay (gk74Cache.rec.by)
//   Reasenberg  bağımsız = S + R           bağımlı = D; bağ hedefi = küme temsilcisi (tamponda olabilir)

const COL = { raw: '#9ca3af', ind: '#60a5fa', R: '#f87171', dep: '#fbbf24' };
export const V = { on: { raw: false, ind: false, dep: false }, links: false, lag: false, layer: null };
const f = n => (+n).toLocaleString('tr-TR');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ms = t => t instanceof Date ? t.getTime() : Date.parse(t);

// Seçili yönteme göre seriler. Yöntem sonucu yoksa null.
export function buildSeries() {
  if (typeof regionEvents === 'undefined' || !regionEvents || !regionEvents.length || !regionRect) return null;
  const method = typeof catMethod !== 'undefined' ? catMethod : 'gk74';
  if (method === 'gk74') {
    if (!regionDeclusterOn || !gk74Cache || gk74Cache.src !== regionEvents) return null;
    const ind = [], dep = [];
    for (const e of regionEvents) {
      if (gk74Cache.keep.has(e)) { ind.push({ e, cls: 'I' }); continue; }
      const r = gk74Cache.rec && gk74Cache.rec.get(e), by = r && r.by;
      dep.push({ e, cls: 'X', tgt: by ? { lat: by.lat, lon: by.lon, t: ms(by.time), m: +(by.mw ?? by.mag) } : null });
    }
    return { method, ad: 'GK74', raw: regionEvents, ind, dep };
  }
  const p = typeof rbPartitionFor === 'function' ? rbPartitionFor(regionEvents) : null;
  if (!p) return null;
  const S = window.__rbDyn, nD = new Map(p.clusters.map(c => [c.cid, c.nD])), repId = new Map(p.clusters.map(c => [c.cid, c.rep]));
  const ind = [], dep = [];
  for (const x of p.events) {
    if (x.cls === 'D') {
      const re = S.evById && S.evById.get(repId.get(x.cid));
      dep.push({ e: x.e, cls: 'D', sub: x.sub, cid: x.cid, tgt: re ? { lat: re.lat, lon: re.lon, t: ms(re.time), m: +re.mag } : null });
    } else ind.push({ e: x.e, cls: x.cls, cid: x.cid, nD: x.cls === 'R' ? nD.get(x.cid) || 0 : 0 });
  }
  return { method: 'rb', ad: 'Reasenberg', raw: regionEvents, ind, dep };
}

const lagD = x => x.tgt ? (ms(x.e.time) - x.tgt.t) / 86400e3 : null;

// ── Harita ──────────────────────────────────────────────────────────────────
function popup(x, kind, sr) {
  const e = x.e, lag = kind === 'dep' ? lagD(x) : null;
  const rol = kind === 'raw' ? 'Ham katalog' : sr.method === 'rb'
    ? { S: 'Tekil (S)', R: 'Küme temsilcisi (R)', D: 'Bağımlı (D)' }[x.cls] + (x.sub ? ` · ${x.sub.replace('-', '⁻').replace('+', '⁺').replace('0', '⁰')}` : '')
    : kind === 'ind' ? 'GK74 bağımsız (ana şok)' : 'GK74 bağımlı (ayıklanan)';
  return `<b>${rol}</b><br>M ${(+(e.mw ?? e.mag)).toFixed(1)} · ${e.dep == null ? 'derinlik —' : (+e.dep).toFixed(0) + ' km'}` +
    `<br><span style="color:#666">${esc((e.time instanceof Date ? e.time.toISOString() : String(e.time)).slice(0, 19).replace('T', ' '))} UTC</span>` +
    (x.cls === 'R' ? `<br>Küme ${x.cid}: ${f(x.nD)} bağımlı` : '') +
    (lag != null ? `<br>${sr.method === 'rb' ? 'Temsilciye' : 'Ayıklayan olaya'} göre ${lag >= 0 ? '+' : ''}${Math.abs(lag) < 1 ? (lag * 24).toFixed(1) + ' saat' : lag.toFixed(1) + ' gün'}` : '') +
    (kind === 'dep' ? `<br><span style="color:#888">Yöntem sınıfı; fiziksel artçı kanıtı değildir.</span>` : '');
}
export function applyMap(sr) {
  if (V.layer) { map.removeLayer(V.layer); V.layer = null; }
  const base = typeof regionLayer !== 'undefined' ? regionLayer : null;
  const any = sr && (V.on.raw || V.on.ind || V.on.dep);
  if (!any) { if (base && !map.hasLayer(base)) map.addLayer(base); return; }
  if (base && map.hasLayer(base)) map.removeLayer(base);
  const renderer = L.canvas({ padding: 0.3 }), g = L.layerGroup();
  const dot = (x, kind, o) => L.circleMarker([x.e.lat, x.e.lon], { renderer, ...o }).bindPopup(popup(x, kind, sr)).addTo(g);
  if (V.on.raw) for (const e of sr.raw) dot({ e }, 'raw', { radius: 2.5, color: COL.raw, weight: 0.5, fillColor: COL.raw, fillOpacity: 0.35 });
  if (V.on.dep) {
    if (V.links) for (const x of sr.dep) if (x.tgt) L.polyline([[x.e.lat, x.e.lon], [x.tgt.lat, x.tgt.lon]], { renderer, color: COL.dep, weight: 0.6, opacity: 0.45, interactive: false }).addTo(g);
    for (const x of sr.dep) dot(x, 'dep', { radius: 3, color: COL.dep, weight: 0.6, fillColor: COL.dep, fillOpacity: 0.65 });
  }
  if (V.on.ind) {
    for (const x of sr.ind) if (x.cls !== 'R') dot(x, 'ind', { radius: 3, color: COL.ind, weight: 0.6, fillColor: COL.ind, fillOpacity: 0.7 });
    for (const x of sr.ind) if (x.cls === 'R') dot(x, 'ind', { radius: 4 + 1.6 * Math.log2(1 + x.nD), color: '#fff', weight: 1.2, fillColor: COL.R, fillOpacity: 0.9 });
  }
  V.layer = g.addTo(map);
}

// ── Panel grafiği (SVG): zaman ya da (yalnız bağımlı) bağ hedefinden geçen süre, log ────────────
export function chartSvg(sr, W = 244, H = 132) {
  const lagMode = V.lag && V.on.dep && !V.on.raw && !V.on.ind;
  const pts = [];
  const add = (x, c, r) => { let xv = ms(x.e.time);
    if (lagMode) { const l = lagD(x); if (!(l > 0)) return; xv = Math.log10(l); }
    const y = +(x.e.mw ?? x.e.mag); if (Number.isFinite(xv) && Number.isFinite(y)) pts.push({ x: xv, y, c, r }); };
  if (V.on.raw) sr.raw.forEach(e => add({ e }, COL.raw, 1.3));
  if (V.on.dep) sr.dep.forEach(x => add(x, COL.dep, 1.6));
  if (V.on.ind) sr.ind.forEach(x => add(x, x.cls === 'R' ? COL.R : COL.ind, x.cls === 'R' ? 2.6 : 1.6));
  if (!pts.length) return { svg: '', n: 0 };
  const L0 = 28, R0 = 6, T0 = 6, B0 = 18, w = W - L0 - R0, h = H - T0 - B0;
  let x0 = Math.min(...pts.map(q => q.x)), x1 = Math.max(...pts.map(q => q.x));
  let y0 = Math.floor(Math.min(...pts.map(q => q.y))), y1 = Math.ceil(Math.max(...pts.map(q => q.y)));
  if (x1 === x0) { x0 -= 1; x1 += 1; } if (y1 === y0) y1 = y0 + 1;
  const sx = v => L0 + (v - x0) / (x1 - x0) * w, sy = v => T0 + (1 - (v - y0) / (y1 - y0)) * h;
  const dur = d => d < 1 / 1440 ? `${Math.max(1, Math.round(d * 86400))} sn` : d < 1 / 24 ? `${Math.round(d * 1440)} dk` : d < 1 ? `${(d * 24).toFixed(d < 0.5 ? 1 : 0)} sa` : `${d.toFixed(d < 10 ? 1 : 0).replace('.', ',')} g`;
  const xl = v => lagMode ? dur(10 ** v) : new Date(v).toISOString().slice(0, x1 - x0 > 2 * 365 * 86400e3 ? 4 : 10);
  const yt = []; for (let m = y0; m <= y1; m++) yt.push(`<text x="${L0 - 4}" y="${sy(m) + 3}" text-anchor="end">${m}</text><line x1="${L0}" x2="${L0 + w}" y1="${sy(m)}" y2="${sy(m)}" stroke="#333" stroke-width=".5"/>`);
  const dots = pts.map(q => `<circle cx="${sx(q.x).toFixed(1)}" cy="${sy(q.y).toFixed(1)}" r="${q.r}" fill="${q.c}" fill-opacity="${q.c === COL.raw ? 0.45 : 0.7}"/>`).join('');
  return { n: pts.length, svg: `<svg width="${W}" height="${H}" style="display:block;font:9px sans-serif;fill:#9ab0c5;background:#0b0b0b;border:1px solid #333;border-radius:4px;margin-top:3px">` +
    yt.join('') + dots + `<text x="${L0}" y="${H - 5}">${xl(x0)}</text><text x="${L0 + w}" y="${H - 5}" text-anchor="end">${xl(x1)}</text>` +
    `<text x="${L0 + w / 2}" y="${H - 5}" text-anchor="middle" fill="#666">${lagMode ? 'bağ hedefinden geçen süre (log)' : 'zaman'}</text><text x="4" y="${T0 + 8}" fill="#666">M</text></svg>` };
}

export function render() {
  const box = document.getElementById('catView'); if (!box) return;
  const sr = buildSeries();
  const yontem = typeof catMethod !== 'undefined' && catMethod === 'rb' ? 'Reasenberg' : 'GK74', ing = !!(window.eqDil && window.eqDil.d === 'en');
  if (!sr) { box.innerHTML = `<div style="color:#888;margin-top:3px">${ing ? `Visibility: needs a ${yontem} result.` : `Görünürlük: ${yontem} sonucu gerekli.`}</div>`; applyMap(null); return; }
  const cb = (k, ad, n, col) => `<label style="white-space:nowrap"><input type="checkbox" data-cv="${k}"${V.on[k] ? ' checked' : ''}> <span style="color:${col}">●</span> ${ad} ${f(n)}</label>`;
  const ch = chartSvg(sr);
  const lagOk = V.on.dep && !V.on.raw && !V.on.ind;
  box.innerHTML = `<div style="margin-top:4px;border-top:1px solid #334;padding-top:3px"><b>Görünürlük (${sr.ad})</b> <span style="color:#888">· yalnız görsel</span>` +
    `<div style="display:flex;gap:6px;flex-wrap:wrap">${cb('raw', 'Ham', sr.raw.length, COL.raw)}${cb('ind', 'Bağımsız', sr.ind.length, COL.ind)}${cb('dep', 'Bağımlı', sr.dep.length, COL.dep)}</div>` +
    `<div style="display:flex;gap:6px;flex-wrap:wrap"><label><input type="checkbox" data-cv="links"${V.links ? ' checked' : ''}> bağımlı→${sr.method === 'rb' ? 'temsilci' : 'ana şok'} bağı</label>` +
    `<label style="${lagOk ? '' : 'opacity:.45'}" title="Yalnız Bağımlı açıkken"><input type="checkbox" data-cv="lag"${V.lag ? ' checked' : ''}${lagOk ? '' : ' disabled'}> geçen süre (log)</label></div>` +
    ch.svg + (sr.method === 'rb' && V.on.ind ? `<div style="color:#9ab0c5"><span style="color:${COL.R}">●</span> R küme temsilcisi (boy ∝ log₂(1 + D))</div>` : '') +
    `<div style="color:#888">Ham = Bağımsız ∪ Bağımlı; birlikte açıldığında örtüşür. Aç-kapa istatistikleri değiştirmez; hiçbir seri açık değilken haritada analiz kataloğu görünür.</div></div>`;
  box.querySelectorAll('[data-cv]').forEach(el => el.onchange = () => {
    const k = el.dataset.cv; if (k === 'links') V.links = el.checked; else if (k === 'lag') V.lag = el.checked; else V.on[k] = el.checked; render();
    try { if (typeof window.regionStateURL === 'function') window.regionStateURL(); } catch (e) {} });
  applyMap(sr);
}
export function clear() { if (V.layer) { map.removeLayer(V.layer); V.layer = null; } }
// 2026-11-29: rview=raw,ind,dep,links,lag bağlantıdan geri kurulur (yalnız görsel; varsayılan hepsi kapalı)
try { const rv = new URLSearchParams(location.search).get('rview'); if (rv) rv.split(',').forEach(k => { if (k in V.on) V.on[k] = true; else if (k === 'links') V.links = true; else if (k === 'lag') V.lag = true; }); } catch (e) {}
window.__catView = { render, clear, V };
