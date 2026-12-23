# Preset bağlantıları (`?preset=<ad>`)

Makale ve posterler için kısa, kayıpsız bağlantı: `https://aliosmanoncel.github.io/EQ-LiveTurkiye/?preset=<ad>` → `presets/<ad>.json`

## Yeni poster için preset ekleme

1. Uygulamada analizi kurun. Bölgenin **başlangıç ve bitiş tarihini** girin; bitiş geçmiş bir tarih olsun (yoksa katalog büyüdükçe sonuç değişir).
2. Zaman–Büyüklük paneli → 🎓 Akademik poster → **🔗 Kısa Link / Preset** → kısa ad yazın → **💾 Preset JSON İndir**.
3. İnen dosyayı bu klasöre ekleyin (GitHub: *Add file → Upload files → Commit*). Yayına çıkması birkaç dakika sürebilir.
4. `…/?preset=<ad>` adresini açın. Vaka bilgi kutusu yüklenen olay sayısını dosyadaki `_olay_sayisi` ile karşılaştırır: "Yüklenen: 16 olay (beklenen 16) ✓".
5. Posteri **bu adresten açılmış sayfada** dışa aktarın: posterdeki QR kendiliğinden preset adresini taşır. Ayrı QR için **▦ SVG QR İndir**.

## Bölge / Vaka Kütüphanesine ekleme

Sağ panel → **🧭 Vaka Kütüphanesi**. Liste `index.json`'dan, her vakanın bilgisi kendi dosyasındaki `_vaka` alanından okunur; kod değişikliği gerekmez.

1. `<ad>.json` içindeki `_vaka` alanını doldurun (*Preset JSON İndir* boş taslağı yazar).
2. Dosya adını (uzantısız) `index.json` → `vakalar` listesine ekleyin.
3. `node scripts/test_kisa_link.js` ile denetleyin.

```json
"_vaka": {
  "baslik": "Çaldıran 1976", "yil": 1976, "bilgi": "Ms 7.3 · Mw 7.0 — yüzey kırığı",
  "aciklama": "…", "kaynak": "…", "katmanlar": ["labels"],
  "isaretler": [{ "tur": "merkez", "lat": 39.0792, "lon": 43.9785, "yon": "bottom", "metin": "…", "ayrinti": "…", "kaynak": "ISC 706299" }]
}
```

- **İngilizce metin (isteğe bağlı):** `baslik`, `bilgi`, `aciklama`, `kaynak` ve işaretlerdeki `metin`, `ayrinti`, `kaynak` için aynı adın sonuna `_en` ekleyin (ör. `"baslik_en"`). İngilizce kipte (`?lang=en`) bu alan, yoksa Türkçesi gösterilir. Birini çevirdiyseniz hepsini çevirin; sayılar aynı kalmalı (`node scripts/test_dil.js` denetler).
- **Vaka türü:** `_vaka` içine `"tur": "izleme"` yazılırsa kayıt, tek bir depreme bağlı olmayan izleme bölgesidir: `yil` boş kalır, işaret zorunlu değildir; `kaynak`, `_koridor.fay_adlari`, sabit tarih aralığı ve `_olay_sayisi` zorunludur. `tur` yazılmazsa deprem vakasıdır: `yil` ve en az bir işaret zorunludur.
- İşarette `tur`: `merkez` (yıldız) ya da `etiket` (nokta). `yon`: etiketin yönü (`top`, `bottom`, `left`, `right`).
- `katmanlar`: `labels`, `topo`, `aerial`, `plates`, `gaf`, `stations`. MTA fay katmanı her zaman açıktır.
- ShakeMap için `_vaka` dışında `"shakemap": "<id>"` yazın.
- Büyüklük türünü belirtin (Ms, Mw, mb) ve kaynağını yazın.

## Kendi vakalarım (yalnız tarayıcıda)

Vaka Kütüphanesi → **Kendi vakalarım** → **＋ Seçili bölgeyi ekle**. Kayıtlar tarayıcıda (`localStorage` → `eqliveVakalar`) durur; tarayıcı verisi silinirse kaybolur, başka cihaza geçmez. Yedek için **⬇ Tümünü indir**, geri almak için **⬆ JSON yükle**.

- **⬇ JSON** ile inen dosya bu klasördeki biçimdedir. Yayımlamak için: dosyayı klasöre ekleyin, `_vaka` içindeki `yil`, `kaynak`, `isaretler` ve `_en` alanlarını tamamlayın, adını `index.json` listesine yazın.
- `?preset=_benim-…` adresi yalnız kaydedildiği tarayıcıda çalışır. Paylaşmak için **🔗 Bağlantıyı kopyala** kullanın: bütün ayarları taşıyan adresi verir (poligon 3 ondalık).
- Beklenen olay sayısı yalnız tarih aralığı sabit ve bitişi geçmişte ise saklanır.

## Kurallar

- Ad: yalnız `a–z A–Z 0–9 - _`. Büyük/küçük harf ayrımı vardır. `_` ile başlatmayın (GitHub Pages böyle dosyaları yayımlamayabilir).
- Yayımlanmış bir preseti **değiştirmeyin**; yeni ad kullanın (ör. `kuril-2026-v2`). Basılı QR'lar eski dosyayı okur. İstisna: `_vaka` metinleri (çeviri, yazım) analizi etkilemediği için düzeltilebilir.
- Adresteki ek parametre preset'in üzerine yazar: `?preset=caldiran-1976&zoom=7`. Adreste `rpoly` ya da `rcirc` varsa preset'in bölge biçiminin yerini alır.
- Birleşik katalog: `"rsources": "share-cet,isc-1900-1970,isc-1971-1997,emsc-1998"` (liste olarak `"sources": ["share-cet", …]` de yazılabilir). Öteki adlar: `epica`; `emsc-1998-present` (bugüne uzatır, sonuç zamanla değişir). ISC-GEM katmanı: `"rgem": 1`. `rsources` varsa `rsource` yok sayılır.
- `_` ile başlayan alanlar analiz parametresi değildir (`_vaka` yalnız kart ve işaretleri tanımlar).
- Preset, adres çubuğuna yazılan ayarları taşır. Büyüklük dönüşümü, elle seçilen Mc ve poster metinleri dahil değildir; yöntem bölümünde belirtin.
- Preset katalogu değil sorguyu saklar: veri sağlayıcı geçmiş olayları sonradan düzeltirse sonuç değişebilir.

`yonlendirme-sablonu.html`: `…/caldiran.html` gibi tek dosyalık kısa adres isterseniz depo köküne kopyalanacak şablon.
