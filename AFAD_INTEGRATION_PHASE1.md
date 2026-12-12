# AFAD Katalog Entegrasyonu — Phase 1 Gereksinimleri

**Oluşturulma:** 2026-09-13
**Durum:** ❌ HENÜZ BAŞLAMADI — yalnızca bulgu/gereksinim kaydı, kod/commit yok
**Karar:** AFAD'ı üretim butonu (örn. "AFAD 2000–2026") olarak eklemeden önce bu doküman tamamlanmalı

---

## Neden bu doküman var

AFAD'ı üçüncü bir tek-kaynaklı tarihsel katalog butonu (bkz. `EMSC 1998–2026`, `ISC 1900–1970`, `ISC 1971–1997`, `EPICA 1003–1899`, `SHARE-CET 1003–1899`) olarak eklemek gerçek veriyle test edildi (2026-09-13). Sonuç: **AFAD gerçekten değerli, redundant değil** — ama "2000–2026" gibi bir kapsam etiketini veri kanıtı olmadan koda koymamak için bu doküman önce tamamlanmalı.

**Prensip (bu projenin tüm oturum boyunca sürdürdüğü disiplin):** kaynağı olduğu gibi etiketle, kanıtsız kapsam iddia etme.

---

## Test metodolojisi (tamamlandı)

26 yıllık (2000-2026) tam tarama yerine, iki fazlı örneklem kullanıldı:

| Faz | Pencere | Amaç |
|---|---|---|
| 1 — Sakin dönem | 2024-10 (tam ay) | Rutin sismisitede AFAD/EMSC ilişkisi |
| 2 — Yoğun dönem | 2023-02-06 – 2023-02-12 (Kahramanmaraş haftası) | Kriz/artçı sekansında ilişki değişiyor mu |

Her ikisinde de aynı Türkiye bbox (34–43°K, 25–46°D) için AFAD (`apiv2/event/filter`) ve EMSC (`fdsnws/event/1/query`) çekildi, zaman (±30sn) + konum (±50km) toleransıyla eşleştirildi.

---

## Üç kritik sonuç

### 1. AFAD API'si geniş pencerelerde güvenilmez

Geniş tarih aralığı (örn. tam ay) istendiğinde **sessizce eski kayıtları düşürüyor** — hata vermiyor, sayfalama parametresi/`X-Total-Count` header'ı yok. 4 farklı pencere boyutuyla (15/20/25/31 gün) doğrulandı: hepsi aynı sabit noktada kesiliyor (`2024-10-11T17:05:22` — istenen bitiş tarihinden bağımsız).

**Gereksinim:** ≤1 günlük parçalı çekim + `eventID` ile tekilleştirme + çakışan pencerelerle çapraz doğrulama. 26 yıl için bu ~9500 parçalı isteğe kadar çıkabilir.

### 2. AFAD redundant değil — ölçülmüş katkı

| | AFAD toplam | EMSC toplam | Ortak | Yalnız AFAD | Yalnız EMSC |
|---|---:|---:|---:|---:|---:|
| Ekim 2024 (sakin) | 2.583 | 2.260 | 2.127 | 456 (%18) | 133 |
| Kahramanmaraş haftası (yoğun) | 4.324 | 1.959 | 1.466 | **2.858 (%66)** | 493 |

Eşleşen çiftlerde ortalama fark — sakin: zaman 0,3sn / konum 1,9km / derinlik 0,84km / mag 0,06. Yoğun dönemde belirgin kötüleşiyor: zaman 1,7sn / konum 8,9km / derinlik 4,2km / mag 0,18.

**Sonuç:** AFAD'ın en değerli kullanım alanı **kriz/artçı-sekans dönemleri**, rutin izleme değil.

### 3. "AFAD 2000–2026" henüz kanıtlanmış bir katalog kapsamı değil

AFAD'ın kendi resmi istatistik grafiği (deprem.afad.gov.tr/event-statistics) 2000'den başlıyor gösteriyor — ama bu, EQ-LiveTurkiye'nin 2000-2026 arasını **eksiksiz** sunabileceği anlamına gelmiyor (madde 1'deki güvenilirlik sorunu nedeniyle). 2000-2003 ayrıca çok seyrek (ağ henüz yaygınlaşmamış).

---

## Ek bulgular

- EMSC'nin FDSN text formatındaki **"Contributor"** alanı doğrudan kaynağı gösteriyor: Ekim 2024 Türkiye verisinin **%72,6'sı "AFAD"**, %7,7'si "KOERI" etiketli. EMSC'nin Türkiye kapsamı büyük ölçüde zaten AFAD/KOERI'nin kendi pick'lerinin aktarımı.
- KOERI'nin EIDA FDSN node'unda (`eida.koeri.boun.edu.tr`) **event servisi yok**, sadece `dataselect`+`station` var — `scripts/eq_fetch_turkey.py`'deki `'koeri'` kaynak seçeneği (satır 24: `'koeri': 'http://eida.koeri.boun.edu.tr/fdsnws/event/1/query'`) bu yüzden **çalışmıyor**, muhtemelen hiç uçtan uca test edilmeden yazılmış.
- KOERI'nin kendi FDSN StationXML metadata'sı ağ kuruluş tarihini resmi olarak **1971-01-01** veriyor (`Network code="KO"`) — bu tarih zaten `ISC 1900–1970` / `ISC 1971–1997` buton sınırı olarak kullanılıyor, bağımsız doğrulama sağlıyor.

