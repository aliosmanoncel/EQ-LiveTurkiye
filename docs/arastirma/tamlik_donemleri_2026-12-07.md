# "Beş tamamlılık dönemi" — kaynak incelemesi (2026-12-07)

**Durum:** araştırma notu. Bu not hiçbir sayıyı, kodu ya da veri dosyasını değiştirmez.
Kullanıcı kararı: "Kaynağı araştırılmadan yeni bir sayı yazılmasın."

## 1. Soru

Metodoloji raporunun kapağında ve Tablo 2'de geçen "5 tamamlılık dönemi" nereden geliyor ve bilimsel dayanağı nedir?

## 2. Bulgular

### 2.1 Sayının üretildiği yer

`scripts/fetch_combined_catalog.py` dosyasındaki `MC` tablosu (ilk sürümden beri değişmemiş):

| Dönem | Kaynak | Sorgu alt sınırı | Kod yorumu |
|---|---|---|---|
| 1900–1965 | ISC | 5.5 | Pre-WWSSN |
| 1965–1980 | ISC | 4.5 | tablo 4.0 + 0.5 |
| 1980–1990 | ISC | 4.0 | tablo 3.0 + 1.0 |
| 1990–1998 | ISC | 3.5 | tablo 2.5 + 1.0 |
| 1998– | EMSC | 3.0 | tablo 1.8–2.5 + 0.5 → 3.0 (EMSC alt sınırı) |

İlk sürümdeki başlık yorumu referans tabloyu şöyle tanımlıyor:
`Kaynak tablo (SRL 2021): 1960→4.0, 1980→3.0, 1990→2.5, 2003→2.1, 2005→1.8`.

Rapor Tablo 2 ("Merdiven tamamlılık eşikleri, +0.5 muhafazakâr düzeltme") aynı beş dönemi ve aynı "ref" değerlerini veriyor. Yani **beş dönem raporla kod arasında tutarlıdır.**

### 2.2 Bilimsel niteliği

- Eşikler, kataloğun indirildiği **sorgu alt sınırlarıdır**. Bir istatistiksel tamlık testinin sonucu değildirler. Raporun kendi notu (2026-10-21) bunu açıkça söyler.
- Eklenen paylar tek tip değildir: +0.5 (1965–1980, 1998–) ve +1.0 (1980–1990, 1990–1998). Tablo 2 başlığındaki "+0.5" ifadesi bu nedenle iki satır için eksik kalır. Bu tutarsızlık bir bulgudur; şimdilik metin değiştirilmedi.
- İstatistiksel dayanak, raporun 5. bölümündeki Stepp (1972) testine dayalı **üç basamaklı aday merdivendir** (ISC-GEM homojenizasyonu, 2026-10-21). Bu aday merdiven henüz üretim sorgusuna aktarılmamıştır.

### 2.3 "SRL 2021" referansı çözülemedi

- Kod yorumu yalnız "SRL 2021" diyor. Yazar, başlık ya da DOI yok.
- Crossref'te *Seismological Research Letters* 2020–2022 için Türkiye/katalog/tamamlılık aramaları ve web aramaları bu değerleri (1960→4.0 … 2005→1.8) veren bir makale bulamadı.
- En yakın aday Tan (2021), *A homogeneous earthquake catalogue for Turkey*, NHESS 21, 2059–2073, https://doi.org/10.5194/nhess-21-2059-2021 (tam metin okunmadı). Bu makale SRL'de değil, NHESS'te yayımlanmıştır. Özetinde tek bir genel Mc (2.7 Mw*) verir; beş basamaklı bir merdiven vermez. Bu nedenle kaynak olarak **atanmamıştır**.
- **Güncelleme (2026-12-08):** kullanıcı, 2 Kasım 2026 çalışmasında ele alınan SRL 2021 makalesini belirtti: Mizrahi, L., Nandan, S. & Wiemer, S. (2021). The effect of declustering on the size distribution of mainshocks. *Seismological Research Letters*, 92(4), 2333–2342. https://doi.org/10.1785/0220200231 (DOI Crossref'te doğrulandı). arXiv:2012.09053 gönderim sürümüne göre makale Kaliforniya ANSS ComCat kataloğunu zamanda ve uzayda sabit tek bir Mc = 3.6 ile kullanır; zamana bağlı bir eşik tablosu vermez. Bu nedenle "SRL 2021" yorumunun atıfta bulunduğu makale bu olsa bile, 1960→4.0 … 2005→1.8 değerlerinin **kaynağı bu makale değildir**.
- Sonuç: "ref" değerlerinin özgün kaynağı **doğrulanamadı**. Rapor ve kod bu değerleri kaynaklı gibi sunmaktadır; bu bir şeffaflık açığıdır.

