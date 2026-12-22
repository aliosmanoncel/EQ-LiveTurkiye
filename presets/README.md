# Preset bağlantıları (`?preset=<ad>`)

Makale ve posterler için kısa, kayıpsız bağlantı: `https://aliosmanoncel.github.io/EQ-LiveTurkiye/?preset=<ad>` → `presets/<ad>.json`

## Yeni poster için preset ekleme

1. Uygulamada analizi kurun. Bölgenin **başlangıç ve bitiş tarihini** girin; bitiş geçmiş bir tarih olsun (yoksa katalog büyüdükçe sonuç değişir).
2. Zaman–Büyüklük paneli → 🎓 Akademik poster → **🔗 Kısa Link / Preset** → kısa ad yazın → **💾 Preset JSON İndir**.
3. İnen dosyayı bu klasöre ekleyin (GitHub: *Add file → Upload files → Commit*). Yayına çıkması birkaç dakika sürebilir.
4. `…/?preset=<ad>` adresini açın; yüklenen olay sayısını dosyadaki `_olay_sayisi` ile karşılaştırın.
5. Posteri **bu adresten açılmış sayfada** dışa aktarın: posterdeki QR kendiliğinden preset adresini taşır. Ayrı QR için **▦ SVG QR İndir**.

## Kurallar

- Ad: yalnız `a–z A–Z 0–9 - _`. Büyük/küçük harf ayrımı vardır. `_` ile başlatmayın (GitHub Pages böyle dosyaları yayımlamayabilir).
- Yayımlanmış bir preseti **değiştirmeyin**; yeni ad kullanın (ör. `kuril-2026-v2`). Basılı QR'lar eski dosyayı okur.
- Adresteki ek parametre preset'in üzerine yazar: `?preset=caldiran-1976&zoom=7`. Adreste `rpoly` ya da `rcirc` varsa preset'in bölge biçiminin yerini alır.
- `_` ile başlayan alanlar açıklamadır, uygulanmaz.
- Preset, adres çubuğuna yazılan ayarları taşır. Büyüklük dönüşümü, elle seçilen Mc ve poster metinleri dahil değildir; yöntem bölümünde belirtin.
- Preset katalogu değil sorguyu saklar: veri sağlayıcı geçmiş olayları sonradan düzeltirse sonuç değişebilir.

`yonlendirme-sablonu.html`: `…/caldiran.html` gibi tek dosyalık kısa adres isterseniz depo köküne kopyalanacak şablon.
