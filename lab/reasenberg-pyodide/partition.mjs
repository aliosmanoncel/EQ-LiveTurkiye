// partition.mjs — Reasenberg sonucunun S/R/D veri modeli ve bütünlük denetimleri (Aşama 1).
//
// Yeni algoritma yok: girdi, dondurulmuş reasenberg.py'nin ürettiği (ids, cluster_id, event_class)
// üyeliğidir. Bu modül yalnız sınıfları birbirini dışlayan üç kümeye ayırır ve sayıların
// tutarlılığını denetler. Saf fonksiyon; site (site_rb.mjs) ve node --test aynı kodu kullanır.
//
//   S  tekil olay            (hiçbir kümeye atanmamış)          event_class = 'single'
//   R  küme temsilcisi       (kümenin en büyük olayı; eşitlikte  event_class = 'representative'
//                             params.tie: 'first' → en erken, 'last' → en geç)
//   D  bağımlı olay          (kümeye atanmış diğer olaylar)     event_class = 'dependent'
//      D⁻ temsilciden önce, D⁺ temsilciden sonra, D⁰ temsilciyle aynı an
//
//   Bağımsız katalog  = S ∪ R      Kümelenmiş olaylar = R ∪ D      Ham katalog = S ∪ R ∪ D
//
// Geri tampon: temsilcisi tamponda (pencere dışında) kalan kümelerin pencere içinde R'si yoktur.
// Bu yüzden pencerede R ≤ K (K = en az bir pencere olayı içeren küme sayısı); fark ayrıca raporlanır.
// D⁻/D⁺ ayrımı yalnız zamana göredir: bir olayın fiziksel anlamda öncü ya da artçı olduğunu göstermez.

const CODE = { single: 'S', representative: 'R', dependent: 'D' };

