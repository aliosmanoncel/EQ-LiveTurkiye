# Düzeltme: Türkçe FE adları aynı oturumdaki ikinci posterde kayboluyordu (#60 hatası)

Tarih: 2026-11-30. Taban: origin/main `9869da8` (site kodu `65ed391`).

## Bulgu

Poster baskı ölçüsü testinde fark edildi. Aynı sayfada art arda üretilen Türkçe posterlerde bölge adı İngilizceye dönüyordu: ilk poster "Güney Kaliforniya", sonrakiler "Southern California". Aynı durum "Her ikisi" (TR + EN) çıktısında da görülüyordu.

**Neden:** `pbFeYukle` ikinci çağrıda `T` olarak zaten açılmış tabloyu (`PB_FE_TR_TAM`) alıyor, ardından `T.tr` arıyordu. Bu alan bulunamayınca tablo `false` yapılıyordu.

**Testin bunu kaçırma nedeni:** #60'ın testi her sayfada yalnız bir başlık ölçüyordu.

**Etkisi:** Yalnız Türkçe poster başlığındaki bölge adı (`65ed391`'den beri canlıda). Hesaplar, İngilizce başlık ve "Doğu Türkiye" gibi el yapımı `PB_FE_TR` adları etkilenmedi.

## Düzeltme

Türkçe tablo yalnız ilk yüklemede JSON'un `.tr` alanından atanır; sonraki çağrılar tabloyu olduğu gibi bırakır.

## Test

`scripts/tarayici/fe_turkce_ad_regresyon.js`'e her senaryoda **aynı oturumdaki ikinci poster başlığı** ölçümü eklendi.

**Sonuç: 8/8.**
- **Hatanın main'de yeniden üretilmesi:** Main'de ikinci Türkçe başlık "Southern California" ve "Southern Greece" oluyor.
- **Bu dalda:** İlk başlıkla aynı ("Güney Kaliforniya", "Güney Yunanistan").
- **Diğer kontroller:** İngilizce başlıklar ve hesaplar main ile birebir aynı; sayfa hatası 0.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `39834bea46bdb1f831a8dce28a9a8cb5fcbc2e903f6e56ea446d987357632b80` |
| `index.html` (sonra) | `245acb83e932dc8ba6736d981657b5385885923ad2e459b0e579e02fb46591f5` |
| `scripts/tarayici/fe_turkce_ad_regresyon.js` | `2a7d5e0624798a5bb2e004775ad7ff03f5aecdece3dfb452b242685cc60768a3` |
| `fe_turkce_rapor.json` | `c82d7c3fbe6fc7a37bf9fc25c949290aa7ab4a45c4c73fb7a66db1f5f0edac88` |
