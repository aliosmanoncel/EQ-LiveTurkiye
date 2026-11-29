// Testler: derinlik kalite sınıflandırması (lab/derinlik-zaman/derinlik_kalite.mjs). Kullanım: node scripts/derinlik_tests/derinlik_kalite.test.mjs
// Veri dosyaları yalnız OKUNUR (data/, scripts/fixtures).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { siniflandir, BILINEN_VARSAYILANLAR, ESIK } from '../../lab/derinlik-zaman/derinlik_kalite.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('ok  ', m); } else { fail++; console.log('FAIL', m); } };
let s = 12345; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
const t = y => `${y}-06-01T00:00:00Z`;
// 1. Eksik derinlik ASLA 0 olmaz; tam 0 ayrı sınıf; değerler değişmez
{ const E = [{ time: t(2015), dep: null }, { time: t(2015) }, { time: t(2015), dep: '' }, { time: t(2015), dep: NaN }, { time: t(2015), dep: 0 }, { time: t(2015), dep: 12.3 }], kopya = JSON.stringify(E);
  const r = siniflandir(E, { kaynak: 'EMSC' }), c = r.siniflar.map(x => x.sinif);
  ok(c.slice(0, 4).every(x => x === 'eksik') && c[4] === 'sifir_belirsiz' && c[5] === 'olcum' && JSON.stringify(E) === kopya, `eksik ×4 → "eksik", 0 → "sifir_belirsiz", 12,3 → "olcum"; girdi değişmedi (${c.join(', ')})`); }
// 2. Belirgin tepe (sık tekrar + yerel tepe) → olası sabit; bilinen varsayılan yalnız gerekçe
{ const E = []; for (let i = 0; i < 900; i++) E.push({ time: t(2022), dep: Math.max(0.5, +(12 + 6 * gauss()).toFixed(1)), src: 'USGS' }); for (let i = 0; i < 300; i++) E.push({ time: t(2022), dep: 10, src: 'USGS' });
  const r = siniflandir(E), o = r.ozet.find(g => g.kaynak === 'USGS'), v = o.olasiSabit.find(x => x.deger === 10);
  ok(v && v.gerekce.includes('sik_tekrar') && v.gerekce.includes('yerel_tepe') && v.gerekce.includes('bilinen_varsayilan') && r.siniflar.slice(900).every(x => x.sinif === 'olasi_sabit'), `USGS 10 km tepe: olası sabit (pay ${v && v.pay}; gerekçe ${v && v.gerekce.join('+')})`); }