### 2.4 Ampirik kontrol (`data/eq_historical.json`, 88.333 olay)

| Dönem | Eşik | n | En küçük `mag` | Eşik altı | Eşikten ≥0.05 altı |
|---|---|---|---|---|---|
| 1900–1965 | 5.5 | 173 | 5.46 | 3 | 0 |
| 1965–1980 | 4.5 | 1058 | 3.9 | 100 | 14 |
| 1980–1990 | 4.0 | 1318 | 3.1 | 32 | 16 |
| 1990–1998 | 3.5 | 4855 | 2.7 | 233 | 213 |
| 1998– | 3.0 | 80929 | 3.0 | 0 | 0 |

- 1900–1965 için eşik altındaki 3 olay yuvarlama payındadır (5.46 ≥ 5.45).
- ISC dönemlerinde eşik altında kalan olaylar var. Olası açıklama (doğrulanmadı): ISC sorgusu herhangi bir büyüklük türü eşiği geçince olayı döndürür, katalogda saklanan `mag` ise başka bir tercih edilen türdür. Bu doğrulanmadan sayı yorumlanmamalıdır.
- 1960–1964 aralığında 9 olay var, en küçüğü 5.59. Bu, dosyanın meta verisindeki "1960–1998 Mc 4.5" ifadesiyle çelişir.

### 2.5 Meta veri tutarsızlığı

`eq_historical.json` içindeki `completeness` alanı **üç dönem** verir (1900–1960 5.5; 1960–1998 4.5; 1998–2026 3.0). Bu liste aynı betikte sabit yazılmıştır ve `MC` tablosuyla uyuşmaz. Tutarsız olan taraf rapor değil, meta veridir.

### 2.6 İnceleme (2026-12-08): dört soru

#### Veriye dayalı denetim

Komut: `python docs/arastirma/tamlik_mc_kontrol.py data/eq_historical.json`

| Dönem | Sorgu eşiği | n | MAXC+0.2 | GFT %90 (Mc; b) | GFT %95 | Başlıca türler |
|---|---|---|---|---|---|---|
| 1900–1964 | 5.5 | 173 | 5.8 | ulaşılmadı | ulaşılmadı | Ms 150, Mw 13, M 6 |
| 1965–1979 | 4.5 | 1058 | 4.7 | 4.5; 1.17 | ulaşılmadı | mb 948, Mw 54, Ms 51 |
| 1980–1989 | 4.0 | 1318 | 4.6 | 4.4; 1.20 | ulaşılmadı | mb 1005, Ms 111, ML 101 |
| 1990–1997 | 3.5 | 4855 | 3.7 | 3.5; 1.07 | 3.5; 1.07 | Md 2254, mb 1354, ML 712 |
| 1998– | 3.0 | 80929 | 3.2 | 3.0; 1.03 | 3.0; 1.03 | ML 39033, Md 32997, mb 6908 |

Okuma sınırı: katalog sorgu eşiğinde kesildiği için kestirim eşiğin altına inemez. Anlamlı bulgu yalnızca kestirimin eşiğin **üstünde** çıkmasıdır. Büyüklükler karışık türdedir (Ms, mb, Md, ML); kestirimler homojen bir ölçeğe ait değildir.