// r: rb_core.runReasenberg çıktısı (TAMPON DAHİL tam sonuç; windowOnly UYGULANMAMIŞ).
// timeOf: id → zaman (ms). inWindow: id → bool (varsayılan: kimlik 'r' ile başlar).
export function buildPartition(r, timeOf, { inWindow = id => String(id).startsWith('r') } = {}) {
  const n = r.ids.length;
  const checks = [];
  const bad = [];   // sınıf/küme kimliği tutarsız olaylar

  // ── Tam sonuç (tampon dahil): her kümede tam bir temsilci ──────────────────
  const rep = new Map();      // cid → temsilcinin dizini
  const repCount = new Map();
  for (let k = 0; k < n; k++) {
    const cls = r.event_class[k], cid = r.cluster_id[k];
    if (!(cls in CODE)) { bad.push(`${r.ids[k]}: bilinmeyen sınıf ${cls}`); continue; }
    if (cls === 'single' ? cid !== -1 : !(cid >= 0)) bad.push(`${r.ids[k]}: ${cls} / küme ${cid}`);
    if (cls === 'representative') { rep.set(cid, k); repCount.set(cid, (repCount.get(cid) || 0) + 1); }
  }
  const allCids = new Set(r.cluster_id.filter(c => c >= 0));
  const multiRep = [...repCount].filter(([, c]) => c > 1).map(([cid]) => cid);
  const noRep = [...allCids].filter(cid => !rep.has(cid));
  checks.push({ id: 'P1', label: 'sınıf ile küme kimliği uyumlu', ok: bad.length === 0,
    detail: bad.length ? `${bad.length} tutarsız olay (ör. ${bad.slice(0, 3).join('; ')})` : 'S → küme −1; R ve D → küme ≥ 0' });
  checks.push({ id: 'P2', label: 'her kümede tam bir temsilci', ok: !multiRep.length && !noRep.length,
    detail: multiRep.length || noRep.length ? `çok temsilcili ${multiRep.length}, temsilcisiz ${noRep.length} küme` : `${allCids.size} küme (tampon dahil)` });

  // ── Pencere olayları ─────────────────────────────────────────────────────
  const roles = [];
  const cnt = { S: 0, R: 0, D: 0, Dm: 0, Dp: 0, D0: 0, DrepOut: 0 };
  const winCids = new Set(), winRepCids = new Set();
  const clusters = new Map();   // cid → { rep, repInWindow, repMag, nWin, nD }
  for (let k = 0; k < n; k++) {
    const id = r.ids[k];
    if (!inWindow(id)) continue;
    const cls = CODE[r.event_class[k]]; if (!cls) continue;
    const cid = r.cluster_id[k];
    let sub = null;
    cnt[cls]++;
    if (cid >= 0) {
      winCids.add(cid);
      const rk = rep.get(cid);
      const c = clusters.get(cid) || { cid, rep: rk !== undefined ? r.ids[rk] : null,
        repInWindow: rk !== undefined && inWindow(r.ids[rk]), nWin: 0, nD: 0 };
      c.nWin++;
      if (cls === 'R') winRepCids.add(cid);
      if (cls === 'D') {
        c.nD++;
        const td = timeOf(id), tr = rk !== undefined ? timeOf(r.ids[rk]) : NaN;
        sub = !Number.isFinite(td) || !Number.isFinite(tr) ? null : td < tr ? 'D-' : td > tr ? 'D+' : 'D0';
        if (sub === 'D-') cnt.Dm++; else if (sub === 'D+') cnt.Dp++; else if (sub === 'D0') cnt.D0++;
        if (!c.repInWindow) cnt.DrepOut++;
      }
      clusters.set(cid, c);
    }
    roles.push({ id, cls, sub, cid });
  }
  const N = roles.length, K = winCids.size, Kin = winRepCids.size;

  checks.push({ id: 'P3', label: 'S + R + D = N', ok: cnt.S + cnt.R + cnt.D === N,
    detail: `${cnt.S} + ${cnt.R} + ${cnt.D} = ${cnt.S + cnt.R + cnt.D} · N = ${N}` });
  checks.push({ id: 'P4', label: 'R = temsilcisi pencerede olan küme sayısı ≤ K', ok: cnt.R === Kin && Kin <= K,
    detail: `R = ${cnt.R} · K = ${K}` + (K > Kin ? ` · ${K - Kin} kümenin temsilcisi pencere dışında (geri tampon)` : '') });
  const subSum = cnt.Dm + cnt.Dp + cnt.D0;
  checks.push({ id: 'P5', label: 'D = D⁻ + D⁺ + D⁰', ok: subSum === cnt.D,
    detail: `${cnt.Dm} + ${cnt.Dp} + ${cnt.D0} = ${subSum} · D = ${cnt.D}` });

  return {
    N, S: cnt.S, R: cnt.R, D: cnt.D, Dm: cnt.Dm, Dp: cnt.Dp, D0: cnt.D0, DrepOut: cnt.DrepOut,
    K, Kin, independent: cnt.S + cnt.R, clustered: cnt.R + cnt.D,
    roles, clusters: [...clusters.values()], checks, ok: checks.every(c => c.ok),
  };
}

// ── Aşama 2: görünüm seçimi (yalnız görsel; istatistik hesaplanmaz) ─────────────
// Her görünüm S/R/D rollerinin bir birleşimidir. 'raw' = S ∪ R ∪ D (ham katalogla aynı olaylar).
export const VIEWS = {
  raw:         { ad: 'Ham (S + R + D)',          roles: ['S', 'R', 'D'] },
  independent: { ad: 'Bağımsız (S + R)',         roles: ['S', 'R'] },
  reps:        { ad: 'Küme temsilcileri (R)',    roles: ['R'] },
  dependent:   { ad: 'Bağımlı olaylar (D)',      roles: ['D'] },
};

export function selectRoles(p, view) {
  const v = VIEWS[view]; if (!p || !v) return [];
  const want = new Set(v.roles);
  return p.roles.filter(x => want.has(x.cls));
}

// Bağımlı olayın temsilcisine göre zaman farkı (gün; D⁻ için negatif). Temsilci zamanı yoksa null.
export function lagDays(p, role, timeOf) {
  if (role.cls !== 'D') return null;
  const c = p.clusters.find(k => k.cid === role.cid); if (!c || c.rep == null) return null;
  const td = timeOf(role.id), tr = timeOf(c.rep);
  return Number.isFinite(td) && Number.isFinite(tr) ? (td - tr) / 86400e3 : null;
}
