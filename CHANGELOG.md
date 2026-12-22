# Sürüm notları

## Yayımlanmamış (v1.1.0 sonrası)

- **2026-12-23 — İngilizce arayüz, 4. dilim:** Vaka kutusu, harita işaretleri ve Vaka Kütüphanesi İngilizce kipte çevrilir; metinler `presets/` dosyalarındaki isteğe bağlı `_en` alanlarından okunur. Analiz parametreleri değişmez.
- **2026-12-23 — Saatlik veri güncellemesi:** EMSC ve USGS sorgularında geçici hatalar en çok 3 kez yeniden denenir (10, 30, 60 sn); zamanlama saat başından 17. dakikaya alındı.
- **2026-12-23 — Ana haritada AFAD ve USGS saatleri:** Depodaki AFAD ve USGS dosyalarının zamanları UTC okunur; önceden yerel saat sayıldığı için Türkiye'de olaylar 3 saat erken görünüyor, pencerenin en eski 3 saati düşüyor ve "1 saat" penceresi boş kalıyordu. AFAD dosyası seçili pencereden eskiyse bu artık açıkça yazılır.
- **2026-12-23 — Bölge Analizi saatleri UTC:** Sonuç kutusu ve bölge olaylarının açılır pencereleri UTC gösterir ve bunu yazar. Tarih elle seçildiğinde "2160 sa" yerine "seçilen tarihler" yazılır. AFAD bölge sorgusunun ve tarihsel katalogdaki ISC kayıtlarının (1900–1997) saatleri yerel saat sayıldığı için Türkiye'de 2–4 saat erken okunuyordu; düzeltildi (pencere olay sayıları değişmez).
- **2026-12-23 — İngilizce arayüz, 3. dilim:** Bölge Analizi sonuç kutusu İngilizce kipte çevrilir; hesaplar, poster ve CSV metinleri değişmez.
- **2026-12-22 — Paylaşılan görsellerde uyarılar:** Etkin uyarıların kısa adları (karışık büyüklük ölçeği, katalog tamlığı, büyüklük türü geçişi) Özet 16:9 görselinde başlığın altında, akademik posterde Sonuçlar kutusunun başında gösterilir; hiçbir hesap değişmez.
- **2026-12-22 — İngilizce arayüz, 2. dilim:** Alt durum satırı, "Haritada: N" başlığı ve son M4.5+ sayacı İngilizce kipte çevrilir; Türkçe kipte metinler değişmez.
- **2026-12-22 — İngilizce arayüz, 1. dilim:** Üst çubuğa EN düğmesi ve `?lang=en` desteği eklendi; sabit arayüz metinleri ve canlı izleme kartı İngilizce gösterilebilir. Varsayılan dil Türkçedir. İpuçları, kodun ürettiği metinler, grafikler ve poster çıktıları şimdilik Türkçe kalır.
- **2026-12-22 — Karışık büyüklük ölçeği uyarısı ([#197](https://github.com/aliosmanoncel/EQ-LiveTurkiye/issues/197)):** Time-Mag panelinde büyüklük dönüşümü seçiliyken Mc çevresindeki olaylarda ikinci bağıntının payı %10 ve üzerindeyse uyarı gösterilir; hiçbir hesap değişmez.
- **2026-12-22 — Mc eşitlik kuralı ([#195](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/195)):** Maksimum eğrilikte en dolu kutu birden fazlaysa artık en düşük büyüklük seçilir ve sonuç olay sırasına bağlı değildir; EMSC kataloğuyla sınanan 2251 hücrenin eşitlik görülen 347'sinden 190'ında Mc düştü (eşitliksiz 1904 hücrede değişiklik yok), bu nedenle az olaylı bölgelerde önceki Mc, b ve N çıktılarıyla fark görülebilir.
