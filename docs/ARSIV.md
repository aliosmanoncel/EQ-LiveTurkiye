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

## Bütünlük doğrulaması (her günlük çalışmada)
`scripts/arsiv_dogrula.py` arşivi **yalnız okur**: hiçbir satırı düzeltmez, silmez ya da yeniden yazmaz. Her çalışmada iki kez çalışır:
1. **Ön doğrulama** (toplamadan önce, mevcut arşiv): bozukluk varsa toplama hiç yapılmaz.
2. **Son doğrulama** (toplamadan sonra, commit'ten önce): bozukluk varsa **commit yapılmaz**, arşive yeni veri girmez.

| Denetim | Anlamı |
|---|---|
| D1 | Her satır geçerli JSON ve tüm köken alanları (`kaynak`, `kimlik`, `alinma_zamani`, `sorgu.url/baslangic/bitis`, `icerik_ozeti`, `surum`, `kayit`) mevcut |
| D2 | Hash doğrulaması: `icerik_ozeti == sha256(kayit)`. Sonradan değiştirilmiş bir kayıt yakalanır |
| D3 | `afad/` dizininde yalnız AFAD, `emsc/` dizininde yalnız EMSC satırı var |
| D4 | Mükerrer kayıt yok: aynı (kaynak, kimlik, özet) üçlüsü ikinci kez yazılmamış |
| D5 | Sürüm zinciri 1, 2, 3… diye kesintisiz ilerliyor; her `onceki_ozet` bir önceki sürümün özetine eşit |
| D6 | Yalnız sona ekleme: git HEAD'deki her arşiv dosyası, yeni dosyanın baş kısmı olarak aynen duruyor. Hiçbir geçmiş satır ya da dosya değiştirilmemiş veya silinmemiş (`cekim_kaydi.jsonl` ve `dogrulama_kaydi.jsonl` dahil) |

- **Başarısızlık:** iş akışı düşer ve GitHub depo sahibine bildirim gönderir. Hatalar ayrı bir raporda verilir: `arsiv-dogrulama-hata-raporu` artifact'ı (`dogrulama_raporu.json` ve `.md`) ile iş özeti. Arşiv otomatik olarak düzeltilmez ve üzerine yazılmaz; müdahale elle ve ayrı bir PR'la yapılır.
- **Başarı:** son doğrulamanın tarihi, sonucu ve sayıları (dosya, satır, kimlik, revizyon) `data/arsiv/dogrulama_kaydi.jsonl` dosyasına sona eklenerek kaydedilir.
- **Doğrulayıcının testi:** `scripts/test_arsiv_topla.py` sentetik bozulma senaryoları içerir: kayıt değiştirme, satır çoğaltma, sürüm zinciri bozma, geçmiş satırı silme ya da değiştirme, bozuk JSON, eksik köken alanı ve kaynak karışması. Ayrıca yalnız sona eklemenin geçtiği, hata raporunun ayrı yazıldığı, başarısız doğrulamanın kayda geçmediği ve başarılının kaydedildiği sınanır.

## Dosya düzeni
```
data/arsiv/
  afad/ham/YYYY/YYYY-MM-DD.jsonl   ← kaydın kendi oluş günü (AFAD "date")
  emsc/ham/YYYY/YYYY-MM-DD.jsonl   ← kaydın kendi oluş günü (EMSC "properties.time")
  cekim_kaydi.jsonl                ← her pencere denemesi: durum, deneme sayısı, gelen/yeni/yinelenen/revizyon, sınırda
  dogrulama_kaydi.jsonl            ← başarılı bütünlük doğrulamaları: tarih, aşama, sonuç, sayılar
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

## F2 — AFAD ↔ EMSC karşılaştırma raporu
`scripts/arsiv_karsilastir.py` arşivi **yalnız okur** ve her gün iki rapor üretir: `data/arsiv/rapor/afad_emsc_karsilastirma.json` ve `.md`. Rapor her çalışmada yeniden yazılır; ham arşiv (`ham/`) hiç değişmez.

| Adım | Kural |
|---|---|
| Güncel sürüm | Her kimliğin en yüksek `surum` satırı kullanılır. |
| Ortak dönem | İki kaynağın da **tam UTC gününü** başarıyla çektiği günler (`cekim_kaydi.jsonl`). Arşiv büyüdükçe dönem kendiliğinden genişler. |
| Eşleştirme | Aday çift: \|Δt\| ≤ 60 sn ve uzaklık ≤ 100 km. Puan (Δt/60)² + (d/100)²; en düşük puandan başlayarak bire-bir eşleştirilir. |
| Farklar (AFAD − EMSC) | Δt; episantr uzaklığı ve kuzey/doğu bileşenleri; Δderinlik (iki değer de varsa); Δbüyüklük **yalnız aynı tür** çiftlerinde (ör. ML↔ML). Farklı tür çiftleri sayılır ama karşılaştırılmaz. |
| İstatistik | n, ortalama, medyan, std, MAD, p05, p95, min, maks |
| Bağımsızlık | EMSC `auth` dağılımı raporlanır. Farklar EMSC auth=AFAD ve auth≠AFAD gruplarında ayrıca verilir: AFAD kaynaklı EMSC kayıtları bağımsız gözlem değildir. |
| Algılama | Büyüklük aralıklarına göre (0,5) eşleşme oranı, iki yönde |
| Duyarlılık | Eşleşme sayısı üç eşik setinde: 30 sn/50 km, 60 sn/100 km, 120 sn/150 km |
| Derinlik kalitesi | Tam sayı derinlik payı (sabit ya da varsayılan derinlik belirtisi) |
| Zaman | AFAD `date` UTC kabul edilir. Δt medyanı 600 sn'yi aşarsa raporda saat kayması uyarısı çıkar. |
| **Veri bağımlılığı** | **Her raporun başında kalıcı uyarı** (`BAGIMLILIK_UYARISI`) yer alır: EMSC'nin Türkiye kayıtlarının önemli bir bölümü AFAD çözümlerinin aktarımıdır, bu yüzden yüksek eşleşme oranı **bağımsız doğruluk kanıtı değildir**. Uyarı veriden bağımsızdır ve kaldırılmamalıdır. Buna ek olarak aynı çözüm payı (`ayni_cozum_payi`, `konum_0_1km_payi`) veriden hesaplanır. |

Test: `scripts/test_arsiv_karsilastir.py`. Bilinen farklarla üretilmiş sentetik arşiv kullanır; ham arşivin değişmediğini de denetler.