Bağımsız ikinci kanıt, raporun Tablo 8bg'si (ISC-GEM prototip kataloğu, GK74 sonrası, bitiş 2021-12-31, homojen Mw):
- M ≥ 6.0 → 1904'ten itibaren tam (K1 ve Stepp uyumlu).
- M 5.5–6.0 → kabul edilen başlangıç **1970** (K1 belirleyici; 1960'larda ISC-GEM kapsaması %82).
- M 5.0–5.5 → 1979 (Stepp).
- M < 5.0 sınıfları → Stepp başlangıçları referans süresine göre 1965–2002 arasında değişiyor; bağımsız doğrulama olmadığı için hazır basamak kurulmamış.

#### Soru 1. Eşiklerin kaynakları neler?

| Eşik | Kaynak |
|---|---|
| 5.5 (1900–1965) | Kodda "Pre-WWSSN" gerekçesi; bibliyografik kaynak yok. |
| 4.5 / 4.0 / 3.5 | "ref" 4.0 / 3.0 / 2.5 değerlerine +0.5 / +1.0 / +1.0 pay. "ref" için kod yalnız "SRL 2021" der; aday Mizrahi vd. (2021) kaynak değil. **Doğrulanamadı.** |
| 3.0 (1998–) | EMSC sorgu alt sınırı olarak seçilmiş ("tablo 1.8–2.5 + 0.5"). |
| Meta verideki 5.5 / 4.5 / 3.0 | Betikte elle yazılmış üç satır; `MC` tablosuyla çelişiyor; kaynağı yok. |

#### Soru 2. Literatürden mi, katalog analizinden mi?

İkisinden de değil. Eşikler, kaynağı doğrulanamayan bir referans tabloya elle pay eklenerek seçilmiş sorgu sınırlarıdır. Katalog analizi (Stepp, MAXC, GFT) eşiklerden **sonra** ve ayrıca yapılmıştır; eşikleri belirlemek için kullanılmamıştır.

#### Soru 3. Bölgesel ve zamansal değişkenlik dikkate alınmış mı?

- **Zamansal:** kaba biçimde, beş basamakla.
- **Bölgesel:** hayır. Tek bir kutu (33–45° K, 23–48° D) kullanılıyor. Kutu deniz alanlarını ve farklı ağ kapsamasına sahip komşu ülkeleri de içeriyor; ağ yoğunluğu kutu içinde homojen değil.
- **Büyüklük türü:** dikkate alınmamış. Eşik, türü karışık `mag` alanına uygulanıyor.

#### Soru 4. Bilimsel olarak savunulabilir mi?

| Dönem | Değerlendirme |
|---|---|
| 1900–1964, Mc 5.5 | **Desteklenmiyor.** MAXC+0.2 = 5.8; ISC-GEM'e göre 5.5–6.0 sınıfı ancak 1970'ten itibaren tam. Bu dönem için savunulabilir alt sınır M ≥ 6.0'a yakın. |
| 1965–1979, Mc 4.5 | **Sınırda.** GFT %90 = 4.5, ama MAXC+0.2 = 4.7 ve %95'e ulaşılmıyor. |
| 1980–1989, Mc 4.0 | **Desteklenmiyor.** Kestirimlerin ikisi de eşiğin üstünde (GFT %90 = 4.4; MAXC+0.2 = 4.6). |
| 1990–1997, Mc 3.5 | **Veriyle tutarlı.** GFT %90 ve %95 = 3.5. |
| 1998–, Mc 3.0 | **Veriyle tutarlı.** GFT %90 ve %95 = 3.0. |

Genel sonuç: Eşikler veri indirme sınırı olarak kullanılabilir. Ancak "tamamlılık değeri" olarak sunulamazlar. 1900–1964 ve 1980–1989 eşikleri, bu eşiklerle seçilen alt kümede hesaplanan b-değerini ve oranları eksik kayıt nedeniyle saptırabilir.

## 3. Öneriler (karar kullanıcıda; bu PR hiçbirini uygulamaz)

0. **(2026-12-08 eki)** Tamlık için analizde Tablo 2 yerine bağımsız bir merdiven kullanılmalı (ör. Tablo 8bg aday merdiveni). Tablo 2 yalnız "indirme sınırı" olarak adlandırılmalı. Bu, sayı değişikliği değil bir sınıflandırma kararıdır.

1. **Kaynak:** "SRL 2021" referansının yazarı/DOI'si yazar notlarından bulunmalı. Bulunamazsa Tablo 2'deki "ref" ifadeleri "kaynağı belirsiz başlangıç değeri" olarak etiketlenmeli.
2. **Rapor metni:** Tablo 2 başlığındaki "+0.5" ifadesi, +1.0 kullanılan iki satırı da kapsayacak biçimde düzeltilmeli (ayrı PR, seismo-report).
3. **Meta veri:** `fetch_combined_catalog.py` meta verisini `MC` tablosundan üretecek biçimde düzeltilmeli; veri dosyası ancak bir sonraki üretimde değişir (ayrı PR).
4. **Eşik altı olaylar:** büyüklük türüne göre dağılımı incelenmeli (ayrı analiz).
5. **İstatistiksel merdiven:** Stepp (1972) aday merdiveninin üretime alınması ayrı bir bilimsel karardır.

## 4. Yöntem

- Kod geçmişi: `git log --follow scripts/fetch_combined_catalog.py`; ilk sürümdeki yorumlar.
- Rapor: `seismo-report/eqlive-turkey-methodology.html`, Tablo 2 ve 5. bölüm.
- Literatür: Crossref (SRL 2020–2022), web araması.
- Ampirik tablo: `eq_historical.json` üzerinde dönem başına sayım; zaman alanının ilk dört karakteri yıl olarak alındı.
