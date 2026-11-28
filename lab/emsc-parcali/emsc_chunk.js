/* emsc_chunk.js — EMSC parçalı katalog sorgusu (2026-11-28).
   Klasik betik: tarayıcıda window.EmscChunk, Node'da module.exports (birim testleri).

   EMSC FDSN davranışı (canlı ölçüm, 2026-11-28; analysis/2026-11-28_emsc_parcali/RAPOR.md):
     • zaman aralığı YARI AÇIK: [starttime, endtime) — bitiş anındaki olay sonuca girmez
     • limit en çok 20.000; fazlası istenince sessizce 20.000 döner (limitsiz/30.000 istek hata verir)
     • /count (ve /counts): <Counts><Events>N</Events></Counts> (XML); sorgu ile aynı aralık anlamı
     • EventID YYYYMMDD_NNNNNNN, benzersiz; zaman çoğunlukla 0,1 s (bazen 0,01 s / µs)
   Bu yüzden parçalar BİTİŞİK yarı açık aralıklardır: [t0, m) ve [m, t1) — her an tam bir parçaya düşer,
   sınırdaki ve aynı damgalı olaylar kaybolmaz (USGS'deki [t0, mid] / [mid+1ms, t1] düzeni EMSC'de olay kaybettirir).

   Bilimsel bütünlük: bu modül yalnız HAM EMSC kataloğunu üretir (olay ayıklamaz). Bir parça başarısız kalırsa
   sonuç complete = false'tur; çağıran taraf kataloğu eksik saymalı ve istatistik çalıştırmamalıdır. */
