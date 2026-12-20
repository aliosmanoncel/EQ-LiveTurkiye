# QC-2 sürüm 2 — kesme tespit kuralı ve eşik doğrulaması (2026-12-14)

PR #122 bağımsız incelemesindeki 1. düzeltme. Hesap yöntemleri değişmedi; yalnız "katalog kesilmiş mi" kararı.

## Kural

N ≥ 50; büyüklükler 0,1 sınıflarına yuvarlanır; mod = en kalabalık sınıf.

- (i) basamak: mod'un hemen altındaki iki sınıfın toplamı < r × mod sınıfı, **r = 0,10**
- (ii) sızıntı: mod'un altındaki tüm olaylar < s × N, **s = 0,05**

Eski kural (A): en küçük sınıf = mod. Sızıntı olayları (kesmenin altında %0,3–1,8) bu kuralı bozuyordu.
İki alt sınıf kullanılır; 0,2 adımla raporlanan kataloglarda tek alt sınıf yapısal olarak boştur.

## 1. Gerçek kataloglar (238 pencere; `qc2v2_gercek_kataloglar.csv`)

Kaynaklar: EMSC dinamik (Türkiye, Marmara 150 km, KAF İzmit–Düzce 75 km; yıllık ve çok yıllı), USGS dinamik
(aynı bölgeler), sitenin statik tarihsel kataloğu (`data/eq_historical.json`, EMSC kısmı M ≥ 3,0 ile kesik —
Rapor 2, H9) ve statik Marmara kataloğu (`data/eq_marmara_catalog.json`).

Etiket: "kesik" = EMSC dinamik 2015–2022 (en küçük M her yıl 2,0) ve statik tarihsel EMSC kısmı; "kesik değil" =
EMSC dinamik 2023–2026 (en küçük M 0,4); diğerleri "bilinmiyor".

| Kural | Kesik yakalama | Kesik değil yanlış alarm | USGS işaret | EMSC "bilinmiyor" işaret |
| --- | --- | --- | --- | --- |
| A (eski) | 48/60 | 0/18 | 0/45 | 1 |
| v2, r = 0,10, s = 0,05 | **56/60** | **0/18** | 0/45 | 6 |
| v2, r = 0,10, s = 0,10 | 56/60 | 0/18 | 0/45 | 6 |

v2'nin kaçırdıkları (4): Marmara 2016 (basamak oranı 0,121, eşiğin hemen üstü), Marmara 2019 ve KAF 2022 (mod
kesmenin 0,1–0,5 üstünde; küçük N), statik tarihsel 1998 (mod 3,1, kesme 3,0). N < 50 pencerelerde kural
uygulanmaz (KAF'ın kesik yıllarının çoğu). "Bilinmiyor" işaretlerinin 6'sı: EMSC Türkiye 1998 (2,7'de basamak;
erken dönem kesmesi olası) ve statik Marmara 2015–2022, 2023–2026 (dosya 2,0 ile kesik) gibi gerçek kesme adayları.

## 2. Simülasyon (`qc2v2_esik_izgarasi.csv`, `qc2v2_simulasyon_vaka.csv`)

Her vaka 150 tekrar. Doğal kataloglar: algılama σ ∈ {0,05; 0,1; 0,2; 0,3}, b ∈ {0,8; 1,0; 1,3}, N ∈ {50 … 5 000};
0,2 adımlı doğal katalog; "etkisiz kesme" (kesme 1,5, gerçek Mc 2,0). Kesik kataloglar: sızıntı 0–%5, aynı b ve N.

| r | s | yakalama (ort.) | yakalama N ≥ 300 | yanlış alarm (ort.) | yanlış alarm (en kötü vaka) | yanlış alarm N ≥ 300 (en kötü) |
| --- | --- | --- | --- | --- | --- | --- |
| 0,05 | 0,05 | 0,629 | 0,711 | 0,005 | 0,067 | 0,007 |
| **0,10** | **0,05** | **0,744** | **0,852** | **0,008** | **0,100** | **0,013** |
| 0,10 | 0,10 | 0,791 | 0,902 | 0,008 | 0,100 | 0,013 |
| 0,20 | 0,05 | 0,767 | 0,869 | 0,016 | 0,153 | 0,013 |
| 0,20 | 0,10 | 0,846 | 0,954 | 0,017 | 0,160 | 0,013 |

Gerekçe:
- **r = 0,10:** r = 0,05'e göre yakalamayı belirgin artırır (0,63 → 0,74), yanlış alarmı neredeyse aynı tutar.
  r ≥ 0,20'de en kötü vaka yanlış alarmı %15–16'ya çıkar (N = 50, çok keskin algılama).
- **s = 0,05:** gerçek kataloglarda s = 0,10 ile aynı sonucu verir; simülasyonda s = 0,10 yakalamayı biraz artırır
  (0,85 → 0,90, N ≥ 300) ve yanlış alarmı artırmaz. Onaylanan değer olduğu için 0,05 korunmuştur; 0,10'a çıkarmak
  kanıtla desteklenen, karar gerektiren bir seçenektir.
- **Sınır:** N = 50–100'de yakalama düşüktür (%54–63) ve keskin algılamalı doğal katalogda yanlış alarm %10'a çıkabilir.
  "Etkisiz kesme" (kesme gerçek Mc'nin altında) hiçbir N'de işaretlenmedi (doğru: Mc geçerlidir).

## 3. JS–Python paritesi

`dkKesmeSinifla` (index.html) 238 gerçek pencerenin hepsinde Python referansıyla aynı kararı verir
(kabul testi K2f; fikstür `scripts/tarayici/fixtures/qc2_gercek_katalog_histogramlari.json`).

## 4. Yeniden üretim (C6, 2026-12-19)

`scripts/qc2/qc2_esik_dogrulama.py` bu belgedeki gerçek katalog sayılarını (56/60, 0/18, 0/45; A için 48/60) fikstür
histogramlarından ve simülasyon ızgarasını tohum 2026 ile yeniden üretir, `qc2v2_*.csv` dosyalarıyla karşılaştırır
(fark 0). Gerçek katalog kısmı yalnız standart kütüphaneyle çalışır; tekrarlanabilirlik histogram düzeyindedir, ham
olay listeleri repoda yoktur. Çalıştırma ve bağımlılıklar: `scripts/qc2/README.md`.

**Sınır (v3 incelemesi Ö5).** Eşikler (r = 0,10; s = 0,05) aynı 238 gerçek pencere ve simülasyon ızgarası üzerinde seçildi;
ayrı tutulmuş bir doğrulama seti yoktur. Küçük örneklemlerde (N = 50–100) simülasyondaki en kötü vakada yanlış alarm
%10'a çıkar. Arayüzdeki "belirlenemez" metni küçük N için ayrıca çekince belirtmez; bu, Mc(t) çalışmasına bırakıldı.
