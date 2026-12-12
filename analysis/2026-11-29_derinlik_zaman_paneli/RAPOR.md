# Derinlik–zaman paneli (Konstantinou 2022, Şekil 2 tarzı)

Tarih: 2026-11-29. Taban: origin/main `0d2f01c`.

Kaynak: Konstantinou, K.I. (2022). Multiyear temporal variation of b-values at Alaskan volcanoes: The synergetic influence of stress and material heterogeneity. *J. Volcanol. Geotherm. Res.* 427, 107572. Şekil 2: hiposantr derinliği–zaman, renk = büyüklük.

## Tasarım (kullanıcı kararları)

- **Yeri:** Time–Mag panelinde, M–t'nin altında. Onay kutusu "🕳️ Derinlik–zaman", **varsayılan kapalı**; birleştirildiğinde mevcut görünüm değişmez.
- **Ortak zaman ekseni:** `tmSharedAxis`, aynı 660 px genişlik ve aynı kenar boşlukları (`PAD_L = 40`, `PAD_R = 14`). Zaman etiketleri M–t ile aynı fonksiyondan (`timeAxisTicks`) üretilir; dikey ızgara ve yıllar M–t ile birebir aynı x'tedir.
- **Derinlik ekseni:** Aşağı doğru artar. Üst sınır tam listenin %99,5 yüzdeliği; daha derin olaylar alt kenarda ▼ ile çizilir ve sayısı yazılır. Negatif derinlik (deniz seviyesi üstü) varsa eksen 0'ın üstüne uzar.
- **Renk:** Büyüklük, **sürekli ölçek** (kullanıcı kararı); makaledeki gibi. Ölçek viridis (algısal olarak düzgün, renk körlüğüne uygun); aralık listedeki en küçük–en büyük büyüklük. Renk çubuğu üstte, böylece çizim genişliği M–t ile aynı kalır.
- **Derinlik kalitesi (2.0.0-aday, #52):** İşaretçi biçimiyle gösterilir: ● ölçüm · ○ olası sabit · □ belirlenemez · ◇ 0 km (belirsiz) · soluk ● düşük kaliteli çözüm. Sitenin `lastDerinlikSinif` sınıflandırması kullanılır (`regionEvents` üzerinden); açılır pencere, olay listesi ve CSV ile **aynı sınıflardır**. Sınıflar yalnız Tarihsel Katalog bölge analizinde hesaplanır (#52 kapsamı); canlı modda bütün noktalar ● ile çizilir ve bu durum notta yazılır.
- **Eksik derinlik:** Alt şeritte kısa çizgi olarak gösterilir; **asla 0 km'de çizilmez**. Sayısı notta yazılır.
- **Çizim örneklemi:** `gorselOrneklem` (#56): zaman dengeli 3 000 olay + M ≥ 5 olayların tümü.
- **Etkileşim:** Her nokta tıklanabilir; M–t'deki gibi `tmSelectPoint` ile seçili olayı gösterir. Üzerine gelince zaman, büyüklük, derinlik ve kalite sınıfı görünür.
- **Yalnız görsel:** Hiçbir hesap bu paneli kullanmaz.

## Regresyon (`scripts/tarayici/derinlik_zaman_regresyon.js`; orijinal main ile bu dal; masaüstü ve mobil)

| Senaryo | Panel kapalı: orijinalle aynı | Panel açık: hesaplar aynı | Nokta = örneklemde derinliği bilinen | Şerit / bilinmeyen | □ belirlenemez (beklenen) | Hiza farkı | Çakışma / taşma |
|---|---|---|---|---|---|---|---|
| Marmara (25 206) | ✓ | ✓ | 3 028 = 3 028 | 0 / 0 | 0 (0) | 0 px (6 etiket) | 0 / 0 |
| Adıyaman (4 231) | ✓ | ✓ | 3 010 = 3 010 | 0 / 0 | 21 (21) | 0 px (7 etiket) | 0 / 0 |
| İzmit-doğu (2 267) | ✓ | ✓ | 2 267 = 2 267 | 0 / 0 | 9 (9) | 0 px | 0 / 0 |
| Adıyaman, 29 olay derinliksiz (test kopyası) | ✓ | ✓ | 2 989 = 2 989 | 21 / 29 | 21 (21) | 0 px | 0 / 0 |
| Canlı EMSC, sahte yanıt (kalite sınıfı yok) | ✓ | ✓ | 3 021 = 3 021 | 0 / 0 | — | 0 px | 0 / 0 |

**Panel kapalıyken:** b(t), istatistik, G-R, Benioff, olay sayısı, M–t SVG ve harita işaretçi sayısı orijinalle birebir aynı. Panel gizli ve boş.

**Panel açıkken:**
- Hesaplar ve M–t yine orijinalle aynı.
- Örneklemdeki her M ≥ 5 olay panelde; olay zamanıyla eşleştirildi.
- Renk uçları doğru: en küçük büyüklük `#440154`, en büyük `#fde725`.
- ○, □ ve ◇ sayıları sitenin sınıflandırmasından bağımsız olarak sayılan değerlerle eşit.
- Bilinmeyen derinlik sayısı listedeki bağımsız sayımla eşit (29 = 29). Şerit 21 çizgi; örneklemde 21 derinliksiz olay var.
- Sayfa hatası: 0.

**Test sürecinde düzeltilenler:**
- **Yıl ızgarası:** İlk sürüm yıl etiketlerini yuvarlak yıllarla üretiyordu. Eksen dönüşümü aynıydı (1 yıl ≈ 5 px fark), ama ızgara M–t ile çakışmıyordu. `timeAxisTicks` kullanılacak biçimde düzeltildi.
- **Mobilde 2 metin çakışması:** "40"–"yok" ve "M"–"3.0". Yerleşim düzeltildi.
- **Test hatası:** 1970 öncesi negatif zaman damgaları test ifadesinde yakalanmıyordu; düzeltildi.


## Canlı EMSC doğrulaması (birleştirmeden; canlı sayfaya salt okunur ek)

Ortam: kullanıcının Chrome'u. Site main \`0d2f01c\` (dosya değişmedi). Panel kodu PR'daki kodla birebir aynı ve yalnız o sekmeye eklendi.

Sorgu: Adıyaman, EMSC, 2000-01-01 – 2026-11-28, M ≥ 2,5, parçalı sorgu → 12 654 olay.

- **Hesaplar:** Panel açıldıktan sonra b(t) \`cfcbdb90:49213\`, istatistik \`a7c528f:49\`, G-R (Mc 3,0; b 1,0345; N 4 980), Benioff, M–t SVG ve harita işaretçisi (3 036) önceki değerlerle **birebir aynı**.
- **Panel:**
  - 3 036 nokta: 3 000 örneklem + M ≥ 5 olayların tümü; M ≥ 5 eksik 0.
  - Derinlik ekseni 0–40 km; ▼ 6 olay.
  - Derinliği bilinmeyen 0.
  - Renk 2,5–7,8; yıl hizası 0 px (6 ortak etiket).
- **Kalite sınıfları:** Canlı modda hesaplanmaz (#52 kapsamı); notta yazılı.
- **Görüntü:** \`goruntu/canli_emsc_adiyaman.png\`. EMSC'nin tamsayı raporlama döneminde 5 ve 10 km yığılmaları görünür. Bu bir katalog özelliğidir; fiziksel yorum yapılmaz.

## Değerlendirme notlarına göre düzenleme (2026-11-29 21:10)

| Öneri | Karar |
|---|---|
| Daha küçük, yarı saydam noktalar (alpha 0,55–0,70) | **Uygulandı.** Ölçüm noktası r 2,2 → 1,8, opaklık 0,85 → 0,65; düşük kalite 0,25; ○ çizgi opaklığı 0,85. |
| Katalog N ile çizilen N ayrı yazılsın; örneklemin gerçek yoğunluğu temsil etmediği belirtilsin | **Uygulandı.** Not: "Katalog N = … · çizilen N = … (3000 örneklem + M ≥ 5 tümü; nokta yoğunluğu gerçek olay yoğunluğunu doğrudan temsil etmez)". |
| Renk ölçeği sınırları ve ölçek dışı olaylar açıkça yazılsın | **Uygulandı.** "Listedeki en küçük–en büyük büyüklük (ölçek dışı olay yok)". |
| Derinliği bilinmeyen olaylar saçılım grafiğinden ayrı | **Zaten böyleydi.** Alt şerit ve sayı; not metni netleştirildi ("saçılım grafiğine girmez, 0 km çizilmez"). |
| Viridis / cividis | **Viridis korunuyor** (kullanıcı kararı; öneriyle uyumlu). |
| İki panelde ortak renk ölçeği | **Uygulanmadı.** Canlıdaki M–t grafiğinin (dört sınıflı renk) değiştirilmesini gerektirir; "mevcut sistemi değiştirme" kuralı gereği ayrı bir karar konusudur. |
| "Sarı küçük depremler kalabalık" gözlemi | **Bu panel için geçerli değil.** Panelde küçük olaylar mor, büyükler sarı. Gözlem M–t grafiğine ait. |
| "Derinlik dağılımının zamansal evrimi" paneli (kayan medyan, dilim histogramları) | **Sonraya bırakıldı** (ayrı geliştirme). Uyarı: 5 ve 10 km bantları EMSC'nin tamsayı raporlama dönemine ait katalog özellikleridir (#48 analizi). Kayan medyan yalnız "ölçüm" sınıfıyla hesaplanmazsa bu yığılmalar fiziksel kümelenme gibi okunabilir. |

Regresyon düzenleme sonrası yeniden çalıştırıldı: **10/10**. Hesaplar ve sayımlar değişmedi.

## İkinci değerlendirme notları (2026-11-29 21:19)

| Öneri | Karar |
|---|---|
| Nokta boyutu %15–20 küçük | **Uygulandı.** r 1,8 → 1,5 (−%17). |
| Opaklık 0,55–0,60 | **Uygulandı.** 0,58. |
| M ≥ 5 için belirgin kenarlık veya sembol | **Uygulandı.** r 2,6, açık renk (#f8fafc) kenarlık, opaklık 0,9; kalite sınıfı biçimi korunur (□/○/◇ M ≥ 5'te kalın çizgi). Notta yazılı. |
| 2000 sonrası yakınlaştırma görünümü | **Uygulanmadı.** Yalnız bu paneli yakınlaştırmak M–t ile ortak zaman eksenini bozar. İki paneli birlikte yakınlaştıran ayrı bir özellik olarak yapılabilir; notun sonucu da "yeni hesaplama veya süzgeç eklenmesin" diyor. |
| 5 ve 10 km bantları fiziksel kümelenme olarak yorumlanmasın; kalite sınıfına dayalı yorum yapılmasın | **Zaten uygulanmıştı.** Notta "fiziksel yorum değildir" ve sürüm adı (derinlik-kalite/2.0.0-aday) var; sınıflar yalnız Tarihsel Katalog bölge analizinde hesaplanır. |

Regresyon yeniden: **10/10**. Hesaplar, sayımlar, renk uçları ve eksen hizası değişmedi.

## Sınırlılıklar ve notlar

- **Kontrast:** Viridis'in koyu mor alt ucu koyu arka planda düşük kontrastlı; küçük olaylar soluk görünür. Makale beyaz arka plan kullanır.
- **Kalite sınıfları canlı modda yok:** #52 kapsamı yalnız Tarihsel Katalog.
- **Poster entegrasyonu** bu PR'ın kapsamında değil.
- **Fiziksel yorum yapılmaz:** Derinlik kümeleri ve kalite sınıfları katalog özelliğidir.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main `0d2f01c`) | `13e235b120412ed75c80c00629662ebcc29abd7a8f4789fc36180f2e16978fcf` |
| `index.html` (sonra) | `873f6aed06a8a6e0bffb7cdb329bf271337c7a75fd71a9c1eb032c329697768b` |
| `scripts/tarayici/derinlik_zaman_regresyon.js` | `ff5a0d22bbe7c17319ff3f7786896b894c1b622cb05fdc360e2d95c629df1ffb` |
| `derinlik_zaman_rapor.json` | `29f39c414fe6443b5cc5ff31f8e3c5b77b3928c0fc837d55a25aeaa99f464249` |
