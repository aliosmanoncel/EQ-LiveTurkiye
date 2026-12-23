// index.html'deki Omori–Utsu ve Olasılıksal Artçı Özeti fonksiyonlarını kopyasız yükler (test ve geriye dönük sınama ortak).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function (dosya) {
  const src = fs.readFileSync(dosya || path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  const fn = name => { const i = src.indexOf('\nfunction ' + name + '('); if (i < 0) throw new Error('bulunamadı: ' + name);
    const j = src.slice(i + 1).search(/\n(?=[^\s}])/); return src.slice(i + 1, i + 2 + j); };
  const line = re => { const m = src.match(re); if (!m) throw new Error('bulunamadı: ' + re); return m[0].replace(/^const /, 'var '); };
  const ara = (a, z) => { const i = src.indexOf(a), j = src.indexOf(z); if (i < 0 || j < i) throw new Error('blok yok: ' + a); return src.slice(i, j); };
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext([line(/^const GR_QC = [^\n]*$/m), line(/^const LANCZOS_C = \[[\s\S]*?\];$/m),
    ...['mulberry32', 'logGamma', 'poissonSample', 'gammaSample', 'grPctl', 'computeBvalue', 'omoriDefaults'].map(fn),
    ara('const OMORI_C_MIN', '/* ── Panel: harita açılır').replace(/^const /gm, 'var ')].join('\n'), ctx);
  return ctx;
};
