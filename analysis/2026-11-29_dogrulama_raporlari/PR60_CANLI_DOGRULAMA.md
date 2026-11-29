# PR #60 (FE bölge adlarının Türkçe karşılıkları): birleştirme ve canlı doğrulama

Tarih: 2026-11-29 (İstanbul ~22:00–22:05). Kullanıcı onayı: "Onaylıyorum. PR #60 birleştirilsin." (22:00).

## Birleştirme öncesi

- **CI:** 8/8 başarılı.
- **SHA-256:** 7/7 rapordaki kayıtlarla aynı.
- **Kapsam:**
  - `index.html`: +10/−4 satır; yalnız `pbFeYukle` ve `pbFeTr`; yalnız poster başlığı yolunda.
  - `data/` ve `fe1995.json` değişmedi.
- **Türkçe tablo:** Kaynak dosyadan bit düzeyinde yeniden üretilebilir.

## Birleştirme ve yayın

- **main:** `65ed391`.
- **GitHub Pages:** yayın başarılı.

## Canlı doğrulama (https://aliosmanoncel.github.io/EQ-LiveTurkiye/, salt okuma, gerçek veri)

- **Yüklü kod:** `pbFeTr` var; `lab/flinn-engdahl/fe1995_tr.json` HTTP 200, 757 ad.

| Veri | N | TR başlık | EN başlık | Yöntem |
|---|---|---|---|---|
| USGS Güney Kaliforniya (33,61–34,04° K, 118,72–118,00° B; 1990–2026; M ≥ 1,5) | 3 209 | **Güney Kaliforniya** | Southern California | coğrafi FE |
| EMSC Adıyaman–Malatya (2023-02-06 – 2023-12-31; M ≥ 3) | 1 092 | Doğu Türkiye (değişmedi) | Eastern Turkey | katalog FE |
| EMSC Güney Yunanistan (36,4–37,6° K, 21,4–23,0° D; 2018–2026; M ≥ 3) | 284 | **Güney Yunanistan** | Southern Greece | katalog FE |

**Hesaplar (EMSC Adıyaman):** N = 1 092, Mc = 3,2, b = 0,832. Bu değerler #57/#58 canlı doğrulamasıyla aynı. Derinlik paneli 1 092/1 092 olay çiziyor.

**Görüntü:** `goruntu/pr60_canli_turkce_adlar.jpg`. Doğrulama kutusu yalnız tarayıcı sekmesine eklendi; site değişmedi.

**Sonuç:** Doğrulama başarısızlığı yok.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (main `65ed391`) | `39834bea46bdb1f831a8dce28a9a8cb5fcbc2e903f6e56ea446d987357632b80` |
| `lab/flinn-engdahl/fe1995_tr.json` | `e4e7cb2b3dfef929e1256dfb2d14a8ed36614645cc20e4815a62e279b3c7e17e` |
| `goruntu/pr60_canli_turkce_adlar.jpg` | `fb38430ec602a5c4590ea33897b32146ea1bad5535fcac65e30fcffe1330ddcb` |
