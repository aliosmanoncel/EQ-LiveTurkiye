# PR #53 (dinamik poster başlığı) — canlı doğrulama

Tarih: 2026-11-29.

**Durum:**
- #53, kullanıcı tarafından birleştirildi (`70ddcf5`, 20:18).
- Main CI başarılı; derleme ve yayın tamamlandı.
- Canlı sitenin `index.html` dosyası main ile aynı (SHA-256 `eee6e76b6a25e118…`).

**Yöntem:**
- Ortam: kullanıcının Chrome'u (Europe/Istanbul), canlı site.
- Sorgu: canlı EMSC, 2000-01-01 – 2026-11-28, M ≥ 2,5, parçalı sorgu.
- "Bölge adı" ve "Olay" alanları boş bırakıldı. Bu durumda başlık otomatik üretilir.
- `posterDinamikBaslik` posterin kullandığı argümanlarla (`regionEvents`, `applyGk74Filter(regionEvents)`) doğrudan çağrıldı.
- Poster PNG'si indirilmedi (indirme onaya tabidir).

## Sonuçlar

| Bölge | N | Otomatik ad (kaynak) | Alt satır (TR) |
|---|---|---|---|
| Adıyaman | 12 654 | Doğu Türkiye (Flinn–Engdahl "EASTERN TURKEY", %64) | Aletsel dönem kataloğu (2000–2026) · EMSC, N = 12.654 · Mmaks 7,8 (2023) · Mc = 3,0 · b = 1,03 (%95 GA 1,01–1,07) |
| İzmit Doğusu | 7 160 | Batı Türkiye ("WESTERN TURKEY", %99) | Aletsel dönem kataloğu (2000–2026) · EMSC, N = 7.160 · Mmaks 6,1 (2022) · Mc = 2,9 · b = 1,79 (%95 GA 1,75–1,89) |
| Marmara | 14 544 | Batı Türkiye ("WESTERN TURKEY", %91) | Aletsel dönem kataloğu (2000–2026) · EMSC, N = 14.544 · Mmaks 6,2 (2025) · Mc = 2,9 · b = 1,51 (%95 GA 1,48–1,57) |

- **Alt satır doğruluğu:** Üç bölgede N, Mc ve b sitenin kendi değerleriyle (`lastGrSimple`) aynı (12/12 kontrol). Alt satır genişliği 1 106–1 118 px, 1 500 px sınırının altında; kısaltma yapılmadı.
- **İngilizce başlık:** "Eastern Turkey" ve "Western Turkey"; alt satır "Instrumental-period catalogue (2000–2026) …".
- **Dönem 2000'de başlıyor:** Bu, #49 UTC düzeltmesinin sonucu. İzmit Doğusu (7 161 → 7 160) ve Marmara (14 545 → 14 544) sayılarındaki fark da buradan geliyor.
- **Hesaplar:** Adıyaman b(t) (`cfcbdb90:49213`), istatistik metni (`a7c528f:49`), G-R (Mc 3,0; b 1,0345; GA 1,0107–1,0686; N 4 980) ve Benioff toplamı (3 103 922 081 800,68) #53 öncesiyle birebir aynı.

## Not

- **Adıyaman'ın adı:** Otomatik ad "Doğu Türkiye" çıkıyor; kurala uygun, çünkü ad uydurulmaz ve kaynağı poster notunda yazılır. "Adıyaman" isteniyorsa "Bölge adı" alanına yazılmalıdır.
