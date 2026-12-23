# İzleme Aşama 4 — veri katmanı tasarımı (kaynaklar, önbellek, yedek kaynak, arayüz)

**Durum:** §9 kararları işlendi (2026-12-23) · **Tarih:** 2026-12-23 · **Kapsam:** `?izle=1` izleme katmanı ve fay koridoru presetleri
**Dayanak ölçümler:** `analysis/2026-12-23_asama2d_fay_uzakligi/` (AFAD 17 gün, EMSC 1 yıl, aynı pencerede AFAD–EMSC)

## 0. Amaç

EQ Live'da her kullanıcı aynı bölge için farklı kaynakları (AFAD, EMSC, ileride USGS) **yan yana ve ayrı ayrı** görebilmeli; bir kaynak düştüğünde katman sessizce başka bir kataloğa geçmemeli ve iki kataloğun istatistiği hiçbir koşulda karışmamalı. Bu belge Aşama 3 (istatistik paneli) üzerine kurulacak veri katmanının kurallarını ve kabul kriterlerini tanımlar; kod içermez.

Değişmeyen ilkeler:

| # | İlke | Kaynağı |
|---|---|---|
| İ1 | Kaynaklar birleştirilmez; her olay tek bir kataloğa aittir. | `docs/ARSIV.md` kural 1 |
| İ2 | IZLEME bloğu tarayıcı deposu kullanmaz; önbellek yalnız bellekte ya da depodaki (GitHub Actions) dosyalardadır. | #202 |
| İ3 | IZLEME bloğu `regionLayer`, `regionEvents`, `regionSource` değişkenlerine yazmaz. | test_izleme statik denetimi |
| İ4 | Referans katman hiçbir zaman kaynak değiştirmez. | bu belge |

## 1. Mevcut durum (2026-12-23)

| Bileşen | Kaynak ve yol | Güncelleme | Kapsam |
|---|---|---|---|
| Canlı katman | EMSC FDSN, tarayıcıdan doğrudan; EMSC canlı akışı | 5 dk; hata: 4 sn sessiz + 30 sn uyarılı deneme | son 90 gün, M ≥ 1,0, `LIMIT` 10.000 |
| Referans katman | Bölge Analizi, EMSC FDSN, preset `rpoly` | oturum açılışında bir kez | sabit 2025-12-22 – 2026-12-22 |
| AFAD hazır dosyalar | `data/eq_{hour,daily,week,month}_afad.json` (`eq-update.yml`) | saatlik (:17) | 1 sa ve 24 sa M ≥ 1,0; 168 sa **M ≥ 1,5**; 720 sa **M ≥ 2,5** |
| EMSC hazır dosyalar | `data/eq_*.json`, `data/eq_annual_tr.json` (`p30-katalog.yml`) | saatlik / günlük | Türkiye geneli |
| Ham arşiv | `data/arsiv/{afad,emsc}/ham/YYYY/*.jsonl` (`arsiv-gunluk.yml`) | günlük 03:17 UTC | AFAD 2026-12-05'ten, tüm M, yalnız sona ekleme |

Ölçülmüş kısıtlar:

- AFAD `apiv2` yaklaşık 11 günden eski kayıt döndürmüyor (`docs/ARSIV.md`); AFAD'ın uzun pencereli tek kaynağı bizim arşivimizdir.
- EMSC'ye tarayıcıdan ilk bağlantı tekrarlı biçimde ağ hatasıyla düşüyor (PR #207); hızlı yeniden deneme bunu çözüyor.
- Aynı pencerede (2026-12-05 – 2026-12-22, merkezden ≤ 50 km) EMSC, M ≥ 1,0'da AFAD'a göre Muradiye'de %14,5, Malatya'da %6,0 eksik; Sındırgı'da ortak eşiğin üstünde %13,8 **fazla**. Mc farkı bölgeye göre −0,1 ile +0,4 arasında (`afad_emsc_ayni_pencere.csv`). Kaynak farkı tek bir yönde ve sabit değildir; uyarılar bölge başına hesaplanmalıdır.

## 2. Kaynak rolleri

