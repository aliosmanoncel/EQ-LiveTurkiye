<!-- Bu dosya koeri_karsilastirma.py tarafından üretilir; elle düzenlemeyin. -->
# Malatya: kayma KOERI konumlarında da var mı?

[RAPOR.md](RAPOR.md) içindeki açık maddenin sınanması. EMSC ve AFAD konumları büyük ölçüde aynı olduğundan, kuzeye kayma KOERI'nin ayrı konum çözümleriyle yeniden ölçüldü.

## Sonuç

| Test | Ölçüt | Bulgu (M ≥ 1, `Sm` hariç) | Karşılandı mı? |
| --- | --- | --- | --- |
| 1. Kayma KOERI'de var mı? | Medyanın küme GA95'i sıfırın üstünde | +4,8 km (+3,2 … +6,4); 1651 olay | Evet |
| 2. Ağ farkı kaymayı açıklar mı? | EMSC − KOERI farkının GA95'i ±2 km içindeyse **açıklamaz** | medyan −0,14 km (−0,26 … +0,01); ortalama −0,11 km (−0,48 … +0,29); 1439 ortak olay | Evet: açıklamaz |

Aynı dönemde EMSC medyanı +4,5 km'dir (+3,5 … +5,6). Bulgu, kaymanın tek bir ağın konum çözümünden kaynaklanmadığını destekler. Ortak istasyonlardan gelen yanlılığı ve fay geometrisi hatasını **dışlamaz**.

## Katalog notu: neden EMSC, neden KOERI?

**Bölgesel omurga EMSC'dir.** Ege Yayı ve Doğu Akdeniz gibi tektonik kuşaklar siyasi sınırları aşar. EMSC farklı ağların verisini tek bir bölgesel katalogda birleştirir [1]; böylece ulusal katalogları elle birleştirmenin yol açabileceği yinelenen olay, büyüklük ölçeği ve tamlık (Mc) süreksizliklerinin azalması beklenir (bu çalışmada sınanmadı). Tek ulusal kataloğun sınırına örnek: Öncel ve Wilson (2004), 23–31°D / 33–43°K alanında KOERI kataloğunu kullanmış; olay sayısı özellikle Doğu Akdeniz'de bazı zonlarda yetmediği için zonlar birleştirilmiştir [2].

**EMSC bağımsız bir konum referansı değildir.** EMSC istasyon işletmez; yalnız belirgin iyileşme beklediği olayları yeniden konumlandırır [1]. EMSC'nin verdiği orana göre konumların %88'i değiştirilmeden yayımlanır (dönem ve bölge belirtilmemiş) [3]. Bu çalışmanın dört bölgesinde, ortak pencerede EMSC konumlarının %80–93'ü AFAD ile aynıdır (< 0,1 km; [RAPOR.md](RAPOR.md), Tablo 5). Büyüklükler de tümüyle türdeş değildir: yalnız yerel ağın bildirdiği küçük olaylarda o ağın büyüklüğü korunur [1].

**Çapraz kontrol buna göre seçilir:**

| Katalog | EMSC'ye göre konumu | Yerel kayma sınamasında rolü |
| --- | --- | --- |
| KOERI | Ayrı çözüm: ortak olaylarda aynı konum %1, fark medyanı 2,5 km | Çapraz kontrol. İstasyonların ne ölçüde ortak olduğu incelenmedi |
| AFAD | Konumların çoğu aynı (%80–93) | EMSC'den bağımsız **sayılmaz**; aktarımı ve revizyonları denetlemek için |

