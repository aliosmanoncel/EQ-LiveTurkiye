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

## Üç durum ayrımı: veri yok · servis erişilemiyor · karo yükleme kısmen başarısız

Boş görünen bir harita hiçbir durumda "tehlike düşük ya da sıfır" diye sunulmaz. EQ-Live üç durumu birbirinden ayırır:

| Durum | Nasıl anlaşılır | Kullanıcıya gösterilen |
|---|---|---|
| **1. Veri yok** | Görünür harita alanı katmanın kapsamı dışında (`bbox`) | Kapsam notu (`#layerCovNote`, 9 sn): "veri yalnız … için var" |
| **2. Servis erişilemiyor** | Bir yükleme döngüsünde **hiçbir** karo yüklenemedi | Kalıcı uyarı (`#layerSvcNote`): `service_unreachable_tr` |
| **3. Karo yükleme kısmen başarısız** | Bazı karolar yüklendi, bazıları yüklenemedi | Kalıcı uyarı (`#layerSvcNote`): `service_partial_tr` |

- Uyarı, katman kapatılınca ya da sonraki yükleme döngüsünde tüm karolar yüklenince kendiliğinden kalkar.
- Bu yalnız bilgilendirmedir: servis adresi, katman parametreleri ve hesaplar değişmez.
- İlk uygulama yalnız AFAD Hazard katmanında (`layerServiceWatch(hazardLayer, 'hazard')`). Başka bir katmana uygulamak için `layer_coverage.json` kaydına `service_unreachable_tr` ve `service_partial_tr` eklenir ve katman oluşturulurken `layerServiceWatch(<katman>, '<id>')` çağrılır.

## Kapsam dışı (bu sürüm)

- b-değeri, fraktal, gerinim ve tarihsel deprem katmanları katalog analizine dayanır ve şimdilik Türkiye bölgesel verisine bağlıdır (`tr-only`). Katalog kaynaklarının (EMSC, USGS, AFAD…) bağımsız coğrafi veri katmanları olarak ele alınması ayrı bir mimari çalışma konusudur.
- USGS ve GEM araç entegrasyonları sonraki aşamalardadır (`official_hazard_tools.json` → `planned_not_enabled`).

## Yeni katman eklerken

1. `data/layer_coverage.json` içine `id`, `name_tr`, `coverage_tr`, `bbox`, `approx` ve `source` alanlarıyla kayıt ekleyin.
2. Düğmeye ve lejanta `tr-only` sınıfı vermeyin; servis kapsam dışında zaten saydamdır.
3. `toggleLayer` içinde katman açıldığında `layerCoverageNote('<id>')` çağırın.
4. Üç modda, kapsam içi ve kapsam dışı bir görünümle test edin.

### Yanıt vermeyen servis (2026-12-07)
Dördüncü durum: **yanıt yok**. Görünür bir karo 15 saniye (`LAYER_SVC_STALL_MS`) içinde yanıt almazsa `#layerSvcNote` gösterilir
(`service_noresponse_tr`, durum `noresponse`). Dört durumun ayrımı:

| Durum | Koşul | Uyarı |
|---|---|---|
| Yavaş yanıt | Görünür karo bekliyor, < 15 sn | Değişmez; normal yükleme sayılır |
| Yanıt yok | Görünür karo ≥ 15 sn yanıt almadı | `noresponse` |
| Başarısız | Yanıt geldi, karo hata verdi | `unreachable` (hiç başarılı yok) / `partial` (bir kısmı başarılı) |
| Başarılı | Görünür karoların tümü yüklendi | Uyarı kalkar |

İstekler **iptal edilmez**, yeniden de denenmez. Sonradan gelen yanıtlar (`tileload`, `tileerror`) durumu hemen günceller.
Yükleme sürerken saniyede bir yapılan denetim yalnız görünür karoların bekleme süresine bakar.
Test: `scripts/tarayici/hazard_uyari_yanit_yok_regresyon.js`.

### Durum hesabı: ekranda görünen karolar (2026-12-07 düzeltmesi)
Servis durumu yalnız son yükleme döngüsüne göre değil, **o an ekranda görünen karolara** göre belirlenir
(`layerServiceVisibleState`). Gerekçe: servis geri geldikten sonra harita kaydırılınca Leaflet yalnız
yeni karoları ister; önceden hata vermiş karolar boş kalır. Görünür alanda hatalı karo kaldıkça uyarı
"kısmen başarısız" olarak sürer; görünür karoların tümü yüklendiğinde (yakınlaştırma, katmanı kapatıp
açma vb.) kendiliğinden kalkar. Karo yeniden denenmez; servis adresi ve parametreleri değişmez.

### Mobil görünürlük (2026-12-07)
Mobil panel yığınında (≤600 px ya da `?mobil=1`) `#topBar` kapalı "☰ Paneller" menüsüne taşınır. Bu yüzden `#layerCovNote` ve
`#layerSvcNote` mobilde haritanın üstündeki `#mapNotes` kutusuna alınır (`mapNotesSync`). Paneller menüsü kapalıyken de görünürler;
yakınlaştırma düğmeleri ve Paneller düğmesiyle çakışmazlar. Masaüstünde notlar `#topBar` içinde, eski yerlerinde kalır.
Ekran genişleyip daralınca notlar yerlerine döner. Notların metni ve gösterilip gizlenme mantığı değişmez.
Test: `scripts/tarayici/hazard_uyari_mobil_regresyon.js` (CI: `.github/workflows/hazard-uyari.yml`).
