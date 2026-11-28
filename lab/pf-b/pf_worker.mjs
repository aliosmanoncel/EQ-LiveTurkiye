// pf_worker.mjs — pf_core.mjs için Web Worker sarmalayıcısı (P2, DENEYSEL; siteye bağlı değil).
// İleti sözleşmesi:
//   ana → worker : { type: 'run', id, mags: Float64Array|number[], opts }   ·   { type: 'cancel', id }
//   worker → ana : { type: 'progress', id, k, n } · { type: 'done', id, out, ms } · { type: 'cancelled', id, k } · { type: 'error', id, error }
// Worker hesabı hızlandırmaz; uzun hesapta arayüzün yanıt vermeye devam etmesini sağlar. İptal, iş partileri
// (varsayılan 250 olay) arasında olay döngüsüne dönülerek işlenir.
import { pfSteps } from './pf_core.mjs';

const cancelled = new Set();
self.onmessage = async ({ data }) => {
  if (data.type === 'cancel') { cancelled.add(data.id); return; }
  if (data.type !== 'run') return;
  const { id, mags, opts } = data;
  try {
    const t0 = performance.now(), it = pfSteps(mags, opts || {});
    for (;;) {
      const r = it.next();
      if (r.done) {
        const o = r.value, tr = [o.med.buffer, o.q25.buffer, o.q75.buffer, o.q025.buffer, o.q975.buffer];
        self.postMessage({ type: 'done', id, out: o, ms: performance.now() - t0 }, tr);
        break;
      }
      self.postMessage({ type: 'progress', id, k: r.value.k, n: r.value.n });
      await new Promise(res => setTimeout(res, 0));   // iptal iletisinin işlenebilmesi için olay döngüsüne dön
      if (cancelled.has(id)) { cancelled.delete(id); self.postMessage({ type: 'cancelled', id, k: r.value.k }); break; }
    }
  } catch (e) { self.postMessage({ type: 'error', id, error: String(e && e.message || e) }); }
};
