// Nihai karşılaştırma (2026-11-29): 1.0.0 ↔ 2.0.0-aday, kullanıcının sabitlediği parametrelerle (modül varsayılanları). Salt okunur.
import fs from 'fs';
const WT = '/home/claude/wt-derinlik/lab/derinlik-zaman/', ROOT = '/home/claude/eq-liveturkiye';
const V1 = await import(WT + 'derinlik_kalite.mjs'), V2 = await import(WT + 'derinlik_kalite_v2.mjs');
const J = f => JSON.parse(fs.readFileSync(`${ROOT}/${f}`, 'utf8')), OUT = { v1: V1.SURUM, v2: V2.SURUM, esik: V2.ESIK };
const TR = J('data/eq_historical.json').events, MAR = J('data/eq_marmara_catalog.json').events.map(e => ({ ...e, src: 'EMSC-MARMARA' }));
const g = J('data/iscgem_global.json'), A = g.alanlar, ix = k => A.indexOf(k), ISC = g.olaylar.map(r => ({ time: r[ix('t')], dep: r[ix('dep')], dep_q: r[ix('dep_q')], dep_unc: r[ix('dep_unc')], src: 'ISCGEM' }));
const SEG_TR = V2.rejimSegmentleri(TR), SEG_MAR = V2.rejimSegmentleri(MAR);
const K = { 'Adıyaman (fikstür; EMSC+ISC)': [J('scripts/fixtures/gk74_ctx_adiyaman_catalog.json').events, SEG_TR], 'İzmit Doğusu (fikstür; EMSC+ISC)': [J('scripts/fixtures/gk74_ctx_izmit_dogu_catalog.json').events, SEG_TR],
  'Marmara (EMSC ML ≥ 2,0; ayrı ürün)': [MAR, SEG_MAR], 'EMSC+ISC Türkiye (tam)': [TR, SEG_TR], 'USGS yıllık': [J('data/eq_annual_usgs.json').events.map(e => ({ ...e, src: 'USGS' })), null], 'ISC-GEM küresel': [ISC, null] };
OUT.segmentler = { 'EMSC+ISC Türkiye': SEG_TR.map(s => `${s.kaynak} ${s.rejim} ${s.y0}–${s.y1}`), 'EMSC Marmara': SEG_MAR.map(s => `${s.kaynak} ${s.rejim} ${s.y0}–${s.y1}`) };
OUT.kume = {};
for (const [ad, [ev, seg]] of Object.entries(K)) { const a = V1.siniflandir(ev), b = V2.siniflandir(ev, seg ? { segmentler: seg } : {});
  const gec = {}; ev.forEach((e, i) => { const k = `${a.siniflar[i].sinif} → ${b.siniflar[i].sinif}`; gec[k] = (gec[k] || 0) + 1; });
  OUT.kume[ad] = { n: ev.length, v1: a.sayac, v2: b.sayac, gecis: gec,
    v2kararlar: b.ozet.filter(o => o.kararlar.length).map(o => `${o.kaynak} ${o.rejim} ${o.donem} (n=${o.n}, ondalık %${(o.ondalikPay * 100).toFixed(1)}): ` + o.kararlar.map(k => `${k.deger} km %${(k.pay * 100).toFixed(1)} → ${k.sinif}${k.F != null ? ` (F=${k.F}, z=${k.z})` : ''} [${k.gerekce.join(',')}]`).join('; ')) };
  if (ad === 'ISC-GEM küresel') { const t = {}; ev.forEach((e, i) => { const k = `dep_q=${e.dep_q ?? '—'}`; t[k] = t[k] || { n: 0, v1: {}, v2: {} }; t[k].n++; t[k].v1[a.siniflar[i].sinif] = (t[k].v1[a.siniflar[i].sinif] || 0) + 1; t[k].v2[b.siniflar[i].sinif] = (t[k].v2[b.siniflar[i].sinif] || 0) + 1; }); OUT.kume[ad].depq = t; }
  if (ad === 'USGS yıllık') { const i10 = ev.map((e, i) => +e.dep === 10 ? i : -1).filter(i => i >= 0); OUT.kume[ad].usgs10 = { n: i10.length, v1: [...new Set(i10.map(i => a.siniflar[i].sinif))], v2: [...new Set(i10.map(i => b.siniflar[i].sinif))], gerekce: b.siniflar[i10[0]].gerekce }; }
}
fs.writeFileSync('/home/claude/analiz48/nihai.json', JSON.stringify(OUT, null, 1));
for (const [ad, r] of Object.entries(OUT.kume)) { console.log('##', ad, 'n', r.n, '\n  v1', JSON.stringify(r.v1), '\n  v2', JSON.stringify(r.v2)); r.v2kararlar.forEach(x => console.log('   ', x)); if (r.depq) console.log('  depq', JSON.stringify(r.depq)); if (r.usgs10) console.log('  usgs10', JSON.stringify(r.usgs10)); }
console.log(JSON.stringify(OUT.segmentler));
