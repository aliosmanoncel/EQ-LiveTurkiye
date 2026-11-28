# EMSC parçalı katalog sorgusu — API doğrulaması, tasarım ve test raporu

Tarih: 2026-11-28 · Dal: `emsc-parcali-sorgu` (taban `main` b0e47a8, #29–#32 birleşmiş)

## 1. Mevcut akış (değişiklikten önce)

- **EMSC:** `fetchRegionEventsLive` dikdörtgen sınırlar için tek bir `query?format=text&limit=<Limit>&orderby=time` isteği gönderiyordu. Ham kayıt sayısı `limit`e ulaşırsa `regionCapped` açılıyor ve en yeni 20.000 olay kalıyordu. `parseEMSCText` olay kimliğini saklamıyordu.
- **USGS:** `fetchUsgsChunked` `count` ile toplamı alıyor, aralığı her parça en çok 18.000 olay olana dek ikiye bölüyor ve parçaları **[t0, mid] ile [mid + 1 ms, t1]** olarak indiriyordu. Tekilleştirme `eventid` ile yapılıyordu; yeniden deneme yoktu.

## 2. EMSC'nin gerçek davranışı (canlı ölçüm, Chrome, 2026-11-28)

Ölçüm dikdörtgeni: 37,5–41,3 K, 21,5–29,5 D.

| Konu | Ölçüm |
|---|---|
| `count` ve `counts` | İkisi de çalışıyor. Yanıt `<?xml version="1.0"?><Counts><Events>N</Events></Counts>`. 2013-01-01 → 2026-11-28 için N = 94.644 |
| Sayım = sorgu | 1 ay: 653 = 653. 2 yıl: 5.748 = 5.748 |
| `limit` | `limit=20000` → 20.000 satır. `limit=20001` → **sessizce 20.000**. `limit` verilmezse ya da 30.000 istenirse istek başarısız oluyor (tarayıcıda CORS hatası) |
| Zaman aralığı | **[starttime, endtime)**: başlangıç dahil, bitiş hariç. 18:29:27.2Z'deki olay `[.., T]` sorgusunda gelmedi, `[T, T+100 ms)` sorgusunda geldi. Aynı damgalı çift (23:58:46.8Z) için `[T, T]` → 0, `[T, T+100 ms)` → 2 |
| Zaman çözünürlüğü | 2 yıllık örnekte: %90,7'si 0,1 s, %9,2'si 0,01 s, 5 olay µs. Aynı damgalı 1 çift |
| EventID | `YYYYMMDD_NNNNNNN`; örnekteki 5.748 satırın hepsinde benzersiz |
| `offset` | `offset=20001` çalışıyor. Aynı sorgu iki kez aynı sonucu verdi ve artan sıra korundu. Ancak canlı güncellemeler sırasında anlık görüntü (snapshot) garantisi **doğrulanamaz** → kullanılmadı |

**Sonuç:** USGS düzeni EMSC'ye kopyalansaydı, bölme anına denk gelen olaylar kaybolurdu: `[.., mid]` bitişi hariç tutar, sonraki parça `mid + 1 ms`'den başlar.

## 3. Tasarım

- **Bitişik yarı açık parçalar** [t0, m) ve [m, t1). Her an tam olarak bir parçaya düşer.
- **Plan:** önce toplam sayım alınır, sonra parçalar her biri en çok 18.000 olay içerene dek ikiye bölünür. En kısa parça 1 dakika.
- **İndirme:** sıralı (`orderby=time-asc`, `limit=20000`), parçalar arasında 300 ms bekleme.
- **Doğrulama:** her parçada alınan sayı beklenenle karşılaştırılır. Farklıysa o parça yeniden sayılır:
  - yeniden sayım alınanla tutarsa durum `drift` olur (katalog indirme sırasında değişti, kabul edildi);
  - tutmazsa parça en çok 2 kez yeniden denenir, sonra `failed` olur.
  - 20.000'e ulaşan parça yeniden bölünür (`resplit`).
- **Birleştirme:** EventID ile tekilleştirme. Ek denetimler: her olay kendi parçasının aralığında mı (`outOfRange`), parçalar boşluksuz ve örtüşmesiz mi (`gaps`, `overlaps`). İndirme sonunda toplam yeniden sayılır.
- **Bütünlük:** `complete` ancak başarısız parça yoksa ve bütün denetimler 0 ise doğrudur. Eksikse olay listesi **boş** döner; hiçbir istatistik, GK74 ya da Reasenberg çalışmaz. Kırmızı durum satırında "Yeniden dene" çıkar ve yeniden denemede başarılı parçalar oturum önbelleğinden gelir.
- **Bilimsel bütünlük:** modül yalnızca ham EMSC kataloğunu üretir. Poligon/daire süzgeci, GK74 ve Reasenberg bundan sonra uygulanır. USGS akışına dokunulmadı.
- **Kod yerleşimi:** mantık `lab/emsc-parcali/emsc_chunk.js` dosyasında (saf; Node'da test edilebilir). `index.html` yalnızca ağ bağlantısını ve arayüzü içeriyor. Seçenek, "20.000 sınırını aş (USGS/EMSC)" kutusu açıkken çalışır.

## 4. Testler

### 4a. Birim testleri (`scripts/emsc_tests/emsc_chunk.test.mjs`, Node 22; CI: `emsc-parcali.yml`) — 8/8

Sahte sunucu, ölçülen EMSC davranışını taklit eder: [start, end), sessiz 20.000 kesmesi, XML sayım.

1. 20.000 altı → tek parça, tek sorgu, katalog tam.
2. 94.644 olay → en az 6 parça, her olay bir kez, boşluk ve örtüşme yok.
3. Bölme anında 7 aynı damgalı olay → 7'si de var. Karşı örnek: USGS düzeni bu 7 olayı kaybeder.
4. İndirme sırasında zamanı değişen olay iki parçaya düşer → tekrar 1, tekilleştirildi, `drift` kaydı.
5. Plan sonrası eklenen 2 olay → yeniden sayım, `drift`, katalog tam.
6. Kalıcı 503 → `failed` (3 deneme) ve katalog EKSİK. Düzeltildikten sonra yalnızca başarısız parçalar yeniden indirildi.
7. Sessiz 20.000 kesmesi → `resplit`, olay kaybı yok.
8. Sayım XML ayrıştırma ve [start, end) parametreleri (ms hassasiyetli).

### 4b. Uçtan uca tarayıcı testi — sabit katalog

Headless Chrome; EMSC yanıtları sahte sunucudan geliyor. Service worker kapalı.

| Senaryo | Sonuç |
|---|---|
| A. 12.000 olay, parçalı **kapalı** — `main` ile karşılaştırma | N = 12.000, Mc = 1,8, b = 0,99 [0,97–1,02], N(≥Mc) = 6.738 — **`main` ile aynı**. Tek fark: olaylarda `eid` alanı var |
| B. 45.009 olay (bölme anında 9 aynı damgalı olay), parçalı **açık** | 4 parça, 4 sorgu, 8 sayım; 45.009 benzersiz; 9 sınır olayının 9'u da var; denetimlerin hepsi 0; `complete`; istatistik çalıştı |
| B'. Aynı katalog, parçalı **kapalı** | Eski davranış: 20.000 olay, `regionCapped` açık |
| C. Bir parça kalıcı 503 | Katalog EKSİK: 0 olay, istatistik yok, "Yeniden dene" görünür. Düzeltilip yeniden denenince yalnızca 1 sorgu gitti (3 parça önbellekten), 45.009 olay, `complete` |

### 4c. Canlı EMSC testi (kullanıcının Chrome'u, 2026-11-28 ~23:40 TSİ)

Modül, canlı sitedeki sekmeye geçici olarak yüklendi; kod henüz yayında değil. Dikdörtgen 37,5–41,3 K, 21,5–29,5 D; dönem 2013-01-01 → 2026-11-29.

- Toplam sayım **94.644**. Parça sayımlarının toplamı 94.644 (sayım yarı açık aralıklarda toplanabilir).
- 8 parça (15.152 / 13.817 / 11.007 / 11.619 / 5.218 / 14.258 / 10.779 / 12.794); hepsi `ok`, beklenen = alınan.
- Birleştirilmiş 94.644 satır = 94.644 benzersiz EventID. Tekrar 0, boşluk 0, örtüşme 0, aralık dışı 0.
- İndirme sonundaki yeniden sayım 94.644 (indirme sırasında değişim yok). Süre 18 s, 15 plan sayımı.
- Katalog içinde aynı damgalı 32 olay grubu var; hepsi korundu.
- Bölme anlarının ±2 s çevresi doğrudan sorgulandı: o pencerelerde olay yoktu, dolayısıyla eksik de 0. Sınırda aynı damgalı olay durumu canlıda doğal olarak oluşmadı; bu durum 4a-3, 4b-B ve §2'deki canlı sınır ölçümüyle doğrulandı.
- **Canlıda sınanmayanlar:** sitenin tam arayüz akışı (kod yayında olmadığı için yalnızca modül sınandı), indirme sırasında katalog değişimi (`drift`) ve parça hatası.
