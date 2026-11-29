# Haritadaki 3000 olaylık görsel örnekleme — inceleme ve düzeltme

Tarih: 2026-11-29. Taban: origin/main `70ddcf5`.

## Mevcut davranış

`timeBalancedSample(evs, 3000)` harita katmanlarında sekiz yerde kullanılıyor:
- ana harita (`renderHeat`);
- bölge kaynakları: Tarihsel, HK Yerel, HK Tarihsel, SCEDC, canlı EMSC/USGS, AFAD;
- `redrawRegionMarkers`.

Bölgede 3 000'den fazla olay olduğunda yalnızca zamana dengeli 3 000 olay çiziliyor; büyük depremler örneklem dışında kalabiliyor. Hesaplar bundan etkilenmiyor; yalnızca çizim etkileniyor.

## Düzeltme

`gorselOrneklem(evs)` adında tek bir yardımcı fonksiyon eklendi. #50'de M–t için kullanılan ilkeyi uygular:
- zaman dengeli örneklem korunur ve buna **M ≥ 5 olayların tümü** eklenir;
- aynı olay iki kez çizilmez (`Set`);
- büyük olaylar en üstte kalsın diye artan büyüklükle sona eklenir.

Sekiz harita çağrısı bu fonksiyona yönlendirildi. M–t koduna (#50) dokunulmadı.

Durum satırlarındaki "görsel: 3000 örnekleniyor" notları "… + M ≥ 5 olayların tümü" olarak düzeltildi (6 yer, M–t notu dahil).

## Regresyon (`scripts/tarayici/harita_orneklem_regresyon.js`; masaüstü ve mobil)

| Yol × fikstür | Orijinal: haritada olmayan M ≥ 5 | Yamalı: işaretçi / beklenen | Yamalı: olmayan M ≥ 5 | Hesaplar ve M–t |
|---|---|---|---|---|
| Tarihsel + redraw, Marmara (25 206) | **25 / 30** | 3 028 / 3 028 | 0 / 30 | aynı |
| Tarihsel + redraw, Adıyaman (4 231) | **21 / 83** | 3 022 / 3 022 | 0 / 83 | aynı |
| Tarihsel + redraw, İzmit-doğu (2 267 < 3000) | 0 / 52 | 2 267 / 2 267 | 0 / 52 | aynı; işaretçi koordinatları da birebir aynı |
| Canlı EMSC, normal ve parçalı, Adıyaman (4 129) | **17 / 68** | 3 021 / 3 021 | 0 / 68 | aynı |

- **Çift çizim yok:** İşaretçi sayısı, sayfada bağımsız hesaplanan beklenen değere (örneklem + örneklem dışı M ≥ 5) her durumda eşit.
- **M ≥ 5 eşleştirmesi:** Koordinat anahtarı (4 ondalık) üzerinden çoklu küme olarak yapıldı.
- **Hesaplar değişmedi:** b(t), istatistik, G-R, Benioff, olay sayısı ve M–t SVG her durumda orijinalle birebir aynı.
- **Sayfa hatası:** 0.

## Sınırlılık

Bölge katmanı bütün olayları aynı boyutta (yarıçap 3,5) ve aynı renkte çiziyor. Bu yüzden eklenen 21–28 büyük olay 3 000 nokta arasında gözle ayırt edilmiyor (`goruntu/`).

Kazanç şu: büyük olaylar artık haritada var, tıklanabilir ve açılır pencereleri açılıyor. Görsel olarak öne çıkmaları için işaretçinin büyüklüğe göre ölçeklenmesi ayrı bir tasarım kararıdır; bu PR'ın kapsamında değil.

AFAD, HK ve SCEDC yolları aynı tek satırlık değişikliği alıyor ama ayrıca test edilmedi. Bu kaynaklardaki örnek veriler 3 000 olayın altında; o durumda çıktı orijinalle aynı kalıyor.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `eee6e76b6a25e118e9423afe2a334946ab139e0cab82bd60d2f04c631e72b0e2` |
| `index.html` (sonra) | `13e235b120412ed75c80c00629662ebcc29abd7a8f4789fc36180f2e16978fcf` |
| `scripts/tarayici/harita_orneklem_regresyon.js` | `dd7b3d98457b8a0cb34a142c95971dcaa4c16c8d0862a40f4b3f32e45ae9003f` |
| `harita_orneklem_rapor.json` | `2f5329f40d9e0bb3de76b44a77aa14ef5f00cf6742f22e568936971eab1f0986` |
