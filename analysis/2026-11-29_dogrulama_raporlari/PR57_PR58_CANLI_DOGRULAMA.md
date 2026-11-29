# PR #57 ve #58: birleştirme ve canlı doğrulama

Tarih: 2026-11-29 (İstanbul ~21:40–21:50). Kullanıcı onayı: "ekle o zaman" (21:39).

## Birleştirme sırası

| Adım | Sonuç |
|---|---|
| #57 (derinlik–zaman paneli) CI | 8/8 başarılı → birleştirildi (`94a500d`) |
| #58 dalı güncel main ile birleştirildi | çakışma yok (`86a7b92`) |
| Birleşik kodda poster regresyonu (6 senaryo) | ad sonuçları beklendiği gibi; hesaplar main ile aynı; sayfa hatası 0 |
| Birleşik kodda derinlik paneli regresyonu (5 senaryo × masaüstü/mobil) | 10/10; hesaplar #57 öncesi main ile aynı; hiza farkı 0 px; hata 0 |
| #58 CI | 8/8 başarılı → birleştirildi (`69b228a`) |
| GitHub Pages yayını | başarılı |

## Canlı doğrulama (https://aliosmanoncel.github.io/EQ-LiveTurkiye/, salt okuma)

- **Yüklü kod:** `renderDepthTime`, `#dtOn`, `pbFeYukle`, `pbFeNo` var; `lab/flinn-engdahl/fe1995.json` HTTP 200.
- **Gerçek USGS verisi** (33,61–34,04° K, 118,72–118,00° B; 1990–2026; M ≥ 1,5; N = 3 209):
  - Başlık TR/EN "Southern California".
  - Yöntem: coğrafi FE; dış merkez payı %100.
  - Önceki canlı davranış koordinattı.
- **Gerçek EMSC verisi** (Adıyaman–Malatya, 2023-02-06 – 2023-12-31; M ≥ 3; N = 1 092):
  - Başlık "Doğu Türkiye" / "Eastern Turkey".
  - Yöntem: katalog FE adı (değişmedi).
- **FE noktasal kontrol:** Los Angeles → 43 (Southern California), Ankara → 366 (Turkey).
- **Derinlik–zaman paneli** (aynı EMSC verisi, panel açık):
  - Katalog N = 1 092, çizilen N = 1 092.
  - Mc = 3,2, b = 0,832.
  - Renk ölçeği 3,0–6,0; derinlik ekseni 0–40 km (%99,5).
  - 2 olay daha derin, 0 olay derinliği bilinmeyen.
  - Görüntü: `goruntu/pr57_58_canli_derinlik_zaman.jpg`.

**Sonuç:** Doğrulama başarısızlığı yok.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (main `69b228a`) | `cab1c12e5eebf0aff975493e2d1495a422763aaa3539ed47ba2329c8e1b54827` |
| `goruntu/pr57_58_canli_derinlik_zaman.jpg` | `9b791c30f4271968c988e0387076fb20f57f6eab0bf6c2b8ee1bd55b7adc0ba2` |
| `pr58_birlesik_regresyon.json` | `920b7c2fa53265a7a9825fe63ca0763c8aa0cde39d4f02ac42d55516a85b2d30` |
| `pr57_birlesik_regresyon.json` | `29f39c414fe6443b5cc5ff31f8e3c5b77b3928c0fc837d55a25aeaa99f464249` |