Kaynaklar: [1] Bossu, Haslinger ve Hébert (2024), *Seismica* 3(1), [doi:10.26443/seismica.v3i1.981](https://doi.org/10.26443/seismica.v3i1.981). [2] Öncel ve Wilson (2004), *J. Geophys. Res.* 109, B11306, [doi:10.1029/2004JB003101](https://doi.org/10.1029/2004JB003101). [3] Bossu ve ark. (EMSC), [CTBTO etkinliğinde sunulan poster P5.1-243](https://conferences.ctbto.org/event/30/contributions/6123/attachments/2852/5473/P5.1-243_Bossu.pdf).

## Veri

- **KOERI:** B.Ü. KRDAE Bölgesel Deprem-Tsunami İzleme ve Değerlendirme Merkezi, [Deprem Sorgulama Sistemi](http://www.koeri.boun.edu.tr/sismo/zeqdb/). Dairesel arama: 38.355 / 38.309, 50 km, M 1,0–9,0, derinlik 0–500 km, 2025-12-22 – 2026-12-22, tür "Hepsi"; 2026-12-23'te indirildi. 1836 olay: 1789 deprem (`Ke`), 47 olası patlatma (`Sm`).
- **Dönem:** Arama 22 Aralık 2026'ya kadar yapıldı, ancak katalog **2026-09-30'da bitiyor**. EMSC aynı aralığa kısıtlandı.
- **İlksel veri:** KOERI, Şubat 2023'ten sonraki kayıtları "ilksel sonuç" olarak tanımlar; sonradan değişebilirler.
- **Ham liste depoda yoktur.** Kaynak gösterilerek kullanılabilir, ticari kullanım yazılı izin gerektirir. Burada yalnız özet tablolar vardır. Kullanılan dosyanın SHA-256 başı: `98943f962f2f73c3`.
- **EMSC:** depodaki dondurulmuş anlık görüntü.

## Yöntem

- **Ölçülen:** Doğu Anadolu ve Kale faylarına işaretli dik uzaklık (+ = kuzey). Seçim RAPOR.md ile aynı: R ≤ 50 km, |d| ≤ 30 km.
- **`Sm` filtresi:** Ana testte KOERI'nin `Sm` kayıtları çıkarıldı. EMSC'den yalnız bir `Sm` kaydıyla eşleşen olaylar (40) çıkarılabildi; eşleşmeyen EMSC olaylarında patlatma ayrımı yapılamaz.
- **Bire bir eşleştirme:** |Δt| ≤ 10 s ve uzaklık ≤ 30 km olan çiftler, sınırlara oranlanmış birleşik süre–uzaklık farkına göre küçükten büyüğe sıralanır; her olay en çok bir çiftte kullanılır. Birden çok adayı olduğu için elenen çift: 0. KOERI depremlerinin %88'i (1525/1741) eşleşti.
- **Küme önyüklemesi:** Olaylar değil kümeler yinelemeli çekilir (2000 tekrar, tohum 20261223). Küme: iki olay ≤ 5 km ve ≤ 3 gün ise bağlı (tek bağlantı). Test 2'de kümeler KOERI konumlarıyla kurulur.
- **Etkin küme sayısı:** N² / Σnᵢ² (nᵢ: i. kümenin olay sayısı). Ana testte 752 kümenin etkin sayısı 117'dir.
- **Ölçütler ne zaman kondu?** Ölçütler ve ±2 km eşiği tam liste incelenmeden önce sabitlendi. Ancak öncesinde aynı kataloğun son 58 kaydıyla (21–30 Eylül) bir ön eşleştirme görülmüştü; bu nedenle test tam anlamıyla kör değildir. Planda Test 2'nin medyanla mı ortalamayla mı yapılacağı yazılmamıştı; **ikisi de raporlandı**, karar aynıdır.

## 1. Faya işaretli uzaklık

| Katalog | Sm | M ≥ | Olay | Küme | Etkin küme | En büyük küme (%) | Medyan (km) | Küme GA95 (km) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KOERI | hariç | 1.0 | 1651 | 752 | 117 | 5.6 | +4.8 | +3.2 … +6.4 |
| KOERI | hariç | 1.5 | 974 | 516 | 110 | 7.2 | +4.6 | +3.0 … +6.1 |
| KOERI | hariç | 2.0 | 337 | 234 | 78 | 8.9 | +4.4 | +1.2 … +6.0 |
| KOERI | dahil | 1.0 | 1698 | 777 | 122 | 5.5 | +4.9 | +3.5 … +6.5 |
| KOERI | dahil | 1.5 | 982 | 523 | 112 | 7.1 | +4.7 | +3.0 … +6.1 |
| KOERI | dahil | 2.0 | 337 | 234 | 78 | 8.9 | +4.4 | +1.2 … +6.0 |
| EMSC | eşleşenler hariç | 1.0 | 2300 | 763 | 86 | 6.4 | +4.5 | +3.5 … +5.6 |

Veri: [`koeri1_kayma.csv`](koeri1_kayma.csv)

`Sm` kayıtlarının kendi medyanı +9,9 km'dir: kuzeyde toplanırlar, ama sayıları az olduğundan kaymayı onlar üretmez.

## 2. EMSC − KOERI farkı (ortak olaylar)

| Eşleştirme (km) | Sm | M ≥ | Ortak olay | Küme | Medyan fark (km) | Medyan GA95 (km) | Ortalama fark (km) | Ortalama GA95 (km) | Konum farkı medyan (km) | Konum farkı P90 (km) | Aynı konum (%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 30 | hariç | 1.0 | 1439 | 688 | -0.14 | -0.26 … +0.01 | -0.11 | -0.48 … +0.29 | 2.5 | 6.7 | 1.3 |
| 30 | hariç | 1.5 | 889 | 495 | -0.15 | -0.27 … +0.00 | -0.11 | -0.59 … +0.41 | 2.2 | 5.7 | 1.9 |
| 30 | hariç | 2.0 | 323 | 228 | -0.14 | -0.32 … +0.00 | -0.01 | -0.67 … +0.64 | 1.7 | 4.3 | 4.0 |
| 30 | dahil | 1.0 | 1479 | 712 | -0.13 | -0.26 … +0.02 | -0.16 | -0.53 … +0.22 | 2.6 | 7.0 | 1.2 |
| 30 | dahil | 1.5 | 895 | 500 | -0.15 | -0.26 … +0.00 | -0.13 | -0.60 … +0.38 | 2.3 | 5.7 | 1.9 |
| 30 | dahil | 2.0 | 323 | 228 | -0.14 | -0.32 … +0.00 | -0.01 | -0.67 … +0.64 | 1.7 | 4.3 | 4.0 |
| 20 | hariç | 1.0 | 1434 | 684 | -0.13 | -0.26 … +0.01 | -0.10 | -0.48 … +0.28 | 2.5 | 6.6 | 1.3 |
| 20 | hariç | 1.5 | 888 | 494 | -0.15 | -0.26 … +0.00 | -0.10 | -0.62 … +0.41 | 2.2 | 5.7 | 1.9 |
| 20 | hariç | 2.0 | 323 | 228 | -0.14 | -0.32 … +0.00 | -0.01 | -0.67 … +0.64 | 1.7 | 4.3 | 4.0 |
| 20 | dahil | 1.0 | 1474 | 708 | -0.12 | -0.25 … +0.02 | -0.15 | -0.52 … +0.23 | 2.5 | 6.8 | 1.2 |
| 20 | dahil | 1.5 | 894 | 499 | -0.15 | -0.27 … +0.00 | -0.12 | -0.61 … +0.41 | 2.3 | 5.7 | 1.9 |
| 20 | dahil | 2.0 | 323 | 228 | -0.14 | -0.32 … +0.00 | -0.01 | -0.67 … +0.64 | 1.7 | 4.3 | 4.0 |
| 10 | hariç | 1.0 | 1390 | 658 | -0.13 | -0.25 … +0.02 | -0.09 | -0.46 … +0.30 | 2.4 | 5.9 | 1.3 |
| 10 | hariç | 1.5 | 871 | 484 | -0.15 | -0.26 … +0.00 | -0.07 | -0.58 … +0.42 | 2.2 | 5.3 | 2.0 |
| 10 | hariç | 2.0 | 321 | 227 | -0.14 | -0.30 … +0.00 | +0.01 | -0.63 … +0.65 | 1.7 | 4.2 | 4.0 |
| 10 | dahil | 1.0 | 1428 | 680 | -0.12 | -0.25 … +0.02 | -0.12 | -0.49 … +0.26 | 2.4 | 6.0 | 1.3 |
| 10 | dahil | 1.5 | 877 | 489 | -0.15 | -0.26 … +0.00 | -0.09 | -0.60 … +0.42 | 2.2 | 5.4 | 1.9 |
| 10 | dahil | 2.0 | 321 | 227 | -0.14 | -0.30 … +0.00 | +0.01 | -0.63 … +0.65 | 1.7 | 4.2 | 4.0 |

Veri: [`koeri2_ag_farki.csv`](koeri2_ag_farki.csv)

**Duyarlılık:** 10, 20 ve 30 km eşleştirme sonuçları birbirini tutar. 18 birleşimin tümünde, hem medyan hem ortalama için GA95 sınırları ±0,7 km içindedir. Bu birleşimler aynı olayları paylaşır; bağımsız testler sayılmaz.

## Sınırlar

- **Ortak istasyonlar:** KOERI'nin konum çözümü ayrıdır, ama kullandığı istasyon ve fazların AFAD/EMSC ile ne ölçüde ortak olduğu incelenmedi.
- **Fay geometrisi:** İki katalog da aynı fay çizgisine göre ölçülür. Fay izindeki hata veya fay eğimi bu testle sınanamaz.
- **Konum kalitesi:** Listede konum hatası, RMS ve azimut boşluğu yoktur; kaliteye göre süzme yapılamadı.
- **Kümelenme:** Olaylar az sayıda büyük kümede yoğunlaşır; aralıklar özellikle M ≥ 2'de geniştir. Tek küme tanımı kullanıldı.
- **Kapsam:** Yalnız Malatya sınandı; sonuç öteki bölgelere taşınamaz. AFAD ham arşivi KOERI döneminden sonra başladığı için AFAD–KOERI karşılaştırması yapılmadı.

## Yeniden üretme

1. Yukarıdaki aramayı KOERI sayfasında yapıp "Listeyi indir" ile txt dosyasını depo **dışına** kaydedin.
2. `python analysis/2026-12-23_asimetri_pca/koeri_karsilastirma.py <dosya> --dogrula`

KOERI kataloğu güncellerse SHA-256 ve sayılar değişebilir; betik farklı dosyada uyarı verir.