(function (root) {
  const EMSC_MAX = 20000, CHUNK_SAFE = 18000, MIN_SPAN_MS = 60e3, RETRIES = 2;

  const iso = t => new Date(t).toISOString().replace('Z', '');   // ms hassasiyetli, UTC
  function filterQS(bbox, t0, t1, f) {   // [t0, t1) — EMSC yarı açık
    return `&minlat=${bbox.s}&maxlat=${bbox.n}&minlon=${bbox.w}&maxlon=${bbox.e}` +
      `&starttime=${iso(t0)}&endtime=${iso(t1)}&minmagnitude=${f.magMin || 0}` +
      `${f.magMax ? `&maxmagnitude=${f.magMax}` : ''}${f.depMin ? `&mindepth=${f.depMin}` : ''}${f.depMax ? `&maxdepth=${f.depMax}` : ''}`;
  }
  function parseCount(xml) {
    const m = String(xml).match(/<Events>\s*(\d+)\s*<\/Events>/);
    if (!m) throw new Error('EMSC count yanıtı beklenmedik');
    return +m[1];
  }
  // Ham metin satırları → { eid, time(ms), line }. Başlık/boş satırlar atlanır.
  function rows(text) {
    return String(text).split('\n').filter(l => l.trim() && !l.startsWith('#') && l.includes('|'))
      .map(l => { const c = l.split('|'); return { eid: c[0].trim(), t: Date.parse(c[1].trim()), line: l }; });
  }

  // Plan: [T0, T1) aralığını her parça ≤ safe olay olana dek ikiye böler (bitişik, yarı açık).
  // count(t0, t1) → Promise<number>. Dönüş: [{ t0, t1, expected }], ayrıca total ve sayım çağrısı sayısı.
  async function plan(count, T0, T1, { safe = CHUNK_SAFE, minSpan = MIN_SPAN_MS, onStep } = {}) {
    const out = []; let calls = 0;
    async function split(t0, t1, c) {
      if (c <= safe) { out.push({ t0, t1, expected: c }); return; }
      if (t1 - t0 < 2 * minSpan) throw new Error(`${Math.round((t1 - t0) / 1000)} s'lik aralıkta ${c} olay — daha fazla bölünemiyor (${iso(t0)})`);
      const m = t0 + Math.floor((t1 - t0) / 2);
      const c1 = await count(t0, m), c2 = await count(m, t1); calls += 2;
      if (onStep) onStep(out.length);
      await split(t0, m, c1); await split(m, t1, c2);
    }
    const total = await count(T0, T1); calls++;
    await split(T0, T1, total);
    out.sort((a, b) => a.t0 - b.t0);
    return { total, chunks: out, countCalls: calls };
  }

  // Parçaları sırayla indirir ve doğrular.
  // io: { count(t0,t1), query(t0,t1) → Promise<text>, sleep?(ms), onProgress?(i, n, chunk) }
  // cache: Map anahtar `${t0}|${t1}` → { text } — yeniden denemede başarılı parçalar tekrar indirilmez.
  async function fetchAll(io, planned, { retries = RETRIES, pauseMs = 300, cache = null } = {}) {
    const log = [];
    const queue = planned.chunks.map(c => ({ ...c }));
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i];
      const rec = { t0: c.t0, t1: c.t1, expected: c.expected, received: null, recount: null, dupesWithin: 0, attempts: 0, status: 'pending', error: null, fromCache: false, rows: null };
      if (io.onProgress) io.onProgress(i, queue.length, rec);
      if (c.expected === 0) { rec.status = 'empty'; rec.received = 0; rec.rows = []; log.push(rec); continue; }   // sayım 0: sorgu yok
      const key = `${c.t0}|${c.t1}`;
      for (;;) {
        rec.attempts++;
        try {
          let text;
          if (cache && cache.has(key)) { text = cache.get(key).text; rec.fromCache = true; }
          else { text = await io.query(c.t0, c.t1); if (pauseMs && io.sleep) await io.sleep(pauseMs); }
          const r = rows(text);
          rec.received = r.length;
          const ids = new Set(r.map(x => x.eid)); rec.dupesWithin = r.length - ids.size;
          if (r.length >= EMSC_MAX) {   // sessiz kesilme: parçayı yeniden böl, alt parçaları kuyruğa ekle
            const sub = await plan(io.count, c.t0, c.t1, { safe: CHUNK_SAFE });
            rec.status = 'resplit'; rec.error = `20.000 sınırına ulaştı → ${sub.chunks.length} alt parçaya bölündü`;
            queue.splice(i + 1, 0, ...sub.chunks);
            break;
          }
          // Beklenen sayıyla karşılaştır; farklıysa yeniden say (katalog indirme sırasında değişmiş olabilir)
          if (r.length === c.expected || (rec.fromCache && cache.get(key).ok)) { rec.status = 'ok'; rec.rows = r; }
          else {
            rec.recount = await io.count(c.t0, c.t1);
            if (rec.recount === r.length) { rec.status = 'drift'; rec.rows = r; rec.error = `katalog değişti: beklenen ${c.expected}, yeniden sayım ${rec.recount}`; }
            else throw new Error(`alınan ${r.length} ≠ sayım ${rec.recount}`);
          }
          if (cache && !rec.fromCache) cache.set(key, { text, ok: true });
          break;
        } catch (e) {
          rec.error = String(e && e.message || e);
          if (cache) cache.delete(key);
          rec.fromCache = false;
          if (rec.attempts > retries) { rec.status = 'failed'; break; }
          if (io.sleep) await io.sleep(1000 * rec.attempts);
        }
      }
      log.push(rec);
    }
    return log;
  }

  // Parça kayıtlarını birleştirir: kimlikle tekilleştirir, sınır ve bütünlük denetimlerini yapar.
  function merge(log, planned) {
    const byId = new Map(); let nRows = 0, dupesAcross = 0;
    for (const rec of log) {
      if (!rec.rows) continue;
      let d = 0;
      for (const x of rec.rows) { nRows++; if (byId.has(x.eid)) { d++; continue; } byId.set(x.eid, x); }
      rec.dupesAcross = d; dupesAcross += d;
    }
    const failed = log.filter(r => r.status === 'failed');
    // Sınır denetimi: her olay kendi parçasının [t0, t1) aralığında mı? (EMSC yarı açık anlamının doğrulaması)
    let outOfRange = 0;
    for (const rec of log) if (rec.rows) for (const x of rec.rows) if (!(x.t >= rec.t0 && x.t < rec.t1)) outOfRange++;
    // Kapsam: kullanılan parçalar [T0, T1)'i boşluksuz ve örtüşmesiz örtüyor mu?
    const used = log.filter(r => r.status !== 'resplit').map(r => [r.t0, r.t1]).sort((a, b) => a[0] - b[0]);
    let gaps = 0, overlaps = 0;
    for (let i = 1; i < used.length; i++) { if (used[i][0] > used[i - 1][1]) gaps++; if (used[i][0] < used[i - 1][1]) overlaps++; }
    const T0 = planned.chunks.length ? Math.min(...planned.chunks.map(c => c.t0)) : null, T1 = planned.chunks.length ? Math.max(...planned.chunks.map(c => c.t1)) : null;
    if (used.length && (used[0][0] !== T0 || used[used.length - 1][1] !== T1)) gaps++;
    const lines = [...byId.values()].sort((a, b) => a.t - b.t || (a.eid < b.eid ? -1 : 1));
    const complete = failed.length === 0 && gaps === 0 && overlaps === 0 && outOfRange === 0;
    return { lines, nRows, nUnique: lines.length, dupesAcross, failed: failed.length, gaps, overlaps, outOfRange,
             drift: log.filter(r => r.status === 'drift').length, complete };
  }

  const api = { EMSC_MAX, CHUNK_SAFE, MIN_SPAN_MS, RETRIES, iso, filterQS, parseCount, rows, plan, fetchAll, merge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EmscChunk = api;
})(typeof window !== 'undefined' ? window : globalThis);
