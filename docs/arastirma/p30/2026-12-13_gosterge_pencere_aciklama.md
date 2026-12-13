# Gösterge: pencere, 500 sınırı ve güven aralığı açıklaması (2026-12-13)

**Karar:** Kullanıcı onayı, 2026-12-13. Yalnız gösterim ve metin değişti. **Hesap motoru, sorgu, varsayılan pencere (90 Gün) ve P30 formülü değişmedi.**

## Değişiklikler (`index.html`)
1. **Kapsam satırı (`#lpKapsam`):** "Yakınımdaki Depremler" panelinde, harita ve sayacın kaynağı, zaman penceresi ve büyüklük eşiği ayrı bir satırda yazılıyor. Bir ek cümle, göstergenin bu pencereden bağımsız olduğunu belirtiyor: her zaman son 365 gün, M ≥ Mc.
2. **500 sınırı uyarısı:** Sorgu limit değerine ulaştığında (`regionCapped`) "⚠ 500 olay sınırına ulaşıldı" yazıyor, gerçekte kapsanan tarih aralığı gösteriliyor ve çözüm önerisi veriliyor. Parçalı sorgu için ayrı bir uyarı var.
3. **Gösterge açıklaması:** Metin algoritmaya uygun hale getirildi: son 365 gün, Mc, b = 1, M ≥ 7, sabit oranlı Poisson. %95 aralığın **yalnız sayım (Poisson) belirsizliği** olduğu; b, Mc ve büyüklük belirsizliğinin dahil olmadığı yazıyor. Ana satırdaki aralık etiketi: "%95 aralık, yalnız sayım belirsizliği". Temel ilke cümlesi korundu.

## Güncelleme (2026-12-13 10:08, kullanıcı açıklaması)
Canlı sorgu, günümüzden geriye **en yeni 500 olayla** sınırlıdır. Bölgedeki etkinliğe göre bu 500 olay 1 gün de kapsayabilir, 1 yıl da. Uyarı artık:
- kapsanan aralığı gün ya da saat olarak yazıyor;
- Bölge Analizi'ndeki b, Mc ve diğer dinamik hesapların bu 500 olayla yapıldığını açıkça söylüyor;
- limit artırma (en çok 20.000) ve parçalı sorgu yolunu gösteriyor.

Sınıra ulaşılmadığında "olayların tamamı alındı (N < 500)" yazıyor. Güncel Deprem Etkinliği Göstergesi bu sınırdan etkilenmez.

## Testler
- `scripts/tarayici/lp_kapsam_regresyon.js`: 16/16 geçti (ağsız; CI: `gosterge-metin.yml`).
- `scripts/p30/test_p30.py`: 17/17 geçti; hesap değişmediğinin kanıtı.
- **Tarayıcı duman testi** (Playwright, EMSC fikstürü, İstanbul 100 km):
  - 900 olaylı fikstür ile limit 500: uyarı çıktı. Kapsanan aralık 2026-04-06 → 2026-12-11 yazıldı.
  - 108 olaylı fikstür: uyarı yok.
  - Her iki durumda `hours = 2160` (90 Gün) ve P30 %3,8 [3,1–4,6] (N = 91) değişmedi.
  - Sayfa hatası 0.

## Bilinen sınırlar
- Kapsam satırı yalnız daire panelinde. Bölge Analizi'nin durum çubuğu limit uyarısını zaten gösteriyordu.
- #105 ile aynı P30 bloğuna dokunuyor, ama farklı satırlarda; birleştirme çakışması beklenmez.