| Rol | Kaynak | Değişebilir mi | Gerekçe |
|---|---|---|---|
| Referans | EMSC, preset penceresi | Hayır (İ4) | Tekrarlanabilir; 4 presette olay sayısı birebir doğrulandı (525 / 6.105 / 2.564 → 3.549 / 786). |
| Canlı | EMSC FDSN + canlı akış | Evet, yalnız §4 kuralıyla | Gecikmesi en düşük, Türkiye dışı da kapsar. |
| Yedek | AFAD: ham arşiv + `eq_daily_afad.json` | — | Tarayıcıdan AFAD API'ye doğrudan erişim yok; hazır dosyalar kullanılır. |
| Karşılaştırma | AFAD arşivi ↔ EMSC arşivi, aynı pencere | — | Kaynak farkını kullanıcıya sayıyla göstermek için (§5). |

AFAD arşivi 90 günü 2027-03-05 civarında, 1 yılı 2027-12-05 civarında dolduracak. Karar (§9-3): arşiv 1 yılı doldurunca (≈ 2027-12) referans katmanı AFAD ve EMSC'yi **yan yana, ayrı hesaplanmış** olarak sunar; kaynaklar birleştirilmez (İ1). Canlı pencerede AFAD'ın eş kaynak olması §9-1 kararıyla şimdilik kapsam dışıdır.

## 3. Önbellek

### 3.1 Depoda (GitHub Actions)

| Dosya | İçerik | Üretim | Geçerlilik |
|---|---|---|---|
| `data/izleme/referans/<preset>.json` | Bölge Analizi'nin presetteki sorgusuyla (birebir aynı URL) alınan EMSC FDSN **metin yanıtının satırları, değiştirilmeden** (karar 2026-12-23: tarayıcı dosyayı canlı yanıtla aynı ayrıştırıcıdan, `parseEMSCText`, geçirir; ayrıştırılmış alan saklanmaz) | **Bir kez** üretilir, dondurulur (`scripts/izleme_referans.py --uret`, inceleme PR'ıyla gelir); tek sorgu, sınıra ulaşırsa üretim durur | Pencere sabit olduğundan süresiz. Haftalık doğrulama iş akışı aynı sorguyu tekrarlar; sayı ya da özet farklıysa **rapor üretir, dosyanın üzerine yazmaz**. Revizyonlar çeyreklik tek PR ile toplu işlenir (§9-2); yalnız kritik fark ayrı PR gerektirir (§3.2). |
| `data/izleme/kaynak_karsilastirma.json` | Preset başına, arşivin örtüşen penceresinde AFAD ve EMSC: N(M ≥ 1,0), Mc, ortak eşik, eşik üstü N, eksik yüzdesi, pencere | Günlük, `arsiv-gunluk.yml`'den sonra (ör. 04:53 UTC) | 36 saat |

Her dosyada `uretim` (UTC), `sorgu` (URL, pencere, parça sayısı), `satir_sayisi`, `poligon_ici`, `sha256` (`'\n'.join(satirlar)` UTF-8 özeti) ve `sinirda` alanları bulunur. `--dogrula` ham metin SHA-256'sını ve poligon içi sayıyı dosyadaki ve yeni değer olarak birlikte raporlar.

Referans dosyası tarayıcıya yüklenince sayı ve `sha256` presetteki `_olay_sayisi` ile karşılaştırılır (bugünkü "Yüklenen … ✓ / ⚠" satırı). Dosya yoksa ya da bozuksa bugünkü canlı FDSN sorgusuna düşülür ve bu durum satırda yazılır.

### 3.2 Kritik fark (ayrı PR gerektiren durumlar)

Haftalık doğrulama raporunda aşağıdakilerden biri görülürse çeyreklik güncelleme beklenmez. Eşikler öneridir; ilk çeyreklik güncellemede gözden geçirilir.

- Preset penceresindeki poligon içi olay sayısı dondurulmuş dosyaya göre %1'den fazla değişmiş.
- Dondurulmuş dosyadaki M ≥ 4,0 bir olay EMSC'den kalkmış ya da büyüklüğü 0,3'ten, konumu 10 km'den fazla değişmiş.
- Doğrulama sorgusunda bir parça sınıra ulaşmış (`sinirda`).

### 3.3 Tarayıcıda (yalnız bellek, İ2)