// 3. Sık tekrar TEK BAŞINA yetmez: tamsayıya yuvarlanmış düzgün dağılımda en sık değer (≥%5) ama yerel tepe değil → olası sabit DEĞİL
{ const E = []; for (let i = 0; i < 2000; i++) E.push({ time: t(2012), dep: Math.max(1, Math.round(10 + 3 * gauss())), src: 'EMSC' });
  const r = siniflandir(E), o = r.ozet.find(g => g.kaynak === 'EMSC'), mod = [...E.reduce((m, e) => m.set(e.dep, (m.get(e.dep) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1])[0];
  ok(o.olasiSabit.length === 0 && mod[1] / E.length >= ESIK.sikPay, `düzgün (tamsayı) dağılım: en sık değer ${mod[0]} km (%${(100 * mod[1] / E.length).toFixed(0)}) ama yerel tepe yok → olası sabit yok`); }
// 4. dep_q = 'C' → "dusuk_kalite", "olasi_sabit" değil (tepe yoksa)
{ const E = []; for (let i = 0; i < 200; i++) E.push({ time: t(1980), dep: +(20 + 8 * gauss()).toFixed(1), src: 'ISC-GEM', dep_q: i % 4 === 0 ? 'C' : 'A' });
  const r = siniflandir(E), c = r.siniflar.filter((x, i) => E[i].dep_q === 'C');
  ok(c.every(x => x.sinif === 'dusuk_kalite' && x.gerekce.includes('dusuk_kalite_dep_q_C')) && !r.siniflar.some(x => x.sinif === 'olasi_sabit'), 'dep_q=C → "dusuk_kalite" (sabit sayılmaz)'); }
// 5. Katalog ve dönem bazlı: aynı değer bir dönemde tepe, diğerinde değil
{ const E = []; for (let i = 0; i < 400; i++) E.push({ time: t(2005), dep: +(9 + 4 * gauss()).toFixed(1), src: 'EMSC' }); for (let i = 0; i < 120; i++) E.push({ time: t(2005), dep: 2, src: 'EMSC' });
  for (let i = 0; i < 400; i++) E.push({ time: t(2022), dep: +(9 + 4 * gauss()).toFixed(1), src: 'EMSC' });
  const r = siniflandir(E), a = r.ozet.find(g => g.donem === '1998–2009'), b = r.ozet.find(g => g.donem === '2020+');
  ok(a.olasiSabit.some(x => x.deger === 2) && !b.olasiSabit.some(x => x.deger === 2), 'EMSC: 2 km 1998–2009\'da olası sabit, 2020+\'da değil (dönem bazlı)'); }
// 6. Küçük grup (< 50): olası sabit işaretlenmez
{ const E = []; for (let i = 0; i < 30; i++) E.push({ time: t(2020), dep: 10, src: 'AFAD' }); ok(!siniflandir(E).siniflar.some(x => x.sinif === 'olasi_sabit'), `grup < ${ESIK.enAzGrup} olay: işaretleme yok`); }
// 7. Gerçek veri (salt okunur): eq_historical EMSC 2010–2019'da 2 km; USGS aylık 10 km (bilinen); AFAD 2020+ 7 km (gözlenen)
{ const H = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/eq_historical.json'), 'utf8')).events, r = siniflandir(H), g = r.ozet.find(x => x.kaynak === 'EMSC' && x.donem === '2010–2019');
  ok(g && g.olasiSabit.some(x => x.deger === 2), `eq_historical EMSC 2010–2019 olası sabit: ${g && g.olasiSabit.map(x => x.deger + ' km (%' + (100 * x.pay).toFixed(0) + ')').join(', ')}`);
  const sabitISC = r.ozet.filter(x => x.kaynak === 'ISC').map(x => `${x.donem}: ${x.olasiSabit.map(v => v.deger).join('/') || '—'}`).join('; ');
  console.log('     ISC:', sabitISC, '| eksik', r.sayac.eksik || 0, '| sıfır', r.sayac.sifir_belirsiz || 0);
  const U = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/eq_month_usgs.json'), 'utf8')), UE = (U.events || U).map(e => ({ ...e, src: 'USGS' })), ru = siniflandir(UE), gu = ru.ozet[0];
  ok(gu.olasiSabit.some(x => x.deger === 10 && x.gerekce.includes('bilinen_varsayilan')), `USGS aylık: ${gu.olasiSabit.map(x => x.deger + ' km (' + x.gerekce.join('+') + ')').join(', ')}`);
  const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/eq_marmara_afad.json'), 'utf8')), AE = (A.events || A).map(e => ({ ...e, src: 'AFAD' })), ra = siniflandir(AE), ga = ra.ozet.find(x => x.donem === '2020+');
  ok(ga && ga.olasiSabit.some(x => x.deger === 7 && x.gerekce.includes('onceden_gozlenen_kume') && !x.gerekce.includes('bilinen_varsayilan')), `AFAD Marmara 2020+: ${ga && ga.olasiSabit.map(x => x.deger + ' km (%' + (100 * x.pay).toFixed(0) + ', ' + x.gerekce.join('+') + ')').join(', ')}`); }
// 8. Metadata ayrı ve dayanaklı
ok(BILINEN_VARSAYILANLAR.every(b => b.kaynak && Number.isFinite(b.deger) && ['yaygın', 'gözlenen'].includes(b.dayanak)), `bilinen varsayılanlar metadata (${BILINEN_VARSAYILANLAR.length} kayıt; dayanak: yaygın/gözlenen)`);
console.log(`\n${fail ? 'FAIL' : 'OK'}: ${pass} geçti, ${fail} kaldı`); process.exit(fail ? 1 : 0);
