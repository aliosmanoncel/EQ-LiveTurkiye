import fs from 'fs'; import { siniflandir } from './derinlik_kalite.mjs';
const R='/home/claude/eq-liveturkiye', g=JSON.parse(fs.readFileSync(R+'/data/iscgem_global.json')), A=g.alanlar, ix=k=>A.indexOf(k);
const ev=g.olaylar.map(r=>({time:r[ix('t')],dep:r[ix('dep')],dep_q:r[ix('dep_q')],unc:r[ix('dep_unc')],src:'ISCGEM'})), S=siniflandir(ev), t={};
ev.forEach((e,i)=>{ if(S.siniflar[i].sinif!=='olasi_sabit') return; const k=`${S.siniflar[i].grup}|${e.dep}|${e.dep_q}`; t[k]=t[k]||{n:0,u:[]}; t[k].n++; if(e.unc!=null)t[k].u.push(+e.unc); });
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:null};
console.log('ISC-GEM olası sabit: grup|değer|dep_q → n, medyan dep_unc');
Object.entries(t).sort((a,b)=>b[1].n-a[1].n).slice(0,24).forEach(([k,v])=>console.log(' ',k,v.n,med(v.u)));
// ISC-GEM ölçüm (A) dep_unc medyanı karşılaştırma
const a=ev.filter((e,i)=>S.siniflar[i].sinif==='olcum'&&e.dep_q==='A').map(e=>+e.unc); console.log('ölçüm A medyan dep_unc',med(a));
// Adıyaman fikstürü: EMSC 2020+ yıllara göre
const ad=JSON.parse(fs.readFileSync(R+'/scripts/fixtures/gk74_ctx_adiyaman_catalog.json')).events, Sa=siniflandir(ad);
console.log('Adıyaman özet', JSON.stringify(Sa.ozet.map(o=>[o.kaynak,o.donem,o.n,o.olasiSabit.map(s=>[s.deger,s.pay])])));
const y={}; ad.filter(e=>e.src==='EMSC').forEach(e=>{const k=String(e.time).slice(0,4); y[k]=y[k]||{n:0,d5:0,o:0}; y[k].n++; if(+e.dep===5)y[k].d5++; if(Math.abs(e.dep-Math.round(e.dep))>1e-6)y[k].o++;});
console.log('Adıyaman EMSC yıl:', Object.entries(y).filter(([k])=>k>='2018').map(([k,v])=>`${k}: n=${v.n} 5km=${(v.d5/v.n*100).toFixed(1)}% ondalık=${(v.o/v.n*100).toFixed(1)}%`).join(' | '));
// Aynı ölçüt yıl-alt-gruplarına uygulanırsa (EMSC Türkiye 2020+): hangi yıllarda 5 km işaretlenir
const h=JSON.parse(fs.readFileSync(R+'/data/eq_historical.json')).events.filter(e=>e.src==='EMSC'&&+String(e.time).slice(0,4)>=2020);
for(const yy of ['2020','2021','2022','2023','2024','2025','2026']){ const s=h.filter(e=>String(e.time).startsWith(yy)).map(e=>({...e,src:'EMSC'+yy})); const o=siniflandir(s).ozet[0]; console.log(' yıl',yy,'n',o.n,'işaretli',JSON.stringify(o.olasiSabit.map(q=>[q.deger,q.pay]))); }
