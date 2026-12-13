# Dinamik katalog veri kalitesi — QC-1…QC-4 (2026-12-14)

Kaynak: Rapor 4, Bölüm 6 (EMSC ve USGS dinamik kataloglarının Mc(t) için yeterliliği). Kapsam yalnız veri kalitesi;
Mc(t) özelliği, hesap yöntemleri ve canlı yayın bu değişikliğin dışında.

## Değişiklikler (yalnız `index.html`; `data/` değişmedi)

| Kod | Ne değişti | Nerede |
| --- | --- | --- |
| QC-1 | Eksik/kesilmiş katalogda (tek sorgu limite takıldı, parçalı sorguda bölünemeyen 20.000'lik parça) Bölge Analizi Mc/b satırı **hesaplanmaz**; açıklayıcı uyarı gösterilir. Önceden "⚠ limite takıldı, Mc/b düşük olabilir" uyarısıyla hesaplanıyordu. | `computeRegionStatsLine` |
| QC-2 | Canlı EMSC/USGS bölge sorgusunda katalog kesme sınırı tespiti: N ≥ 50 ve en küçük 0,1 sınıfı = en kalabalık sınıf (MAXC) → otomatik Mc yerine "belirlenemez" uyarısı. Elle Mc seçilirse b hesaplanır, uyarı eklenir. Tarihsel Katalog ve statik kaynaklarda uygulanmaz. | `dkKesmeTespit`, `dkKesmeMetni` (yeni), `computeRegionStatsLine` |
| QC-3 | USGS parçalı sorguda 20.000'e ulaşan parça yeniden bölünür (ikiye ayrılır, yarılar sayılır, gerekirse daha da bölünür); kesik parçanın olayları kullanılmaz. Bölünemeyen (< 2 saat) parçada eski davranış (anyCapped). Parça günlüğünde "↯ yeniden bölündü". | `fetchUsgsChunked`, `renderChunkLog` |
| QC-4 | USGS GeoJSON `net`, `sources`, `type` alanları olay nesnesinde korunur (`net`, `sources`, `evtype`). USGS bölge bilgi kutusunda kaynak ağ dağılımı ve deprem dışı olay sayısı gösterilir. Olaylar süzülmez. | `parseGeoJSON`, `usgsKaynakQcSatiri` (yeni), `renderRegionInfo` |

Değişen fonksiyonlar (main `1102799` ile metin karşılaştırması, 644 → 647 fonksiyon):
`parseGeoJSON`, `computeRegionStatsLine`, `renderRegionInfo`, `fetchUsgsChunked`, `renderChunkLog`; eklenen:
`usgsKaynakQcSatiri`, `dkKesmeTespit`, `dkKesmeMetni`. Korunan 52 fonksiyon (computeMc, computeMcScale, computeMcSrc,
mcScale, computeBvalue, computeBvalueBender, bCiFields, bCiTxt, bGrid*, GK74*, P30*, Poisson*, Weichert*, Reasenberg*,
decluster*, cs*) **metin olarak birebir aynı**; yalnız gösterim sarmalayıcısı `computeRegionStatsLine` değişti.

## Kabul testleri

`scripts/tarayici/dinamik_katalog_qc_regresyon.js` (ağ taklit edilir; sentetik EMSC metni ve 25.000 olaylı sahte USGS
veri tabanı, count servisi gerçeğin %60'ını döndürür). Aynı betik main üzerinde de çalıştırıldı.

| Test | Dal | main (eski davranış) |
| --- | --- | --- |
| K1a limitte (500/500) Mc yok | GEÇTİ | KALDI (Auto-Mc 2,5 + "düşük olabilir") |
| K1b limit altı (499) Mc var — kontrol | GEÇTİ | GEÇTİ |
| K1c bölünemeyen parça (anyCapped) Mc yok | GEÇTİ | KALDI |
| K2a M 2,0'da kesik katalog → uyarı | GEÇTİ | KALDI (Auto-Mc 2,2 = kesme + 0,2) |
| K2b doğal katalog Mc var — kontrol | GEÇTİ | GEÇTİ |
| K2c elle Mc 2,5 → b var + kesme uyarısı | GEÇTİ | KALDI (uyarı yok) |
| K2d Tarihsel Katalogda kural uygulanmaz — kontrol | GEÇTİ | GEÇTİ |
| K3 USGS 20.000'lik parça yeniden bölünür (25.000/25.000 olay) | GEÇTİ | KALDI (20.000 olay, anyCapped) |
| K4a parseGeoJSON net/sources/evtype | GEÇTİ | KALDI |
| K4b bilgi kutusu ağ + deprem dışı sayısı, süzme yok | GEÇTİ | KALDI |
| E sayfa hatası yok | GEÇTİ | GEÇTİ |

Ham çıktılar: `kabul_testi_dal.txt`, `kabul_testi_main_eski_davranis.txt`.

## Regresyon

- JS birim testleri (`scripts/test_*.js`, 20 dosya): hepsi rc=0; çıktılar main ile aynı, yalnız `test_fit_range.js`
  "git HEAD" referans notu farklı (çalışma ağacı değiştiği için beklenen; önceki PR'lardaki gibi).
  (`birim_testleri_dal.txt`, `birim_testleri_main.txt`)
- `scripts/emsc_tests/emsc_chunk.test.mjs`: 8/8 geçti (modül değişmedi).
- P30 Python testleri (`scripts/p30/test_p30.py`, `test_p30_vatandas.py`): 30/30 geçti.
- Tarayıcı regresyonları (dal üzerinde): `gk74_dugme`, `rb_url_durum`, `turkiye_entegrasyon_regresyon`,
  `afad_kaynak_regresyon`, `lp_kapsam_regresyon` — hepsi geçti, sayfa hatası yok.
- `p30_yerel_b_dogrulama.js` çalıştırılamadı: `/tmp/eq_annual_tr.json` ve `/tmp/fik105.json` girdi dosyaları bu
  ortamda yok. P30/yerel b fonksiyonları metin olarak değişmediği için risk düşük; yine de eksik olarak raporlanır.

## Bilinen sınırlar

- QC-1/QC-2 yalnız Bölge Analizi Mc/b satırını kapsar. Zaman–Büyüklük paneli (G–R, P30, Poisson) kendi mevcut
  kesilme QC'sini (`capTime`/`capChunk`, "sorgu kesilmiş: T, b, λ geçersiz") korur; P30 ve Poisson'a dokunmamak için
  orada Mc hesabı kapatılmadı.
- QC-2 kesmeyi tüm sorgu dönemi için test eder; dönem içi (ör. yalnız 2015–2022) kesmeyi bulmak Mc(t) özelliğinin işidir.
- QC-4 olayları süzmez; deprem dışı olaylar istatistiklere girmeye devam eder (yalnız sayıları gösterilir).
