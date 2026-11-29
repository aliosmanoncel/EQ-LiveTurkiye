# Derinlik sınıflandırması 2.0.0-prototip: eşik ve rejim duyarlılığı, 1.0.0 karşılaştırması

Tarih: 2026-11-29. Commit, push ve PR yok.

1.0.0 değişmedi; SHA-256 değeri testte denetleniyor. Fiziksel yorum yapılmamıştır.

## 1. Tasarım

**Izgara:**
- `fEnAz` ∈ {1,5; 2; 3} × `enAzGrup` ∈ {250; 500; 1000}.
- Rejim eşikleri (ilk yıl / giriş / çıkış):
  - temel: %10 / %15 / %5
  - dar: %10 / %12 / %8
  - geniş: %10 / %20 / %3
  - düşük: %5 / %10 / %2

**Rejim kaynağı (kullanıcı kararı):** Raporlama rejimi, aynı kaynak ve katalog ürününün tam coğrafi kapsamından belirlenir:
- Adıyaman ve İzmit-doğu (EMSC/ISC) için `eq_historical` (Türkiye) kullanılır.
- EMSC Marmara ayrı ürün olarak değerlendirilir; rejimi kendi verisinden belirlenir.

**Benzetim:** 100 tekrar, sabit tohum.
- Sabitleme olmayan senaryolar (yanlış pozitif ölçümü): dar küme σ = 0,7 ve 1,0 km; σ = 1,5 km; geniş σ = 4 km; iki tepeli dağılım.
- Duyarlılık senaryosu: geniş arka plana 5 km'de q ∈ {%2, %5, %10, %20} nokta kütlesi.
- N ∈ {300, 700, 2000, 10 000}; ondalık payı p ∈ {0; 0,25; 0,6}.

**Ölçütler:**
- Yanlış pozitif (YP): sabitleme yokken "olası sabit" çıkma oranı.
- Duyarlılık: kütle varken "olası sabit" oranı.
- Belirsiz oranı: "belirlenemez" kararlarının oranı.
- Sessiz kaçırma (yanlış negatif, YN): kütle varken "ölçüm" denmesi.

## 2. Benzetim sonuçları

### 2.1 Yanlış pozitif

| Senaryo | v1 | v2 olası sabit (9 parametrenin hepsi) | v2 belirlenemez |
|---|---|---|---|
| Dar küme σ = 0,7 / 1,0 km, her N ve p | %99–100 | %0 | %99–100 |
| σ ≥ 1,5 km ya da iki tepeli, N = 300 | %0–9 | %0 | N ≥ 250: %4–18; N ≥ 500 / 1000: %100 (küçük grup) |
| σ ≥ 1,5 km ya da iki tepeli, N = 700 | %0–3 | %0 | N ≥ 1000 ile %100, diğerlerinde %0–3 |
| σ ≥ 1,5 km ya da iki tepeli, N ≥ 2000 | %0 | %0 | %0 |

v2, test edilen hiçbir parametre ve senaryoda yanlış pozitif üretmedi. Gerçek dar kümeler her zaman "belirlenemez" sınıfına düşüyor. Bu, iki durumun ayrılamadığının dürüstçe gösterilmesidir; ölçüm sayılmazlar.

### 2.2 Duyarlılık ve yanlış negatif (seçilmiş satırlar)

Hücre biçimi: olası sabit / belirlenemez / sessiz kaçırma.

| Senaryo | v1 | F ≥ 1,5 | F ≥ 2 | F ≥ 3 |
|---|---|---|---|---|
| q = %5, N = 10 000, p = 0,25 | %0 | 68 / 0 / 32 | 0 / 0 / **100** | 0 / 0 / **100** |
| q = %5, N = 10 000, p = 0,6 | %0 | 100 / 0 / 0 | 4 / 1 / **95** | 0 / 1 / **99** |
| q = %5, N = 2000, p = 0,6 | %2 | 58 / 2 / 40 | 25 / 5 / 70 | 0 / 9 / 91 |
| q = %10, N = 10 000, p = 0,25 | %0 | 100 / 0 / 0 | 91 / 9 / 0 | 0 / 87 / 13 |
| q = %10, N = 2000, p = 0,25 | %3 | 49 / 40 / 11 | 49 / 40 / 11 | 7 / 74 / 19 |
| q = %10, N = 10 000, p = 0,6 | %100 | 100 / 0 / 0 | 100 / 0 / 0 | 10 / 90 / 0 |
| q = %20, N ≥ 2000, p ≥ 0,25 | %100 | 100 / 0 / 0 | 100 / 0 / 0 | 78–100 / 0–22 / 0 |
| Tamsayı rejimi (p = 0), her q | %0–100 | 0 / 0–100 / 0–100 | aynı | aynı |

- **F eşiği:** F ≥ 3, %5–10'luk gerçek sabit kütleleri sistematik olarak kaçırıyor. Bu bölümdeki ölçümlerde bu kayıpların bir kısmı sessiz kaçırma (ölçüm) olarak görünüyor. F ≥ 2, %5'lik kütleyi büyük ölçüde kaçırıyor (%95–100 sessiz kaçırma). F ≥ 1,5 bu senaryolarda en yüksek duyarlılığı ve en düşük sessiz kaçırma oranını veriyor; yanlış pozitif oranı yine %0.
- **Grup alt sınırı:** 250 / 500 / 1000 yanlış pozitif oranını etkilemiyor (hepsinde %0). Yalnızca küçük gruplarda belirsiz oranını ve küçük gruplardaki yakalamayı etkiliyor. Örnek: q = %20, N = 300, p = 0,6 senaryosunda N ≥ 250 ile %74 olası sabit; N ≥ 500 ve 1000 ile %100 belirlenemez.
- **Tamsayı rejiminde (p = 0):** v2 tasarım gereği hiç "olası sabit" demez; ondalık kanıt yoktur. %2–10'luk kütleler çoğunlukla sessiz kaçırılır. %20'lik kütle belirlenemez olur.

