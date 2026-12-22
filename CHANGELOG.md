# Sürüm notları

## Yayımlanmamış (v1.1.0 sonrası)

- **2026-12-23 — Dönem içi katalog kesmesi uyarısı ([#171](https://github.com/aliosmanoncel/EQ-LiveTurkiye/issues/171)):** EMSC/USGS canlı sorgusunda katalog yalnız bazı yıllarda kesikse (art arda en az 2 yıl, yılda en az 50 olay) yıllar ve kesme değeri belirtilir ve uyarı bütün çıktılara taşınır; Mc, b ve diğer hesaplar değişmez.
- **2026-12-23 — Bölge Analizi saatleri UTC:** Sonuç kutusu ve bölge olaylarının açılır pencereleri UTC gösterir ve bunu yazar. Tarih elle seçildiğinde "2160 sa" yerine "seçilen tarihler" yazılır. AFAD bölge sorgusunun ve tarihsel katalogdaki ISC kayıtlarının (1900–1997) saatleri yerel saat sayıldığı için Türkiye'de 2–4 saat erken okunuyordu; düzeltildi (pencere olay sayıları değişmez).
- **2026-12-23 — İngilizce arayüz, 3. dilim:** Bölge Analizi sonuç kutusu İngilizce kipte çevrilir; hesaplar, poster ve CSV metinleri değişmez.
- **2026-12-22 — Paylaşılan görsellerde uyarılar:** Etkin uyarıların kısa adları (karışık büyüklük ölçeği, katalog tamlığı, büyüklük türü geçişi) Özet 16:9 görselinde başlığın altında, akademik posterde Sonuçlar kutusunun başında gösterilir; hiçbir hesap değişmez.
- **2026-12-22 — İngilizce arayüz, 2. dilim:** Alt durum satırı, "Haritada: N" başlığı ve son M4.5+ sayacı İngilizce kipte çevrilir; Türkçe kipte metinler değişmez.
- **2026-12-22 — İngilizce arayüz, 1. dilim:** Üst çubuğa EN düğmesi ve `?lang=en` desteği eklendi; sabit arayüz metinleri ve canlı izleme kartı İngilizce gösterilebilir. Varsayılan dil Türkçedir. İpuçları, kodun ürettiği metinler, grafikler ve poster çıktıları şimdilik Türkçe kalır.
- **2026-12-22 — Karışık büyüklük ölçeği uyarısı ([#197](https://github.com/aliosmanoncel/EQ-LiveTurkiye/issues/197)):** Time-Mag panelinde büyüklük dönüşümü seçiliyken Mc çevresindeki olaylarda ikinci bağıntının payı %10 ve üzerindeyse uyarı gösterilir; hiçbir hesap değişmez.
- **2026-12-22 — Mc eşitlik kuralı ([#195](https://github.com/aliosmanoncel/EQ-LiveTurkiye/pull/195)):** Maksimum eğrilikte en dolu kutu birden fazlaysa artık en düşük büyüklük seçilir ve sonuç olay sırasına bağlı değildir; EMSC kataloğuyla sınanan 2251 hücrenin eşitlik görülen 347'sinden 190'ında Mc düştü (eşitliksiz 1904 hücrede değişiklik yok), bu nedenle az olaylı bölgelerde önceki Mc, b ve N çıktılarıyla fark görülebilir.
