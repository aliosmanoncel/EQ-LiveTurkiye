# EQ-Live — Katman Coğrafi Kapsam İlkesi

**Sürüm:** v1 · **Yürürlük:** 2026-12-07 · **Kayıt dosyası:** [`data/layer_coverage.json`](../data/layer_coverage.json)
**İlişkili politika:** [`EXTERNAL_TOOLS_POLICY.md`](EXTERNAL_TOOLS_POLICY.md), P4 ("noktaya göre, moda göre değil")

## İlke

Bir katmanın görünür olup olmadığını **seçilen mod (Türkiye / EMSC / Global) değil, verinin coğrafi kapsamı** belirler.

- Modlar katalog kaynağını ve kapsamını seçer (EMSC, USGS…). Katman servisleri (WMS, karo) ise kendi kapsamlarında çizer, kapsam dışında saydamdır.
- Bu yüzden katman düğmeleri ve lejantları üç modda da görünür.
- Bir katman açıldığında görünür harita alanı katmanın kapsamıyla kesişmiyorsa kullanıcıya kısa bir bilgi notu gösterilir. Harita kendiliğinden kaydırılmaz.
- Bu ilke **görünürlüğü** düzenler. Hiçbir hesaplamayı değiştirmez; katmanları birbiriyle birleştirmez (örneğin Vs30 ile PGA birleştirilmez, EETIP P7).

## Yürürlükteki katmanlar

| Katman | Kapsam (yaklaşık) | Kaynak | Not |
|---|---|---|---|
| VS30 Tabanlı Zemin Özellikleri | Türkiye ve çevresi (`vs30_regions.json`) | USGS Global Vs30 Mosaic | Nokta sorgusu bölge kaydına göre (PR #71) |
| Hazard (AFAD TDTH) | Türkiye | AFAD/ÇŞB TUCBS WMS | Referans zemin Vs30 = 760 m/s |
| Risk (ESRM20) | Avrupa (Türkiye dâhil) | EFEHR/GEM, Crowley vd. 2021 | Risk endeksi; tehlike değildir |
| Av.Hazard (ESHM20) | Avrupa–Akdeniz (Türkiye dâhil) | EFEHR/ETH Zürich, Danciu vd. 2021 | Referans kaya Vs30 = 800 m/s |

`bbox` değerleri **yaklaşıktır** (`approx: true`). Yalnız bilgi notunun gösterilip gösterilmeyeceğine karar vermek için kullanılır; sınır gösterimi değildir.

## Kapsam dışı (bu sürüm)

- b-değeri, fraktal, gerinim ve tarihsel deprem katmanları katalog analizine dayanır ve şimdilik Türkiye bölgesel verisine bağlıdır (`tr-only`). Katalog kaynaklarının (EMSC, USGS, AFAD…) bağımsız coğrafi veri katmanları olarak ele alınması ayrı bir mimari çalışma konusudur.
- USGS ve GEM araç entegrasyonları sonraki aşamalardadır (`official_hazard_tools.json` → `planned_not_enabled`).

## Yeni katman eklerken

1. `data/layer_coverage.json` içine `id`, `name_tr`, `coverage_tr`, `bbox`, `approx` ve `source` alanlarıyla kayıt ekleyin.
2. Düğmeye ve lejanta `tr-only` sınıfı vermeyin; servis kapsam dışında zaten saydamdır.
3. `toggleLayer` içinde katman açıldığında `layerCoverageNote('<id>')` çağırın.
4. Üç modda, kapsam içi ve kapsam dışı bir görünümle test edin.