## 3. Gerçek veri (rejimler tam ürün kapsamından; temel rejim eşikleri)

**Olası sabit sayıları (enAzGrup = 500):**

| Küme | v1 | F ≥ 1,5 | F ≥ 2 | F ≥ 3 |
|---|---|---|---|---|
| EMSC + ISC Türkiye (88 333) | 36 558 | 4 051 | 3 522 | 2 352 |
| EMSC Marmara, ayrı ürün (25 206) | 3 805 | 3 784 | 3 784 | 3 415 |
| AFAD Marmara örneklemi (2 000) | 216 | 179 | 38 | 38 |
| USGS yıllık (2 000) | 1 152 | 1 150 | 1 150 | 1 150 |
| ISC-GEM küresel (74 159) | 24 559 | 15 784 | 15 398 | 13 577 |
| Adıyaman fikstürü (4 231) | 1 899 | 0 | 0 | 0 |
| İzmit-doğu fikstürü (2 267) | 1 357 | 0 | 0 | 0 |

**Grup alt sınırı:** Adıyaman dışında 250 / 500 / 1000 sonucu değiştirmedi. Adıyaman'da N ≥ 250 ile EMSC 2024–2026 grubu (n = 390) değerlendirmeye giriyor:
- 7 km olası sabit (F = 3,94, 83 olay).
- 5 km belirlenemez (F = 3,7, ancak z anlamlı değil).

**Değerleri değişen kararlar:**

| Değer | F ≥ 1,5 | F ≥ 2 | F ≥ 3 |
|---|---|---|---|
| EMSC 2024–2026: 5 km (F = 2,8) | S | S | B |
| EMSC 2024–2026: 7 km (F = 2,3) | S | S | B |
| EMSC 2024–2026: 10 km (F = 1,76) | S | B | B |
| AFAD 7 km (F = 1,59) | S | B | B |

S = olası sabit, B = belirlenemez.

- USGS 10 km (pozitif kontrol; belgelenmiş varsayılan) her parametrede olası sabit.
- ISC-GEM'de dep_q = A olup olası sabit sayılan olay: v1'de 5 676, v2'de 0.

**Rejim eşiği duyarlılığı (F ≥ 1,5, N ≥ 500; olası sabit sayısı):**

| Küme | temel | dar | geniş | düşük |
|---|---|---|---|---|
| EMSC + ISC Türkiye | 4 051 | 10 215 | 4 039 | **33 597** |
| EMSC Marmara | 3 784 | 3 784 | **369** | 3 784 |
| ISC-GEM | 15 784 | 14 844 | 15 784 | 15 784 |
| Adıyaman / İzmit-doğu | 0 | 0 | 0 | 0 |

- **En duyarlı nokta, düşük ondalık paylı yılların rejim ataması.** EMSC 1998–2011'de ondalık payı %5–7. "Düşük" eşik setinde bu yıllar ondalıklı rejime girer ve 33 597 olay olası sabit olur. Bu durumda fazlalık modelinin varsayımı (ondalık raporlamanın derinlikten bağımsız olması) en zayıftır, çünkü ondalık raporlar az sayıda ajanstan gelir.
- **Marmara 2007–2011:** ondalık payı %16,7. "Geniş" setin %20 giriş eşiği bu dönemi tamsayı rejimine bırakır; sonuç 3 784'ten 369'a iner.
- Temel ve geniş eşik setleri Türkiye kataloğunda tutarlıdır (4 051 ve 4 039).

## 4. Değerlendirme (karar kullanıcıya ait)

1. **F eşiği:** Benzetimde F ≥ 1,5, %0 yanlış pozitifle en yüksek duyarlılığı ve en az sessiz kaçırmayı veriyor. F ≥ 3, %5–10'luk kütlelerde ciddi kayıp üretiyor. Bu, eşiği doğrudan 3'e çıkarmama yönündeki değerlendirmenizi destekliyor. F 1,5–2 aralığındaki gerçek veri kararları (EMSC 2024+ 10 km, AFAD 7 km) sınır durumdur.
2. **Grup alt sınırı:** 250 yanlış pozitif üretmedi ve küçük gruplarda bilgi kazandırdı (Adıyaman 2024–2026). 500 daha muhafazakâr. Fark yalnızca 250–1000 olay arası gruplarda ortaya çıkıyor.
3. **Rejim eşikleri:** Sonuçlar temel ve geniş setlerde kararlı. Düşük ondalık paylı (%5–10) yılların rejim ataması ise sonucu bir büyüklük mertebesi değiştirebiliyor. Bu yıllar için önerilen yol: ondalık kanıt bu dönemde zayıf olduğundan bu yılları tamsayı rejiminde tutmak (belirlenemez). Temel set bunu zaten yapıyor.
4. **Tamsayı rejimi:** v2'nin bu rejimde yanlış negatifi yüksektir. Bu bir kusur değil, verinin bilgi sınırıdır; çıktıda "çözünürlük yetersiz" gerekçesiyle gösterilir.

## 5. Sınırlılıklar

- Ondalık fazlalık modeli, ondalık raporlama olasılığının derinlik değerinden bağımsız olduğunu varsayar.
- Benzetim dağılımları temsilî seçilmiştir.
- ISC-GEM A/B/C tanımı kaynağından doğrulanmadı.
- AFAD dosyası 2 000 kayıtlık bir örneklemdir.
- Fiziksel yorum yapılmamıştır.

Yeniden üretim: `duyarlilik.mjs`, `duyarlilik.json` (KOS = 100; sabit tohum 20261129).