---

## Sonraki aşama — Phase 1 iş listesi

- [ ] Günlük/parçalı API collector (AFAD sunucusuna saygılı rate-limit ile)
- [ ] Overlap + deduplication (`eventID` bazlı)
- [ ] Ham AFAD verisini değiştirmeden saklama (provenance)
- [ ] `src:"AFAD"` kaynak etiketi (mevcut `data/eq_historical.json` şemasındaki `src` alan mimarisiyle tutarlı)
- [ ] API çekim tarihleri ve sorgu pencerelerinin provenance kaydı (hangi gün/pencere ne zaman çekildi)
- [ ] EMSC ile otomatik eşleştirme + zaman/konum/derinlik/Mw fark raporlaması
- [ ] Eksik pencere tespit mekanizması (hangi günler henüz çekilmedi/doğrulanmadı)
- [ ] **Ancak bunlardan SONRA:** AFAD'ın gerçekte hangi başlangıç tarihinden itibaren güvenilir sunulabileceği kararı — varsayım değil, veriyle doğrulanmış bir tarih

**Bu doküman güncel kalmalı** — AFAD entegrasyonuna dönüldüğünde başlangıç noktası burasıdır. Özellikle API'nin sessiz veri kesme davranışını zamanla değişebileceği için yeniden test etmeden varsaymayın.

---

## F0 — Doğruluk düzeltmesi (2026-12-07)

Canlı veride doğrulanan sorun: `data/eq_month_afad.json` (720 sa, M≥2.5) yalnız ~11 günü içeriyordu; aynı dönemde EMSC dosyası 30 günü kapsıyordu (Türkiye kutusunda 215 olay).

- **Parçalı çekim** (`scripts/eq_fetch_turkey.py`): 24 saatten uzun pencereler ≤24 saatlik parçalarla çekilir ve `eventID` ile tekilleştirilir; kayıtların içeriği değiştirilmez. Çıktıya kapsam raporu yazılır: `requested_start/end`, `chunks`, `chunks_failed`, `chunks_at_limit`, `complete`. Test: `scripts/test_afad_parcali.py`.
- **Site** (`index.html`): AFAD seçiliyken EMSC verisi AFAD olarak gösterilmez.
  - 90 Gün ve 1 Yıl için AFAD dosyası yok. Bu pencerelerde artık açık bir durum mesajı gösterilir; eskiden `eq_annual.json` (EMSC) gösteriliyordu.
  - AFAD dosyası alınamazsa EMSC/USGS yedeğine düşülmez.
  - Durum satırında gerçek kaynak yazılır (`GitHub/AFAD`).
  - Canlı EMSC olayları AFAD görünümüne karışmaz.
  - Kapsam eksikse (`complete=false`) durum satırında uyarı gösterilir.
  - Test: `scripts/tarayici/afad_kaynak_regresyon.js`.

Bu düzeltme ham kayıtların ayrı saklanmasını (F1) ve EMSC ile karşılaştırmayı (F2) içermez.

---

## Araştırma: geçmiş sorguların boş dönmesi (2026-12-07, GitHub Actions'tan canlı tanı)

Tanı betiği: `scripts/afad_gecmis_tani.py`, yalnız rapor üretir. İş akışı: `afad-katalog.yml` → `gecmis-tani`.

| Sınama | 3 gün önce | 20 gün önce | 2023-02-06 |
|---|---|---|---|
| V1 taban (kutu, M≥2.5, limit) | 5 | 0 | 0 |
| V2 yalın (kutu/büyüklük/limit yok) | 90 | 0 | 0 |
| V3 boşluklu tarih biçimi | 5 | 0 | 0 |
| V4 `orderby=timedesc` | 5 | 0 | 0 |
| V6 alternatif ağ geçidi `servisnet.afad.gov.tr/apigateway/deprem/…` | 5 | 0 | 0 |

- **V5 kimlikle doğrudan sorgu:** `eventid=241286` (2001), `258366` (2005) ve `700768` (2025-12-26). Üçü de iki ağ geçidinde HTTP 200 ile **boş liste** döndü. Bu kayıtlar 2026-06-23'te aynı API'den alınmıştı (`data/eq_marmara_afad.json`).
- **V7, 219.000 saatlik tek sorgu** (2026-06-23'teki üretimle aynı biçim): yalnız 2026-11-28 … 2026-12-05 arası, 9 olay.

**Değerlendirme**
- Sorun parametre, tarih biçimi, sıralama ya da ağ geçidi kaynaklı **değil**. İki ağ geçidi aynı sonucu veriyor ve bilinen eski kayıtlar kimlikle de bulunamıyor. Servisin arkasındaki veritabanı şu anda yalnız yaklaşık 2026-11-26/27'den sonraki kayıtları içeriyor.
- Altı ay önce aynı API 2001–2025 kayıtlarını döndürüyordu. Bu yüzden durum, kalıcı ve belgelenmiş bir saklama süresinden çok bir **veritabanı değişikliği ya da göçüyle** uyumlu. AFAD'ın 2026-12 güncellemesi de bilinen bir olay. Yine de kesin bir neden **varsayılmaz**.
- **Öneri:** tanı düzenli aralıklarla yeniden çalıştırılmalı; geçmiş geri dönerse F3 (geriye dönük doldurma) yeniden açılır. Bu arada F1 arşivi her gün biriktirilir; böylece bundan sonraki veri kaybı önlenir.