| Veri | Tutulma | Bayat sayılma eşiği |
|---|---|---|
| Canlı EMSC olayları | oturum boyunca `Map` (bugünkü gibi) | son başarılı sorgu > 15 dk önce |
| AFAD yedek dosyaları | yedek modunda 5 dk'da bir yeniden okunur (`cache: 'no-cache'`) | `generated` > 2 sa önce |
| Kaynak karşılaştırma dosyası | oturum açılışında bir kez | `uretim` > 36 sa önce |

## 4. Yedek kaynağa geçiş (yalnız canlı katman)

### 4.1 Durumlar

| Durum | Giriş koşulu | Çıkış koşulu |
|---|---|---|
| `EMSC` | Başarılı EMSC sorgusu | Bir döngüde ilk sorgu + 4 sn hızlı deneme + 30 sn deneme **üçü de** başarısız → `AFAD_YEDEK` |
| `AFAD_YEDEK` | Yukarıdaki koşul | Her 5 dk'lık döngüde **önce EMSC denenir**; başarılıysa → `EMSC`. AFAD dosyaları da okunamazsa → `VERI_YOK` |
| `VERI_YOK` | EMSC ve AFAD dosyaları okunamıyor | Herhangi bir kaynaktan başarılı okuma |

Geçiş ve geri dönüş kullanıcı onayı beklemez. Her ikisi de panelde zaman damgasıyla yazılır ve bir oturumda en çok bir kez kısa bildirim gösterilir.

### 4.2 AFAD yedeğinin gerçek kapsamı

Yedek küme şunlardan oluşur:

- ham arşivin `max(pencere başı, 2026-12-05)` ile dünün sonu arasındaki günleri (tüm M),
- `eq_daily_afad.json` (son 24 sa, M ≥ 1,0).

Bu kümede M ≥ 1,0 süzgeci uygulanır. `eq_week_afad.json` **kullanılmaz**, çünkü M ≥ 1,5 alt sınırı Mc tahminini bozar. Panel, istenen pencere ile gerçekte kapsanan pencereyi ayrı ayrı yazar (ör. "istenen 90 gün, AFAD'da kapsanan 18 gün").

### 4.3 İstatistiklerin katalogları karıştırmaması (kullanıcının 1. koşulu)

Seçilen kural: **dondur ve ayrı hesapla**.

1. `AFAD_YEDEK`e geçildiği anda son EMSC istatistikleri (N, Mc, b, %95 aralık) dondurulur, soluk gösterilir ve "EMSC · son başarılı sorgu HH:MM UTC" etiketi alır. Bu değerler AFAD olaylarıyla güncellenmez.
2. AFAD istatistikleri yalnız AFAD yedek kümesinden, AFAD'ın kendi Mc'siyle hesaplanır ve "AFAD (yedek) · EMSC ile doğrudan karşılaştırılamaz" etiketi alır.
3. Aynı pencerede iki kataloğun olayları **tek bir kümede hiçbir zaman** bulunmaz. Mc, b, oran ve N hesapları tek kaynaklı küme üzerinde çalışır; fonksiyon girişinde kaynak birliği denetlenir, karışık kümede hesap yapılmaz ve hata yazılır.
4. Geçişi kesen karşılaştırmalar (ör. "son 24 sa, önceki haftaya göre" oran değişimi) yedek modunda **hesaplanmaz**; kaynak değişimi oran değişimi gibi görünebilir.
5. EMSC'ye dönülünce AFAD olayları haritadan tamamen kaldırılır, AFAD istatistikleri silinir ve EMSC istatistikleri tam pencereyle yeniden hesaplanır. Kaynaklar arası olay eşleştirmesi (yinelenen ayıklama) yapılmaz.
6. Referans katman ve onun istatistikleri bu süreçten hiç etkilenmez (İ4).

Karar gerekçesi: yeniden hesaplanan AFAD Mc'si EMSC'ninkiyle aynı satırda gösterilseydi, Muradiye'deki gibi 0,3'lük kaynak farkı gerçek bir tamlık değişimi gibi okunurdu.

## 5. Kaynakların kullanıcıya karşılaştırmalı gösterimi

Vaka kutusunda "Ayrıntı ve uyarılar" altında bir **Kaynaklar** bölümü yer alır. Bölümde, `kaynak_karsilastirma.json`'dan, arşivin örtüşen penceresi için şu tablo gösterilir:

| | AFAD | EMSC |
|---|---|---|
| Olay (M ≥ 1,0) | 491 | 420 (−%14,5) |
| Mc | 1,5 | 1,8 |
| Ortak eşik üstü (M ≥ 1,8) | 156 | 143 (−%8,3) |

(Örnek değerler: Muradiye, 2026-12-05 – 2026-12-22.)

- Pencere ve üretim zamanı tablonun altında yazılır.
- Haritada hangi kaynağın çizildiği anahtar satırında görünür. Canlı katmanın kaynağı elle değiştirilemez (§9-1): AFAD yalnız yedek modunda (§4) ve bu tabloda görünür. Karar, arşiv 90 günlük pencereyi doldurduğunda (≈ 2027-03-05) yeniden değerlendirilir.
- USGS bölgesel küçük depremlerde eksik olduğundan bu tabloya M ≥ 2,5 için ayrı bir satır olarak eklenebilir. Bu Aşama 4'ün kapsamı dışındadır.

## 6. Arayüz uyarıları

Uyarıların hepsi bölge başına hesaplanır. Bir uyarı yalnız koşulu sağlanırsa gösterilir; sayılar dosyadan gelir, metne gömülmez.

| # | Koşul | Türkçe | English |
|---|---|---|---|
| U1 | Örtüşen pencerede N_AFAD(M ≥ 1,0) ≥ 100 ve \|eksik\| ≥ %5 | "EMSC bu bölgede son {g} günde AFAD'a göre M ≥ 1,0 olayların %{x}'ini içermiyor." (fazlaysa: "…%{x} daha fazla olay içeriyor.") | "In this region EMSC has {x}% fewer (more) M ≥ 1.0 events than AFAD over the last {g} days." |
| U2 | Her iki kaynakta Mc hesaplanabilir (N ≥ 50) ve \|ΔMc\| ≥ 0,2 | "Tamlık büyüklüğü kaynağa göre farklı: EMSC Mc {a}, AFAD Mc {b}." | "Completeness differs by source: EMSC Mc {a}, AFAD Mc {b}." |
| U3 | Koridor kapsaması < %90 (EMSC 1 yıl, merkezden ≤ 50 km, faya ≤ 30 km) | "Koridor son 1 yılın olaylarının %{x}'ini kapsıyor." | "The corridor contains {x}% of the past year's events." |
| U4 | §7 K2 asimetri kapısı | "Olaylar {n} çeyrekte de fay izinin {kuzeyinde} yoğunlaşıyor (medyan {m} km)." | "In {n} quarters events are concentrated {north} of the fault trace (median {m} km)." |
| U5 | Durum `AFAD_YEDEK` | "EMSC'ye ulaşılamadı; canlı katman AFAD'dan (yedek) gösteriliyor. İstatistikler ayrı hesaplanır; EMSC değerleri {saat} itibarıyla dondu." | "EMSC unreachable; the live layer is shown from AFAD (fallback). Statistics are computed separately; EMSC values frozen as of {time}." |
| U6 | Bir veri dosyası §3.3 eşiğinden bayat | "{kaynak} verisi {süre} önce güncellendi." | "{source} data last updated {age} ago." |
| U7 | Bir sorgu ya da parça sınıra ulaştı (`sinirda`) | "Sorgu {L} olay sınırına ulaştı; katalog eksik olabilir." | "The query hit the {L}-event limit; the catalogue may be incomplete." |

## 7. Kabul kriterleri

