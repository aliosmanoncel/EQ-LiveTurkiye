// Düğüm testi (CI): "Yakınımdaki Depremler" panelinin kapsam satırı ve Güncel Deprem Etkinliği Göstergesi metni (2026-12-13).
// Ağ ve tarayıcı gerekmez: index.html'den lpKapsamMetni() ve P30 bloğu çıkarılıp vm içinde çalıştırılır.
// Kullanım: node scripts/tarayici/lp_kapsam_regresyon.js [index.html]
const fs = require('fs'), vm = require('vm'), path = require('path');
const s = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', '..', 'index.html'), 'utf8');
let hata = 0; const ok = (c, m) => { console.log((c ? 'GEÇTİ ' : 'KALDI ') + m); if (!c) hata++; };
const a = s.indexOf('function lpKapsamMetni(o) {'), b = s.indexOf('if (typeof window !== \'undefined\') window.eqLpKapsamMetni');
ok(a > 0 && b > a, 'lpKapsamMetni bulundu');
const ctx = { Date, Number, Math }; vm.createContext(ctx); vm.runInContext(s.slice(a, b) + '\nglobalThis.f = lpKapsamMetni;', ctx);
const t = (y) => new Date(y + 'T00:00:00Z');
// 1) Sınıra ulaşılmamış, 90 gün, büyüklük kutusu boş
let h = ctx.f({ n: 108, kaynak: 'EMSC', bas: t('2026-09-14'), bit: t('2026-12-13'), magMin: '', sinir: 500, sinirda: false, parcali: false, ilk: +t('2026-09-15'), son: +t('2026-12-09') });
ok(/EMSC canlı sorgu · 2026-09-14 → 2026-12-13/.test(h), 'pencere tarihleri ve kaynak yazılıyor');
ok(/tüm büyüklükler/.test(h), 'boş büyüklük kutusu "tüm büyüklükler" olarak yazılıyor');
ok(!/en yeni 500 olayla sınırlı/.test(h) && /tamamı alındı \(108 < 500/.test(h), 'sınıra ulaşılmadığında uyarı yok, tam alındığı yazıyor');
ok(/son 365 gün/.test(h) && /bağımsızdır/.test(h), 'göstergenin ayrı penceresi belirtiliyor');
// 2) 1 Yıl, 500 sınırına ulaşılmış
h = ctx.f({ n: 449, kaynak: 'EMSC', bas: t('2025-12-13'), bit: t('2026-12-13'), magMin: '2.5', sinir: 500, sinirda: true, parcali: false, ilk: +t('2026-03-23'), son: +t('2026-12-09') });
ok(/en yeni 500 olayla sınırlı/.test(h) && /2026-03-23 → 2026-12-09 \(261 gün\)/.test(h), 'sınır uyarısı, gerçek kapsanan aralık ve gün sayısı');
ok(/b, Mc ve diğer dinamik hesaplar bu 500 olayla/.test(h) && /20\.000/.test(h), 'dinamik hesapların 500 olayla yapıldığı ve çözüm yolu');
h = ctx.f({ n: 500, kaynak: 'EMSC', bas: t('2026-09-14'), bit: t('2026-12-13'), magMin: '', sinir: 500, sinirda: true, parcali: false, ilk: +t('2026-12-12') + 3600e3 * 6, son: +t('2026-12-12') + 3600e3 * 18 });
ok(/\(12 saat\)/.test(h), 'çok etkin bölgede kapsam saat olarak yazılıyor');
ok(/M ≥ 2.5/.test(ctx.f({ n: 1, kaynak: 'EMSC', bas: t('2026-01-01'), bit: t('2026-02-01'), magMin: '2.5', sinir: 500, sinirda: false, parcali: false, ilk: null, son: null })), 'büyüklük eşiği yazılıyor');
// 3) Parçalı sorgu
h = ctx.f({ n: 20000, kaynak: 'USGS', bas: t('2020-01-01'), bit: t('2026-12-13'), magMin: '', sinir: 20000, sinirda: true, parcali: true, ilk: null, son: null });
ok(/Parçalı sorguda/.test(h) && /USGS/.test(h), 'parçalı sorgu uyarısı');
// 3b) C4 (PR #122 D4): uyarı doğru nedeni söyler
h = ctx.f({ n: 20000, kaynak: 'USGS', bas: t('2020-01-01'), bit: t('2026-12-13'), magMin: '', sinir: 20000, sinirda: true, parcali: true, neden: 'parca-siniri', ilk: null, son: null });
ok(/20\.000 kayıt sınırına ulaştı ve bölünemedi/.test(h) && !/EMSC sorgusunda/.test(h), 'C4: parçalı USGS, parça sınırı nedeni');
h = ctx.f({ n: 0, kaynak: 'EMSC', bas: t('2020-01-01'), bit: t('2026-12-13'), magMin: '', sinir: 20000, sinirda: true, parcali: true, neden: 'emsc-eksik', ilk: null, son: null });
ok(/Parçalı EMSC sorgusunda bazı parçalar indirilemedi/.test(h) && !/20\.000/.test(h), 'C4: parçalı EMSC, indirilemeyen parça nedeni (20.000 denmez)');
// 4) P30 metni: algoritmaya uygun açıklama ve aralığın kapsamı
const pa = s.indexOf('/* P30-BASLA'), pb = s.indexOf('/* P30-BITIR */'); const blok = s.slice(pa, pb);
ok(/yalnız sayım \(Poisson\) belirsizliğini/.test(blok) && /b değeri, Mc ve büyüklük belirsizliği bu aralığa dahil değildir/.test(blok), 'aralığın yalnız sayım belirsizliği olduğu açıklanıyor');
ok(/son 365 günde kaydedilen ve kayıt tamlığı eşiğinin \(Mc\)/.test(blok), 'pencere ve Mc açıklaması');
ok(!/değişim dikkate alınarak/.test(blok), 'algoritmaya uymayan "değişim" ifadesi yok');
ok(/Deprem etkinliğinin düşük olması, deprem tehlikesinin düşük olduğu anlamına gelmez/.test(blok), 'temel ilke korunuyor');
// 5) Varsayılan pencere 90 Gün korunuyor
ok(/let hours\s*=\s*2160\b/.test(s) || /hours\s*=\s*2160/.test(s), 'varsayılan zaman penceresi 2160 saat (90 Gün)');
console.log(hata ? `${hata} test KALDI` : 'Tüm testler GEÇTİ'); process.exit(hata ? 1 : 0);
