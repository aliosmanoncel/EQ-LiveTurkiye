# EQ-LiveTurkiye ham katalog arşivi (AFAD + EMSC)

**Sürüm:** F1 · **Başlangıç:** 2026-12-07 · **Toplayıcı:** `scripts/arsiv_topla.py` · **İş akışı:** `.github/workflows/arsiv-gunluk.yml`

## Amaç
EQ-LiveTurkiye'nin kendi tarihsel AFAD ve EMSC deprem arşivini oluşturmak. AFAD'ın `apiv2/event/filter` servisi 2026-12-07'de son yaklaşık 11 günden eski kayıtları döndürmüyordu (bkz. `AFAD_INTEGRATION_PHASE1.md`, F0 tanısı). Bu yüzden arşiv geriye dönük doldurulmaz; **her gün biriktirilir**.

## Kurallar
| # | Kural | Uygulama |
|---|---|---|
| 1 | Bağımsız arşiv | `data/arsiv/afad/` ve `data/arsiv/emsc/` ayrı tutulur; kaynaklar birleştirilmez. |
| 2 | Orijinal kayıt değişmez | Her satırın `kayit` alanı, kaynağın gönderdiği nesnenin aynısıdır (AFAD JSON nesnesi, EMSC GeoJSON Feature). Dosyalara yalnız sona ekleme yapılır; var olan satır düzenlenmez ya da silinmez. |
| 3 | Otomatik | Her gün 03:17 UTC'de çalışır; elle tetiklenebilir (`workflow_dispatch`). |
| 4 | Yeniden deneme | Her pencere çalışma içinde 3 kez denenir (artan bekleme). Yine başarısızsa `cekim_kaydi.jsonl` dosyasına `basarisiz` yazılır ve sonraki çalışmalarda (30 gün boyunca) yeniden denenir. |
| 5 | Yineleme denetimi | (kimlik, içerik özeti) arşivde zaten varsa kayıt yazılmaz. Aynı kimlik farklı içerikle gelirse (kaynak kaydı revize etmişse) eski satır korunur; yeni satır `surum+1` ve `onceki_ozet` ile eklenir. |
| 6 | Köken | Her satırda `kaynak`, `kimlik`, `alinma_zamani` (UTC), `sorgu` (`url`, `baslangic`, `bitis`), `icerik_ozeti` (sha256) ve `surum` bulunur. |

## Dosya düzeni
```
data/arsiv/
  afad/ham/YYYY/YYYY-MM-DD.jsonl   ← kaydın kendi oluş günü (AFAD "date")
  emsc/ham/YYYY/YYYY-MM-DD.jsonl   ← kaydın kendi oluş günü (EMSC "properties.time")
  cekim_kaydi.jsonl                ← her pencere denemesi: durum, deneme sayısı, gelen/yeni/yinelenen/revizyon, sınırda
```
Örnek satır (kısaltılmış):
```json
{"kaynak":"AFAD","kimlik":"700768","alinma_zamani":"2026-12-08T03:17:40Z",
 "sorgu":{"url":"https://deprem.afad.gov.tr/apiv2/event/filter?...","baslangic":"2026-12-07T00:00:00Z","bitis":"2026-12-08T00:00:00Z"},
 "icerik_ozeti":"sha256:…","surum":1,"kayit":{ …AFAD'ın gönderdiği nesne, dokunulmadan… }}
```

## Sorgu
- Kutu: Türkiye, 34–43° K ve 25–46° D; iki kaynak için de aynı. Büyüklük alt sınırı yok.
- Pencereler UTC günleridir. Her çalışmada son 3 gün yeniden çekilir; geç eklenen kayıtlar ve revizyonlar böylece yakalanır.
- Pencere başına sınır 5000 kayıttır. Sınıra ulaşılırsa çekim kaydında `sinirda=true` yazılır.

## Okuma kuralı (F2 ve sonrası)
Bir olayın güncel hâli, o kimliğin **en yüksek `surum`** satırıdır. Önceki sürümler revizyon geçmişi olarak korunur. Kaynaklar arasında eşleştirme arşivde değil, karşılaştırma raporunda yapılır (F2); arşiv kaynakları hiçbir zaman birbirine bağlamaz.

## Boyut
Türkiye kutusunda yaklaşık AFAD 100–200 ve EMSC 50–150 olay/gün beklenir; satır başına ~0,6–1 KB tutar. Bu, yılda yaklaşık 40–100 MB düz metin eder. Arşiv bilerek sıkıştırılmadan tutulur: değişiklikler git'te satır satır izlenebilir. Boyut büyüdükçe yıllık sıkıştırma ayrı bir karar olarak değerlendirilebilir.
