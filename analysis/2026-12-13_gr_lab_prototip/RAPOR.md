# Sismoloji Laboratuvarı — G–R vatandaş/uzman prototipi (2026-12-13)

**Dal:** `gr-vatandas-lab-prototip` (`main` edb13ed'den). **Birleştirilmedi, yayınlanmadı.** Açmak için: `index.html?grlab=1` (vatandaş), `?grlab=ikiz` (İkiz Faylar), `?grlab=uzman`.

## Değişen dosyalar

| Dosya | Değişiklik |
|---|---|
| `index.html` | Yalnız `</body>` önüne 3 satır (1 yorum + 1 yükleyici). Yükleyici `lab/gr-lab/grlab.js`'i yalnız adres `?grlab=` içerdiğinde ekler. Hiçbir fonksiyon değişmedi. |
| `lab/gr-lab/grlab.js` | Yeni. Laboratuvarın tamamı (arayüz + SVG grafik). Hesap için sitenin mevcut fonksiyonlarını çağırır; genel değişkenlere yazmaz. CDN yok. |
| `scripts/tarayici/grlab_prototip_regresyon.js` | Yeni. Tarayıcı regresyon testi (21 denetim). |
| `analysis/2026-12-13_gr_lab_prototip/` | Bu rapor, test çıktıları, ekran görüntüleri. |

## Uygulanan kararlar (kullanıcı, 2026-12-13)

1. Vatandaş referansı: EMSC 1998–2024, Türkiye kutusu 36–42° K / 26–45° D.
2. Referans eğri sayfada, mevcut fonksiyonlarla (`filterHistoricalWindow`, `computeMcScale`, `computeBvalue`, `computeBvalueBender`, `bCiFields`, `turGecisDurum`); ikinci değer dosyası yok.
3. Mc üstünde N < 50 → sonuç yok; 50–199 → düşük güven; ≥ 200 → yeterli. Mc üstü büyüklük aralığı < 1,5 → uyarı.
4. En küçük kareler uzman modunda ayrı kutuda, yanlılık uyarısıyla; hiçbir sonuçta kullanılmaz.
5. Blogdaki sabit eğri (a = 5,1, b = 0,95) taşınmadı.

Ek koşullar: gözlem (dolu turuncu nokta), simülasyon (gri kesik çizgi) ve dışkestirim (noktalı, varsayılan kapalı, "gözlem değil" etiketli) ayrı. Uydurulan doğru yalnız Mc…Mmax aralığında çizilir. Gözlenen en büyük büyüklüğün üstünde sayısal sıklık yazılmaz (vatandaş karşılaştırma tablosu yalnız M 4 ve M 5; uzman ortak eşik kutusu aralık dışında değer vermez). İkiz Faylar sekmesi yalnız simülasyondur; tabloda ve göstergede "Fay A / Fay B" yazar.

## Test sonuçları

**Tarayıcı regresyonu** (`grlab_prototip_regresyon.js`, Chromium 158, Leaflet yerel kopya, dış istekler reddedilir): **21/21 geçti** (`grlab_rapor.json`).

| Denetim | Sonuç |
|---|---|
| Y1 `?grlab` yokken grlab.js istenmez; yerel istek kümesi `main` ile aynı (10 dosya) | Geçti |
| H1 Hesap eşitliği `main` = dal (parametresiz) = dal `?grlab=1` (laboratuvar hesapları çalıştıktan sonra): Mc, yerel b, Bender b, b aralıkları, GR Poisson, GK74, P30 — 5 veri kümesi + 4 P30 noktası | Geçti (JSON birebir) |
| V1 360×640, 390×844, 1366×860 yerleşim; yatay taşma yok; kaydırıcı yüksekliği ≥ 30 px; dokunmayla kaydırma | Geçti |
| V2 Kaydırıcılar simülasyonu değiştirir, gözlem noktalarını değiştirmez | Geçti |
| V3 Gözlem/simülasyon ayrımı; vatandaş ekranında MLE ve dışkestirim çizgisi yok | Geçti |
| V4 Vatandaş metninde "olasılık" ve "%" yok; "tahmin" yalnız uyarı kutusunda; Mmax üstü sıklık yok | Geçti |
| I1 İkiz Faylar: 4 deney; Deney 1'de iki çizgi aynı, 2–4'te farklı; gerçek veri yok; SAF/KAF adı tabloda yok; 360/390 px yerleşim | Geçti |
| U1 MLE çizgisi Mc…Mmax; dışkestirim varsayılan kapalı, açılınca ayrı ve etiketli | Geçti |
| U2 Laboratuvarın Mc, b, Bender b, %95 aralık, N değerleri sitenin fonksiyonlarıyla doğrudan hesaplananla aynı | Geçti |
| U3 Yeterlilik kapısı (sentetik G–R, Mc = 3,2): N 49 → yok; 50, 120, 199 → düşük; 200, 400 → yeterli | Geçti |
| U4 En küçük kareler ayrı kutuda, uyarılı | Geçti |
| U5 Ortak eşik: M 4 → sayım/T; M 8,5 → değer yok | Geçti |
| E Sayfa hatası yok; prototip dış istek eklemiyor | Geçti |

**Birim testleri** (`scripts/test_*.js`, 20 dosya), `main` ve dalda: hepsi geçti, çıktılar aynı (`birim_testleri.txt`). Tek metin farkı `test_fit_range.js`'te beklenen fark: dalda çalışma ağacı `git HEAD`'den farklı olduğu için "tutarlılık" notu düşüyor ve b(t) 243 pencere HEAD ile birebir karşılaştırılıyor.

**Mevcut tarayıcı regresyonları** dalda: `turkiye_entegrasyon`, `hazard_uyari_mobil`, `hazard_uyari_yanit_yok`, `afad_kaynak`, `atif_bolumu` — hepsi geçti.

## Bilimsel doğrulama (sitenin kendi fonksiyonlarıyla)

| Küme | N | Mc | b (Aki–Utsu) [%95] | Bender b | GK74 tutulan / çıkarılan (M ≥ 4) |
|---|---|---|---|---|---|
| Türkiye kutusu 1998–2024 | 46 254 | 3,2 | 1,14 [1,13–1,16] T–M | 1,15 | 1 555 / 1 811 |
| Türkiye kutusu 1964–2024 | 49 830 | 3,2 | 0,98 [0,97–0,99] χ² | 0,99 | 2 408 / 2 480 |
| Türkiye kutusu 1900–2024 | 49 919 | 3,2 | 0,97 [0,95–0,98] χ² | 0,97 | 2 487 / 2 490 |
| Marmara 100 km, 1998–2026 | 1 324 | 3,2 | 1,06 [0,99–1,15] T–M | 1,07 | 52 / 54 |
| Kahramanmaraş 100 km, 2000–2026 | 2 603 | 3,2 | 0,98 [0,93–1,03] T–M | 0,98 | 87 / 191 |

Vatandaş referansı: Mc üstü N = 25 826, a (yıllık) = 6,64, Mmax = 7,8. Uydurulan doğru M ≳ 6,5'te gözlenen sıklığın altında kalır; bu, küçük depremlerden büyük deprem sıklığına uzatmanın neden yasaklandığını gösterir.

## Bilinen sınırlamalar

- Kutu Türkiye sınırı değildir (Ege, Onikiadalar, Kafkasya kenarı dahil).
- 1998–2024'te 2011 MD → ML geçişi var; uzman modunda `TUR_QC` uyarısı gösterilir, vatandaş metninde tek cümleyle anılır. Ham büyüklük kullanılır; Mw dönüşümü uygulanmaz.
- Mc tek değerdir (maks. eğrilik + 0,2); zamana bağlı Mc'ye göre ayrıştırma yok (sitenin b(t) panelinde var).
- İlk açılışta `data/eq_historical.json` (17 MB) yüklenir; yavaş mobil bağlantıda birkaç saniye sürebilir.
- İkiz Faylar değerleri öğreticidir; gerçek SAF/KAF karşılaştırması bu prototipin kapsamında değildir.
- Testler yerel sunucuda, dış servisler kapalıyken yapıldı; canlı sitede (GitHub Pages) denenmedi.