| # | Kriter | Doğrulama |
|---|---|---|
| **K1** | **Yedek kaynağa geçişte katalog karışmaz.** (a) Mc, b, N fonksiyonlarına giren her kümede tüm olayların kaynağı aynıdır. (b) Geçiş anında dondurulan EMSC değerleri, yedek mod boyunca bit düzeyinde değişmez. (c) EMSC'ye dönüşten sonra haritada AFAD kaynaklı olay sayısı 0'dır. (d) Geçişi kesen oran karşılaştırmaları yedek modunda üretilmez. (e) Referans katmanın sayısı ve istatistikleri geçişten önce ve sonra aynıdır. | `test_izleme.js`'e sahte `fetch` ile senaryo: EMSC 3 kez düşer → AFAD → EMSC döner. Her adımda (a)–(e) denetlenir. Karışık küme verilince hesap fonksiyonunun hata döndürdüğü ayrıca test edilir. |
| **K2** | **Asimetri notu yalnız kararlıysa gösterilir.** Üç koşul birlikte aranır: (a) EMSC 1 yıl, merkezden ≤ 50 km, faya ≤ 30 km örnekleminde medyan işaretli uzaklığın %95 bootstrap aralığı sıfırı dışlar. (b) N ≥ 20 olan çeyreklerin en az 3'ünde medyan aynı işaretlidir ve çeyreğin %95 aralığı sıfırı dışlar. (c) Bu çeyreklerin aralıkları genel %95 aralıkla örtüşür (zamansal durağanlık). | Python referans uygulaması ile tarayıcı/üretim betiği aynı sonucu verir (`analysis/2026-12-23_asama2d_fay_uzakligi/emsc1y_asimetri_kapisi.csv`). 2026-12-23 verisiyle beklenen: **yalnız Malatya** geçer. Muradiye (b)'de kalır: 3 çeyrek güneyde, dizi kuzeyde. Sındırgı ve Muğla (c)'de kalır: medyan zamanla kayıyor. |
| K3 | Referans dosyası yüklenince sayı ve `sha256` presetle tutar; tutmazsa ⚠ ve neden yazılır. | 4 preset için test; bozuk dosyayla olumsuz test. |
| K4 | Yedek modda panel istenen ve gerçekte kapsanan pencereyi ayrı yazar; `eq_week_afad.json` kullanılmaz. | Statik denetim + sahte dosyalarla test. |
| K5 | U1–U7 yalnız koşulları sağlanınca görünür; Türkçe ve İngilizce metinlerdeki sayılar aynıdır. | `test_dil.js` genişletilir. |
| K6 | İ2 ve İ3 korunur. | Mevcut statik denetimler. |

K2 hakkında not: Bu kuralın ilk hâli (yalnız (a) ve (b)) Sındırgı ve Muğla'yı da geçiriyordu. Bu iki bölgede medyan çeyrekten çeyreğe belirgin biçimde kayıyor: Sındırgı −4,7 → −0,9 km, Muğla +1,6 → +12,5 km. Durağanlık koşulu (c) bu yüzden eklendi.

## 8. Uygulama sırası (her biri ayrı, küçük PR)

1. **4a:** referans dosyası üretimi ve haftalık doğrulama iş akışı; tarayıcıda dosyadan yükleme ve FDSN'e düşme (K3).
2. **4b:** `kaynak_karsilastirma.json` üretimi ve vaka kutusundaki Kaynaklar bölümü (§5, U1, U2).
3. **4c:** yedek durum makinesi ve dondur/ayrı hesap kuralı (§4, U5, U6, K1, K4).
4. **4d:** asimetri kapısı ve U3/U4'ün hesaplanmış değerlerle gösterimi (K2); presetlerdeki elle yazılmış notlar bu hesaplanan nota bağlanır.

Aşama 3 (istatistik paneli, `katman` sütunlu CSV, Mc/b/N kapıları) 4c'den önce bitmelidir; K1 o panelin hesap fonksiyonlarını sınar.

## 9. Kararlar (2026-12-23, Prof. Öncel)

1. **Elle AFAD'a geçiş: hayır.** AFAD şimdilik yalnız yedek kaynak ve karşılaştırma tablosunda görünür. Gerekçe: arşiv 90 günlük canlı pencereyi ancak ≈ 2027-03-05'te doldurur; öncesinde kullanıcıyı eksik pencereli bir canlı katmana almak yanıltıcı olur.
2. **EMSC revizyonları: çeyreklik toplu güncelleme.** Haftalık doğrulama rapor üretmeyi sürdürür; referans dosyaları ve preset sayıları çeyrekte bir PR ile güncellenir. Yalnız §3.2'deki kritik farklar ayrı PR gerektirir.
3. **Çift kaynaklı referans: evet, ≈ 2027-12'de.** AFAD ve EMSC yan yana, ayrı hesaplanmış olarak gösterilir; birleştirilmez (İ1).
