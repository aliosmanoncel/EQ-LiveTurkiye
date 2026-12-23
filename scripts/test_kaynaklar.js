// references/ denetimi (ağ gerekmez): zotero-export.json CSL-JSON alanları, DOI biçimi, yinelenen kimlik; formül eşleştirmesinin
// her atfı dosyada var mı; koddaki işlev adı index.html'de var mı. Kullanım: node scripts/test_kaynaklar.js
'use strict';
const fs = require('fs'), path = require('path'), K = path.join(__dirname, '..'), oku = f => JSON.parse(fs.readFileSync(path.join(K, 'references', f)));
const Z = oku('zotero-export.json'), F = oku('formul-eslesme.json'), src = fs.readFileSync(path.join(K, 'index.html'), 'utf8'), hata = [], id = new Set();
for (const r of Z) { const a = r.id || '(kimliksiz)';
  if (id.has(r.id)) hata.push(`${a}: yinelenen id`); id.add(r.id);
  for (const k of ['id', 'type', 'title', 'author', 'issued', 'container-title', 'DOI']) if (!r[k] || (Array.isArray(r[k]) && !r[k].length)) hata.push(`${a}: ${k} eksik`);
  if (!/^10\.\d{4,9}\/\S+$/.test(r.DOI || '')) hata.push(`${a}: DOI biçimi`);
  if (!Number.isInteger(+(((r.issued || {})['date-parts'] || [[]])[0][0]))) hata.push(`${a}: yıl`); }
for (const e of F.eslesme) { for (const k of e.kaynak) if (!id.has(k)) hata.push(`${e.kod}: ${k} zotero-export.json içinde yok`);
  if (!e.kaynak.length && !/PROJE/.test(e.durum)) hata.push(`${e.kod}: kaynaksız ve PROJE etiketi yok`);
  if (!/^\(/.test(e.kod)) for (const f of e.kod.split(', ')) if (!src.includes('\nfunction ' + f + '(')) hata.push(`${f}: index.html'de yok`); }
console.log(hata.length ? '!! ' + hata.join('\n!! ') : `ok: ${Z.length} kaynak, ${F.eslesme.length} eşleştirme`); process.exit(hata.length ? 1 : 0);
