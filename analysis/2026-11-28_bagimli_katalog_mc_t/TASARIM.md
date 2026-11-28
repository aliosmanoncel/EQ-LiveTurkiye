# Aşama 5 — Bağımlı kataloglar için zamana bağlı Mc: bilimsel ve teknik plan

Tarih: 2026-11-28 · Durum: **PLAN — kod yok.** Bu belge yöntem seçimi ve kapsam onayı içindir.
İlgili PR'lar: #31 (analiz kataloğu seçimi), #32 (dışa aktarımlar). Güncelleme 2026-11-29: Iwata & Nanjo (2024) dönemsel Mc örneği (§2 C2, alt aşama 5e). Parçacık süzgeci kestiricisi ayrı belgede: `analysis/2026-11-29_parcacik_suzgeci_b/TASARIM.md`.

## 0. Sorun

Büyük bir olaydan sonraki saatlerde ve günlerde dalga biçimleri üst üste biner, ağın küçük olayları algılaması düşer. Bu yüzden tamlık büyüklüğü (Mc) geçici olarak yükselir: kısa süreli artçı eksikliği (STAI; Kagan 2004).

Bağımlı kataloglar (GK74 bağımlı, Reasenberg D) bu dönemde yoğunlaşır. Tüm dönem için tek bir Mc kullanılırsa:
- ilk saatlerdeki eksik küçük olaylar G–R dağılımını düzleştirir;
- **b düşük kestirilir;**
- bağımsız ↔ bağımlı b farkının bir kısmı yöntemsel (yapay) olur.

İzmit-doğu fikstüründe #31 sonuçları (tek Mc = 3,2):

| Katalog | b | N(≥Mc) |
|---|---:|---:|
| RB bağımsız | 1,15 | 834 |
| RB bağımlı | 0,88 | 240 |

Utsu testine göre fark anlamlı (P ≈ 2,5·10⁻⁴). Bu farkın ne kadarının STAI'den geldiği bilinmiyor.

## 1. Mevcut Mc yöntemleri (kodda)

| Yer | Yöntem | Ölçek | STAI'yi çözer mi? |
|---|---|---|---|
| `computeMcSrc` / `computeMc` / `mcScale` | Maksimum eğrilik (0,1 sınıfında mod) + 0,2 (Woessner & Wiemer 2005 düzeltmesi); en az 10 olay | Bütün katalog | Hayır — tek değer |
| b(t) panelindeki Mc(t) şeridi | 250 olaylık kayan pencere, adım 25, maks. eğrilik + 0,2; pencere başına `inc` işareti | Olay sayısıyla ölçülü pencere | Kısmen. Ana şok sonrasında 250 olay saatler–günler içinde dolduğu için ilk saatler tek bir pencerede ortalanır |
| Tamlık basamakları + Weichert (1980) | Elle ya da "Otomatik öner" (yıllık Mc, en az 50 olaylı yıllar) | Yıl–on yıl | Hayır — ağ gelişimi içindir |
| `mc_uyari` | Mc(t) ile kullanılan Mc arasındaki farkı uyarı olarak gösterir | — | Yalnızca tanı; metninde "büyük depremlerden sonraki geçici eksiklik" notu var |
| Mc duyarlılık tablosu (`renderSensTable`) | Kullanıcının verdiği Mc listesi × dönem sınırları | — | Elle duyarlılık |
| Reasenberg `xmeff` | Sitenin Mc tahmini | Bütün katalog | — |
| #31 üç katalog tablosu | Her alt katalogda ayrı `computeMc` | Alt katalog | Hayır |

**Temel ilke** (depodaki `analysis/2026-11-08_bagimsiz_olay_kimligi`, 3. tur ile tutarlı): tamlık, ağın ve kataloğun özelliğidir; alt kataloğun özelliği değildir. Bu yüzden Mc(t) **ham katalogdan** kestirilmeli, sonra bağımsız ve bağımlı alt kataloglara **aynı biçimde** uygulanmalı. Mc'yi bağımlı katalogun kendisinden kestirmek iki açıdan sorunlu:
- döngüseldir (kümelenme sınıflaması, eksik veriyle yapılmış olabilir);
- örneklem küçüktür (İzmit örneğinde N = 417).

Ayrıca STAI, ana şok sonrası pencerede "bağımsız" sayılan olayları da etkiler. Düzeltme yalnızca bağımlı kataloğa uygulanırsa karşılaştırma yanlı olur.

