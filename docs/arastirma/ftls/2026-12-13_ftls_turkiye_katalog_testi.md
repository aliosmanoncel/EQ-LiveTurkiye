# FTLS: Türkiye kataloğunda kontrollü geriye dönük test

**Tarih:** 2026-12-13.
- **Dal:** `ftls-turkiye-test` (yerel; push edilmedi).
- **Kapsam:** test ve rapor. Ana dal, GK74, çalışan algoritmalar ve canlı sistem **değişmedi**.
- **Soru:** FTLS (Gulia vd. 2024; #101 referans uygulaması) EQ-Live'ın Türkiye kataloğunda bilimsel ve teknik olarak uygulanabilir mi?

## 1. Kısa sonuç

**Mevcut Türkiye kataloğuyla (data/eq_historical.json; EMSC 1998–2026, M ≥ 3,0, ham büyüklük) FTLS uygulanabilir değildir.**

- **Protokolle durum üretilemiyor:** 37 GCMT olayının 30'u kapsam koşullarını sağlıyor. Hiçbirinde 72 saat içinde FTLS durumu üretilemedi: 16'sı "VERİ YETERSİZ", 14'ü "BEKLENİYOR" (fay düzlemi seçilemedi).
- **Protokol dışı gevşetmeyle tek sonuç yanlış alarm:** Kutu kalınlığı 3 km'den 20 km'ye çıkarılınca yalnız 1–2 olay durum üretiyor. Bunlar KIRMIZI ya da TURUNCU, ve gerçek sonuçla karşılaştırıldığında **yanlış pozitif**.
- **Kök nedenler, bölüm 4'te ölçüldüğü gibi:**
  1. Büyük depremlerin ilk saatlerinde katalog eksik.
  2. Konum ve derinlik doğruluğu, protokolün 3 km'lik düzlem koşuluna yetmiyor.
  3. Büyüklük türleri heterojen: referans Md ağırlıklı, artçılar ML ağırlıklı.
- **Gerçek pozitif test edilemedi:** Test kümesinde GK74'e göre "öncü" olan hiçbir olay yok.

## 2. Veri ve yöntem

| Bileşen | Kaynak / ayar |
|---|---|
| Katalog | `data/eq_historical.json`: 1998–2026-09-14 arası 80 934 olay. EMSC, M ≥ 3,0, ham büyüklük. Meta Mc 1998–2026 = 3,0 |
| Ana şoklar ve fay düzlemleri | GCMT ndk (Gulia vd. 2024 yazar arşivindeki `gcmt_data.txt`): 34–43,5°K, 25–45,5°D, 1998–2023, Mw ≥ 5,95 → **37 olay**. Mw = ⅔·log₁₀M₀ − 10,7. Kendi P/T/B hesabımız GCMT dalımlarıyla en fazla 1,0° farklı |
| Yöntem | `ftls_asama1.ftls` (yazar koduyla doğrulanmış): T0 = 1998-01-01; kutu, referans, pencereler ve 12/72 saat kuralları yazar koduyla aynı |
| Zorlanan varsayım | Katalog yerel değil (EMSC). Test için `katalog_yerel=True` **zorlandı**; normalde K5 bu kataloğu "uygulanamaz" sayar |
| Gerçek sonuç (GK74) | Ana şoktan sonraki 90 gün içinde, GK74 mesafesinde daha büyük Mw (GCMT) varsa "öncü", yoksa "değil" |
| Kapsam dışı | 2024 sonrası olaylar: GCMT dosyası 2024-01-03'te bitiyor (Malatya 2024, Marmara 2025, Sındırgı 2025) |

## 3. Sonuçlar

**3.1 Protokol (kutu kalınlığı 3 km), Mc_overall = 3,2:** durum üretilen olay **0/30**.

**3.2 Duyarlılık** (`ftls_tr_duyarlilik.csv`, 18 senaryo)

| Kutu kalınlığı | Mc_overall | N_post | Durum üretilen | Sonuç |
|---|---|---|---|---|
| 3 km (protokol) | 3,0 / 3,2 / 3,5 | 300 / 150 | **0** | VERİ YETERSİZ 16, BEKLENİYOR 14 |
| 10 km | 3,0 / 3,2 / 3,5 | 300 / 150 | **0** | VERİ YETERSİZ 21, BEKLENİYOR 9 |
| 20 km | 3,0 | 300 | 2 | **KIRMIZI ×2:** Van 2011 Mw 7,16 (Δb 71,4); Elbistan 2023 Mw 7,76 (Δb 69,9) |
| 20 km | 3,2 | 300 | 1 | KIRMIZI: Van 2011 |
| 20 km | 3,5 | 150 | 1 | TURUNCU: Elbistan 2023 (Δb 97,1, kesin değil) |

N_post'u 300'den 150'ye indirmek sonucu değiştirmiyor. Belirleyici olan, 72 saatteki olay sayısı ve kutu geometrisi.

**3.3 Yanlış pozitifler:** Durum üreten iki olayın gerçek sonucu "değil": ikisinden sonra da daha büyük bir deprem olmadı. Yani durum üretildiği her durumda alarm yanlış (2/2). Örneklem çok küçük olduğundan oran genellenemez; ama yön açık.

**3.4 Tekrarlanabilirlik:** Aynı tohumla iki koşu birebir aynı sonucu verdi. Farklı önyükleme tohumuyla durumlar değişmedi; tohum yalnız güven aralığını etkiliyor. Sonuç belirleyici (deterministik); veri anlık görüntüsü `eq_historical.json` (2026-09-14).

## 4. Neden uygulanamıyor? (ölçümler)

**4.1 Erken artçı eksikliği.** Ana şok merkezine 50 km içindeki katalog olayları (M ≥ 3,0):

| Olay | 0–1 sa | 1–6 sa | 6–24 sa | 24–72 sa |
|---|---|---|---|---|
| 1999 İzmit Mw 7,61 | 4 | 14 | 13 | 16 |
| 2011 Van Mw 7,16 | 10 | 79 | 191 | 301 |
| 2020 Elazığ Mw 6,80 | 15 | 21 | 26 | 33 |
| 2020 Samos–İzmir Mw 7,02 | 26 | 72 | 95 | 74 |
| 2023 Kahramanmaraş Mw 7,82 | 9 | 41 | 46 | 50 |

Protokol, ilk saatten sonra kutuda 300 olay biriktikten sonra hesaba başlıyor. Bu katalogda en büyük diziler bile 72 saatte bu sayıya yaklaşamıyor.

**4.2 Konum doğruluğu.** Protokol, olayın fay düzlemine ≤ 3 km olmasını istiyor; GW2019 1–2 km göreli hiposantr doğruluğu şart koşuyor. EMSC derinlikleri sıklıkla 10 km'ye sabit. Bu yüzden 14 olayda ilk iki saatte iki kutu ayırt edilemedi (sayımlar 0–6).

**4.3 Büyüklük heterojenliği** (kırmızı çıkan iki vaka):

| Olay | Referans kümesi | Sonrası kümesi |
|---|---|---|
| Van 2011 | Md %85, ML %11 | ML %79, mb %12 |
| Elbistan 2023 | Md %62, ML %32 | ML %84, mb %14 |

b-positive, farklı ölçeklerdeki büyüklükleri karşılaştırıyor. Referans b'leri yüksek çıkıyor (1,30–1,48), sonrası ise ML ağırlıklı. Elbistan'da Kahramanmaraş 7,82'nin 9 saatlik artçılarını referanstan çıkarmak b_ref'i düşürmedi (1,376 → 1,457). Dolayısıyla buradaki kırmızı, referans kirlenmesinden değil, ölçek uyumsuzluğundan kaynaklanıyor.

**4.4 Test edilebilirlik.** GK74'e göre "öncü" olan olay yok. Örneğin Kahramanmaraş 7,82'yi Elbistan 7,76 izledi, ama 7,76 daha küçük ve 95,7 km uzakta (GK74 mesafesi 87,8 km). Yani gerçek pozitif oranı (duyarlılık) bu veriyle ölçülemiyor; yalnız yanlış alarm davranışı görülebiliyor.

## 5. GK74 karşılaştırması

- **GK74 pencereleri:** Yazarların tablo interpolasyonu ile depodaki uydurma formül (`decluster_gk74.gk_window`, değiştirilmeden yalnız okundu) 37 olayda karşılaştırıldı.
  - **Mesafe:** medyan fark 0,5 km, en büyük 0,9 km.
  - **Süre:** medyan fark 12,4 gün, en büyük 134,9 gün (2002/02/03 Mw 6,49: tablo 784, formül 919 gün).
  - Sonuç etiketleri iki pencereyle de aynı: 37 olayın hiçbiri "öncü" değil.
- **FTLS ile GK74:** GK74 bu kümede hiçbir olayı öncü olarak işaretlemiyor. FTLS ise protokolde hiç durum üretmiyor; gevşetilmiş geometride yalnız yanlış alarm üretiyor. Bu veriyle FTLS, GK74'e göre ek bir bilgi sağlamıyor.

## 6. FTLS'nin Türkiye'de uygulanabilir olması için gerekenler

1. **Yerel ve homojen katalog:** AFAD ya da KOERI kaynaklı, tek büyüklük türü (ya da belgelenmiş dönüşüm) ve düşük Mc (yazarlar M ≥ 1,0 civarı kullanıyor). Türkiye için T0 ve Mc kaynak araştırmasıyla belirlenmeli; mevcut statik AFAD dosyası yalnız kısa pencereleri kapsıyor.
2. **Yeniden konumlandırılmış hiposantrlar:** 3 km düzlem koşulunu karşılayacak derinlik doğruluğu.
3. **Ana şok sonrası ilk saatlerin tamlığı:** ağ yoğunluğu ve kayıt gecikmesi.
4. **Test kümesi:** öncü örnekleri de içeren Türkiye ve komşu dizileri, prospektif test.

**Öneri:** #101 araştırma referansı olarak kalsın; EQ-Live'a entegrasyon önerilmez. Bir sonraki adım, yerel katalog edinimi ve aynı testin o katalogla tekrarlanması (ayrı karar).

## 7. Dosyalar

- `scripts/ftls/turkiye/turkiye_test.py`: test betiği
- `scripts/ftls/turkiye/gcmt_turkiye_1998_2023.csv`: 37 GCMT olayı
- `docs/arastirma/ftls/veri/ftls_tr_mc32.csv`, `ftls_tr_duyarlilik.csv`

## 8. Kaynaklar

- Gulia vd. (2024), *SRL* 95(6), doi:10.1785/0220240163; yazar kodu ve GCMT dosyası: ftls-analysis.netlify.app
- Gulia & Wiemer (2019), *Nature* 574, 193–199, doi:10.1038/s41586-019-1606-4 (1–2 km konum doğruluğu şartı)
- Gardner & Knopoff (1974), *BSSA* 64(5), doi:10.1785/BSSA0640051363
- Global CMT kataloğu (Ekström vd. 2012; Dziewonski vd. 1981)
