// P30 JS ↔ Python eşitlik koşucusu: index.html'deki P30-BASLA…P30-BITIR bloğunu çıkarır, fikstürdeki
// her durum için hesapla() sonucunu JSON olarak yazar. Kullanım: node p30_parite.mjs <index.html> <fikstur.json>
import fs from 'node:fs';
import vm from 'node:vm';
const [, , htmlYol, fikYol] = process.argv;
const s = fs.readFileSync(htmlYol, 'utf8');
const a = s.indexOf('/* P30-BASLA'), b = s.indexOf('/* P30-BITIR */');
if (a < 0 || b < 0) { console.error('P30 bloğu bulunamadı'); process.exit(2); }
const ctx = { console, Math, Date, Map, Number, JSON, Promise };
vm.createContext(ctx);
vm.runInContext(s.slice(a, b) + '\nglobalThis.__P30 = P30;', ctx);
const fik = JSON.parse(fs.readFileSync(fikYol, 'utf8'));
const out = fik.durumlar.map(d => {
  const ol = fik.olaylar.t.map((t, i) => ({ t, lat: fik.olaylar.lat[i], lon: fik.olaylar.lon[i], mag: fik.olaylar.mag[i] }));
  const r = ctx.__P30.hesapla(ol, d.lat, d.lon, fik.bitis, fik.mc_bolge, fik.kapsam, d.tam, d.simdi ?? null);
  return { durum: r.durum, n: r.n ?? null, nTum: r.nTum ?? null, mc: r.mc ?? null, a: Number.isFinite(r.a) ? r.a : null,
    lam7: Number.isFinite(r.lam7) ? r.lam7 : null, p30: Number.isFinite(r.p30) ? r.p30 : null,
    p30Aralik: r.p30Aralik ?? null, guven: r.guven ?? null };
});
const ga = [0, 1, 10, 50, 200].map(n => ctx.__P30.poissonGA(n));
process.stdout.write(JSON.stringify({ out, ga }));