## 2. Zamana bağlı Mc yöntemleri ve veri gereksinimleri

### A. Parametrik STAI modeli — Helmstetter, Kagan & Jackson (2006)

Mc(t, M) = M − 4,5 − 0,75 · log₁₀ t  (t: ana olaydan geçen süre, gün)

- Güney Kaliforniya'nın M ≥ 6 dizileriyle kalibre edildi. Sonraki çalışmalarda Δm ≈ 4–4,5 ve q ≈ 0,75–1 aralığı kullanılıyor (Lippiello & Petrillo 2024).
- Çoklu olay için: Mc_eff(t) = max(Mc_ref, maxᵢ Mc(t − tᵢ, Mᵢ)). Burada i, t'den önceki bütün büyük olaylardır (yalnızca küme temsilcisi değil).
- **Veri:** olay zamanı ve büyüklüğü yeterli.
- **Sınırlar:**
  - Katsayılar ağa ve bölgeye bağlı; Türkiye ağları (KOERI, AFAD, EMSC birleşik) için doğrulanmamış.
  - Formül Mw için; EMSC karışık ölçek kullanıyor (K8 uyarısı).
- **Hesap:** ucuz, tarayıcıda anlık.

### B. Veri güdümlü Mc(t), ham katalogda

- Ana olaydan sonra log-zaman dilimleri (ör. 0–0,1, 0,1–1, 1–10, 10–100 gün) ya da olay sayısıyla ölçülü kayan pencere (en az 200 olay, adım %10).
- Her pencerede maks. eğrilik + 0,2. Alternatif olarak MBS ya da EMR (Woessner & Wiemer 2005).
- **Veri:** dilim başına en az 200 olay (maks. eğrilik kararlılığı için); daha azında sonuç kararsız.
- **Sınır:** çözünürlük olay sayısına bağlı. Orta büyüklükteki dizilerde ilk dilim çoğu zaman yetersiz kalır.
- **Kullanım:** A'nın katsayılarını yerel veriyle sınamak ya da kalibre etmek.

### C. Zaman kesmesi (pragmatik)

- Her ana olay ya da temsilci için T_c süresi boyunca olayları dışarıda bırak.
- T_c, A'dan türetilir: Mc(T_c, M) = Mc_ref  ⇒  T_c = 10^((M − 4,5 − Mc_ref)/0,75) gün.
- Basit ve şeffaftır, ama veri kaybı vardır (en yoğun dönem atılır).
- Duyarlılık şart: T_c × {0,5; 1; 2}.

### C2. Kullanıcı tanımlı dönemsel Mc — yayımlanmış örnek: Iwata & Nanjo (2024)

Iwata & Nanjo (2024, Sci. Rep. 14, 4630), JMA kataloğunda (2000–2022) Mc'yi EMR yöntemiyle **dönemlere göre parçalı** belirlemiş:

| Bölge | Mc |
|---|---|
| Tohoku | 11 Mart 2011'den önce 2,5 · 26 Mart–10 Mayıs 2011 arası 3,5 · 10 Mayıs 2011'den sonra 3,0 |
| Kumamoto | 14 Nisan 2016'dan önce ve 20 Nisan 2016'dan sonra 2,0 · 14–20 Nisan 2016 arası 2,3 |

- Kısa süreli eksiklik için tarif ettikleri tek işlem bu ana şok çevresindeki Mc pencereleri. Duyarlılık için analizi tek sabit Mc ile (Tohoku 2,5, Kumamoto 2,0) de tekrarlamışlar.
- Tohoku'da 11–26 Mart 2011 aralığı için değer verilmemiş. Bu aralığın dışlanıp dışlanmadığı tam metinden doğrulanmalı.

**EQ-Live için karar (2026-11-29):** Bu yaklaşım otomatik bir "ana şok sonrası Mc'yi yükselt" kuralı olarak **uygulanmayacak**. Kullanıcının tanımladığı zaman aralıklarında Mc değişimini **sınamaya yönelik bir seçenek** olarak ele alınacak:

- **Araç:** mevcut "Tamlık basamakları" (elle Mc(t) basamakları + Weichert) zaten kullanıcı tanımlı. Eksik olanlar:
  - (i) bitiş tarihi olan aralıklar (bir aralığın Mc'si sonraki basamağa kadar değil, verilen bitişe kadar geçerli olsun);
  - (ii) dışlama aralıkları (ör. ana şoktan hemen sonraki saatler/günler analize hiç girmesin);
  - (iii) bu aralıkların bağımlı ve bağımsız kataloglara **aynı biçimde** uygulanması (§3 ilkesi).
- **Sınama çıktısı:** aynı katalogda tek Mc ile dönemsel Mc arasındaki b farkı (Δb) ve Utsu testi; atılan olay sayısı; aralık sınırlarına duyarlılık (sınırları ± birkaç gün kaydırarak).
- **Kullanıcıya öneri:** Mc(t) şeridi (veri Mc'si) ve §2A'daki parametrik eğri, aralık seçimine yardımcı **gösterge** olarak verilir. Aralığı kullanıcı seçer; uygulama aralık seçmez.

### D. STAI'ye dayanıklı kestirici: b-positive (van der Elst 2021) ve türevleri

- Ardışık olayların yalnızca pozitif büyüklük farkları (m_i − m_{i−1} ≥ δm_c) kullanılır. Bu farklar Laplace dağılımlıdır; Mc(t) tanımlamayı gerektirmez.
- Türevler: b-more-positive ve b-more-incomplete (Lippiello & Petrillo 2024; Lippiello vd. 2025). Bu çalışmalar sentetik ETAS ve gerçek kataloglarda geleneksel kestiricilerin b'yi düşük kestirdiğini gösteriyor.
- **Veri:** tam zaman sıralı dizi.
- **Açık soru:** bağımlı alt katalogda "ardışık" ne demek? Seçenekler:
  - (i) ham katalog sırası, (ii) küme içi sıra.
  - Küme içi sıra fiziksel olarak daha anlamlı ama çift sayısını azaltır.
- Gerekli örneklem: en az 100 pozitif fark (σ_b ≈ b/√N₊).

### E. Olasılıksal tespit fonksiyonu ve ETAS–STAI — kapsam dışı (referans)

- Ogata & Katsura (1993) tespit fonksiyonu; Hainzl (2016, 2022) hıza bağlı eksiklik ve ETAS yaklaşımı; van der Elst & Hainzl (2026) ETAS-positive.
- En kapsamlı yaklaşımlar bunlar, ancak model uydurma ve parametre belirsizliği bu aşamanın kapsamını aşıyor.

## 3. Reasenberg D ve GK74 bağımlı için uygulanabilirlik

| | Reasenberg D | GK74 bağımlı |
|---|---|---|
| Ana olay bilgisi | Küme temsilcisi (`partition.clusters`; temsilci geri tamponda olabilir → `evById`) | `gk74Cache.rec.by` (ayıklayan olay); bağlamlı modda daire dışında olabilir (bağlam olayları mevcut) |
| A / C | Doğrudan uygulanır. t = temsilciden geçen süre. Ancak Mc_eff bütün önceki büyük olayların maksimumu olmalı | Doğrudan uygulanır. Ayıklayan olayın ve önceki büyük olayların M ve t'si kullanılır |
| D⁻ (öncüler) | Temsilciden önceki olaylar için STAI, *daha önceki* büyük olaylardan gelir; genel max formülü bunu kapsar | GK74 öncüleri ayıklamaz, sorun yok |
| B | Ham katalogda ana olay sonrası dilimler. Küme bazında yalnızca büyük kümelerde (en az 200 olay) | Aynı |
| D (b-positive) | Küme içi sıra seçeneği doğal | Ana şok bazında grup |
| Özel risk | Reasenberg'in bağlantı yarıçapı ve τ'su eksik olaylar nedeniyle zaten etkileniyor. Düzeltme kümeleri yeniden üretmez, yalnızca b'yi düzeltir | Pencere boyları büyüklüğe bağlı; eksiklik pencereyi etkilemez, yalnızca içindeki N'yi etkiler |

**Karar önerisi:** Mc_eff(t), sınıflamadan bağımsız olarak ham katalogdan ve bütün büyük olaylardan hesaplanmalı. Sonra Ham, Bağımsız ve Bağımlı kataloglarına aynı süzgeç uygulanmalı. Böylece GK74 ile Reasenberg karışmaz: ikisi de aynı tamlık modelini kullanır, yalnızca sınıflamaları farklıdır.

## 4. Örneklem yeterliliği ve pencere seçimleri

| Parametre | Öneri | Gerekçe |
|---|---|---|
| b kapısı (Mc_eff süzgecinden sonra) | N ≥ 50 hesapla; 50–99 "sınırlı"; ≥ 100 olağan | #31 kapısıyla aynı; σ_b ≈ b/√N, N = 100'de yaklaşık %10 |
| b-positive kapısı | N₊ ≥ 100 pozitif fark | Aynı belirsizlik düzeyi |
| B dilimi | En az 200 olay; daha azsa Mc(t) hesaplanmaz, A'nın değeri kullanılır ve etiketlenir | Maks. eğrilik kararlılığı |
| Log-zaman dilimleri | 0–0,1 / 0,1–1 / 1–10 / 10–100 gün (temsilciye göre) | STAI log t ile azalır |
| "Büyük olay" eşiği (A için) | M ≥ Mc_ref + 2 | Daha küçük olaylarda Mc(t, M) ≤ Mc_ref olur ve etkisi yok |
| A katsayıları | Varsayılan HKJ (4,5; 0,75). Duyarlılık: Δm ∈ {4,0; 4,5}, q ∈ {0,75; 1,0} | Literatür aralığı |
| T_c duyarlılığı | × {0,5; 1; 2} | Kesme seçiminin etkisini göstermek için |
| Atılan olay oranı | > %50 ise uyarı | Kalan örneklem temsil gücünü yitirir |

## 5. b-değeri üzerindeki etkinin raporlanması

1. **Üç katalog tablosuna yeni sütunlar** (her katalog için ayrı ve kapılı):
   - b (tek Mc), b (Mc_eff(t) süzgeci), b (T_c kesmesi), b-positive;
   - her biri için N, atılan oran, σ (Shi & Bolt 1982) ve tercihen bootstrap %95 güven aralığı.
2. **Δb_STAI** = b(düzeltilmiş) − b(tek Mc), katalog başına raporlanır.
3. **Utsu testi:** bağımsız ↔ bağımlı için hem tek Mc'de hem düzeltilmiş kataloglarda tekrarlanır.
4. **Grafik:** panel grafiğindeki log-zaman ekseninde (bağımlı M – log(t − t_temsilci)) Mc_eff(t) eğrisi çizilir. Atılan olaylar soluk gösterilir. Bu, görsel denetim içindir.
5. **Yorum kuralı** (panelde, posterde ve CSV başlığında):
   - Düzeltme sonrası fark kayboluyorsa, tek-Mc farkı büyük olasılıkla STAI kaynaklıdır.
   - Fark kalıyorsa bu fiziksel bir farkı **kanıtlamaz**. Ölçek karışımı (K8), bölge sınırı (K7) ve sınıflama yöntemi ayrıca değerlendirilmelidir.
6. **Dışa aktarım:** kullanılan yaklaşım (A/B/C/D), katsayılar, Mc_ref, T_c, atılan olay sayısı. Poster "Veri ve yöntem" ve CSV başlığı #32'deki `catExportInfo` üzerinden genişletilir.

## 6. Doğrulama planı (kod aşamasında)

- **Sentetik:** bilinen b ile üretilmiş ETAS katalogları; HKJ STAI ile yapay eksiltme. A, C ve D'nin b'yi geri kazanması ve yanlılığı ölçülür (Python, `analysis/` altında; Monte Carlo en az 1000 tekrar).
- **Gerçek veri:** İzmit-doğu, Adıyaman (Kahramanmaraş 2023) ve Van-batı dondurulmuş fikstürleri. B ile A'nın Türkiye verisinde tutarlılığı sınanır; katsayılar gerekirse kalibre edilir.
- **Eşdeğerlik:** düzeltme kapalıyken bütün çıktılar #31/#32 ile birebir aynı kalmalı (aynı tarayıcı testi).
- **CI:** saf fonksiyonlar için `node --test` ve Python–JS eşleşme testi (Reasenberg'deki gibi).

## 7. Önerilen alt aşamalar

| Alt aşama | İçerik | Siteye etkisi |
|---|---|---|
| 5a | Python analizi: sentetik doğrulama + Türkiye fikstürlerinde A/B karşılaştırması ve katsayı kalibrasyonu | Yok (rapor) |
| 5b | Sitede tanı: Mc_eff(t) eğrisi ve etkilenen olay sayısı (yalnızca gösterim) | Görsel |
| 5c | Üç katalog tablosuna düzeltilmiş b ve Δb_STAI (kapılı); dışa aktarım metinleri | Rapor tablosu |
| 5d | b-positive alternatif kestirici (küme içi / ham sıra seçenekli) | Rapor tablosu |
| 5e | Kullanıcı tanımlı dönemsel Mc sınaması (§2 C2): tamlık basamaklarına bitiş tarihi ve dışlama aralığı; tek Mc ile karşılaştırma ve Utsu testi | Seçenek + rapor |

Analiz kataloğunun kendisi (N, Mc, b'nin ana ekranı) hiçbir alt aşamada varsayılan olarak değişmez. Düzeltme açık bir seçenek olur.

## 8. Kullanıcı kararı gereken noktalar

1. **Varsayılan düzeltme:** Mc_eff(t) süzgeci (A) mı, zaman kesmesi (C) mi? Ya da yalnızca rapor sütunu mu?
2. **Katsayılar:** literatür (HKJ 4,5 / 0,75) ile başlanıp 5a'da yerel kalibrasyon mu yapılsın, yoksa doğrudan yerel kalibrasyon mu?
3. **b-positive (5d)** bu kapsamda olsun mu? Olacaksa "ardışık" tanımı: küme içi mi, ham sıra mı?
4. **Dönemsel Mc (C2):** tamlık basamaklarını mı genişletelim, yoksa ayrı bir "Mc sınama aralıkları" aracı mı olsun?
5. **Kalibrasyon dizileri:** İzmit 1999, Düzce 1999, Van 2011, Elazığ 2020, Kahramanmaraş 2023 uygun mu? Kaynak EMSC mi, AFAD mı?

## Kaynaklar

- Gardner, J. K. & Knopoff, L. (1974). Bull. Seismol. Soc. Am. 64(5), 1363–1367.
- Hainzl, S. (2016). Rate-dependent incompleteness of earthquake catalogs. Seismol. Res. Lett. 87(2A), 337–344.
- Hainzl, S. (2022). ETAS-approach accounting for short-term incompleteness of earthquake catalogs. Bull. Seismol. Soc. Am. 112, 494–507.
- Helmstetter, A., Kagan, Y. Y. & Jackson, D. D. (2006). Comparison of short-term and time-independent earthquake forecast models for southern California. Bull. Seismol. Soc. Am. 96(1), 90–106.
- Iwata, D. & Nanjo, K. Z. (2024). Adaptive estimation of the Gutenberg–Richter b value using a state space model and particle filtering. Sci. Rep. 14, 4630. doi:10.1038/s41598-024-54576-x.
- Kagan, Y. Y. (2004). Short-term properties of earthquake catalogs and models of earthquake source. Bull. Seismol. Soc. Am. 94(4), 1207–1228.
- Lippiello, E. & Petrillo, G. (2024). b-more-incomplete and b-more-positive: insights on a robust estimator of magnitude distribution. J. Geophys. Res. Solid Earth.
- Lippiello, E., Godano, C. & Petrillo, G. (2025). Improve the estimate of the b-value in regional catalogs by means of the b-more-positive method (arXiv:2504.04663).
- Ogata, Y. & Katsura, K. (1993). Analysis of temporal and spatial heterogeneity of magnitude frequency distribution inferred from earthquake catalogues. Geophys. J. Int. 113, 727–738.
- Reasenberg, P. (1985). J. Geophys. Res. 90(B7), 5479–5495.
- Shi, Y. & Bolt, B. A. (1982). Bull. Seismol. Soc. Am. 72(5), 1677–1687.
- Utsu, T. (1992). Report of the Joint Research Institute for Statistical Mathematics 34, 139–157.
- van der Elst, N. J. (2021). B-positive: a robust estimator of aftershock magnitude distribution in transiently incomplete catalogs. J. Geophys. Res. Solid Earth 126(2), e2020JB021027.
- van der Elst, N. J. & Hainzl, S. (2026). ETAS-positive: extracting unbiased epidemic-type aftershock models from incomplete earthquake catalogs. Bull. Seismol. Soc. Am. doi:10.1785/0120260082.
- Weichert, D. H. (1980). Bull. Seismol. Soc. Am. 70(4), 1337–1346.
- Woessner, J. & Wiemer, S. (2005). Bull. Seismol. Soc. Am. 95(2), 684–698.
