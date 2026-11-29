# Arşiv: zaman kapsamı / dinamik poster prototipi ve 29 Kasım 2026 doğrulama kayıtları

**Bu dal canlıda AKTİF DEĞİLDİR.** Yalnızca çalışmanın kaybolmaması için oluşturulmuş bir arşivdir:
- main'e birleştirilmez;
- PR açılmamıştır;
- GitHub Pages yayınını etkilemez.

## İçerik

**`lab/zaman-kapsam/` — dinamik poster prototipi**
- `kapsam.mjs`: seyrek ve yoğun kayıt dönemleri, ortak takvim ekseni.
- `baslik.mjs`: dinamik başlık; bölge adını belirlenmiş bir kaynak sırasına göre alır.
- `prototip.html`: siteyi çerçeve içinde açan prototip sayfası.
- `canli_katman.js`: canlı sayfaya salt okuyan katman olarak eklenen sürüm; `katman_uret.py` ile üretilir.
- `CANLI_DOGRULAMA.md`: prototipin canlı EMSC ile doğrulama raporu.

**`lab/site-duzeltmeleri/`**
- A ve B yamaları; #49 ve #50 olarak main'e birleşti.

**`scripts/zaman_kapsam_tests/`**
- Birim testleri: `kapsam.test.mjs` 8/8, `baslik.test.mjs` 5/5.

**`scripts/tarayici/`** — elle çalıştırılan tarayıcı testleri (CI dışı; LB/SP ortam değişkenleri ve yerel sunucu gerekir):
- `zaman_kapsam.js` ve `zaman_kapsam_dinamik.js`: prototip testleri.
- `site_duzeltme_regresyon.js`: #49 ve #50 regresyonu.
- `pr1_derinlik_regresyon.js`: #51 regresyonu.

**`analysis/2026-11-29_dogrulama_kayitlari/`**
- Raporlar:
  - `NIHAI_RAPOR.md`
  - `CANLI_YAYIN_DOGRULAMA.md` (#49/#50)
  - `PR1_CANLI_DOGRULAMA.md` (#51)
  - `SIFIR_DERINLIK_ANALIZI.md`
- Ham test çıktıları: `site_duzeltme_rapor.json`, `pr1_rapor.json`.
- `goruntu/`: ekran görüntüleri.

## Durum (2026-11-29)

**Canlıda aktif** (main `f5d912c`): #40, #41, #42, #49, #50, #51.

**Bu prototip:** beklemede. Siteye entegrasyonu ayrı bir geliştirme, test ve onay gerektirir.
