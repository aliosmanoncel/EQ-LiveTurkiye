// pf_parity.test.mjs — P2: JS parçacık süzgeci ↔ Python referansı (pf_ortak.py) OLAY SIRASINA GÖRE parite (node --test).
// Fikstürler: analysis/2026-11-29_pf_p2/fixtures/ (fikstur_uret.py). Her senaryo ayrı test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { U, Z, runPF, pfSteps } from '../../lab/pf-b/pf_core.mjs';
const D = new URL('../../analysis/2026-11-29_pf_p2/fixtures/', import.meta.url);

test('ortak üreteç: mulberry32 sayaç biçimi bilinen değerler', () => {
  assert.deepEqual([0, 1, 2].map(k => U(42, k)), [0.6011037519201636, 0.44829055899754167, 0.8524657934904099]);
  assert.ok(Number.isFinite(Z(42, 0)));
});

for (const f of readdirSync(D).filter(x => x.endsWith('.json')).sort()) {
  test(`olay sırasına göre parite: ${f}`, () => {
    const fx = JSON.parse(readFileSync(new URL(f, D)));
    const o = runPF(fx.mags, { Mc: fx.Mc, dM: fx.dM, sigma: fx.sigma, nPart: fx.n_part, b0: fx.b0, priorSd: fx.prior_sd, seed: fx.seed });
    for (const q of ['med', 'q25', 'q75', 'q025', 'q975']) {
      assert.equal(o[q].length, fx[q].length);
      for (let k = 0; k < fx[q].length; k++) {
        const d = Math.abs(o[q][k] - fx[q][k]);
        if (d > 1e-9) assert.fail(`${q}[${k}]: JS ${o[q][k]} ≠ Python ${fx[q][k]} (fark ${d})`);
      }
    }
    assert.ok(Math.abs(o.loglik - fx.loglik) < 1e-6, `loglik ${o.loglik} ≠ ${fx.loglik}`);
  });
}

test('parti üreteci: ilerleme adımları ve sonuç runPF ile aynı', () => {
  const fx = JSON.parse(readFileSync(new URL('pf_p2_basamak_s0.02_N500.json', D)));
  const opt = { Mc: fx.Mc, sigma: fx.sigma, nPart: fx.n_part, seed: fx.seed, batch: 1000 };
  const it = pfSteps(fx.mags, opt); const ks = []; let r;
  while (!(r = it.next()).done) ks.push(r.value.k);
  assert.deepEqual(ks, [1000, 2000, 3000, 4000]);
  assert.deepEqual(Array.from(r.value.med), Array.from(runPF(fx.mags, opt).med));
});
