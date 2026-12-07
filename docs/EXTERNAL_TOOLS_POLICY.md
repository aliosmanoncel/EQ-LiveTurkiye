# EQ-Live — Harici Mühendislik Araçları Entegrasyon Politikası (EETIP)

**Sürüm:** v1 · **Yürürlük:** 2026-12-07 · **Kayıt dosyası:** [`data/official_hazard_tools.json`](../data/official_hazard_tools.json)
**English title:** External Engineering Tools Integration Policy

EQ-Live bir bilimsel **ön tarama** aracıdır. Bu politika, EQ-Live'ın kullanıcıyı resmî deprem tehlikesi ve mühendislik araçlarına (AFAD TDTH, USGS ve diğer ülkelerin resmî araçları) **nasıl ve hangi sınırlar içinde** yönlendireceğini tanımlar. Yeni bir araç ancak bu politikaya uygun biçimde eklenebilir.

## İlkeler

| # | İlke | Anlamı |
|---|---|---|
| **P1** | Yönlendir, hesaplama | EQ-Live resmî araçların çıktısını üretmez, taklit etmez, yeniden hesaplamaz. Tasarım değeri (TBDY SDS/SD1, ASCE 7 vb.) **üretilmez**. |
| **P2** | Kimlik ve oturum kullanılmaz | e-Devlet ya da başka bir kimlik doğrulama sistemi EQ-Live tarafından kullanılmaz, saklanmaz, otomatikleştirilmez. Otomatik veri çekme ve sayfa kazıma (scraping) yapılmaz. Giriş gerektiren araçlarda girişi kullanıcı **kendisi** yapar. |
| **P3** | Veri aktarımı yalnız kullanıcı eylemiyle | Bir dış araca aktarılabilecek tek bilgi, kullanıcının tıkladığı noktanın koordinatıdır. Aktarım yalnız kullanıcı düğmeye basınca olur: **kopyala** (her araç) ya da **parametreli bağlantı** (yalnız girişsiz ve URL parametreleri belgelenmiş araçlar). |
| **P4** | Noktaya göre, moda göre değil | Hangi aracın gösterileceğini, tıklanan noktanın düştüğü kapsam belirler; Türkiye / EMSC / Global modu belirlemez. Öncelik: **ulusal resmî (1) > bölgesel (5) > küresel (9)**. |
| **P5** | Etiket zorunluluğu | Her araç için kurum, model ve sürüm, referans zemin koşulu, kapsam ve giriş gereksinimi görünür biçimde yazılır. Lisans kayıtta tutulur. |
| **P6** | Vs30 resmî zemin sınıfı değildir | EQ-Live'daki Vs30 ve yaklaşık sınıf ön tarama göstergesidir. Yönlendirme metni bunu tekrarlar: "Resmî araçta zemin sınıfını zemin etüdünüzden seçin." ZF kapsam dışıdır. |
| **P7** | Tehlike katmanı bağımsız kalır | Hazard (PGA) katmanı ile Vs30 birleştirilmez. Vs30 → yer hareketi bağlantısı ayrı bir bilimsel doğrulama aşamasına aittir. |
| **P8** | Ön doldurma yok | Bir dış araç Vs30 ya da zemin sınıfı parametresi kabul etse bile, EQ-Live'ın eğim vekili değeri o araca **aktarılmaz**. Yalnız koordinat aktarılabilir. |
| **P9** | Kabul ölçütleri | Resmî kurum ya da hakemli, belgelenmiş model; kalıcı adres; belgelenmiş kapsam ve referans zemin; lisans uyumu (bağlantı uygundur, veri gömme ayrı inceleme gerektirir); masaüstü ve mobil test. |
| **P10** | Bakım | Her kayıtta `verified` tarihi bulunur. Yılda bir kez ya da model sürümü değiştiğinde bağlantılar yeniden doğrulanır. |

## Kapsam dışı

EQ-Live şunları **yapmaz**:
- tasarım değeri hesaplamak;
- yer hareketi senaryosu üretmek (Vs30 ↔ 760 m/s karşılaştırması);
- Vs30'u PGA ile birleştirmek;
- dış kurumların verisini EQ-Live'a gömmek;
- zemin etüdünün yerine geçmek.

## Kayıt şeması (`data/official_hazard_tools.json`)

| Alan | Açıklama |
|---|---|
| `id`, `enabled`, `priority`, `scope` | Kimlik, etkinlik, öncelik (1/5/9), `national` / `regional` / `global` |
| `coverage` | `{type:"geojson", url}`: kapsam poligonu (kapsam testi içindir, sınır gösterimi değildir) |
| `name_tr`, `name_short_tr`, `name_en`, `org`, `model` | Etiketler (P5) |
| `url` | Aracın kalıcı adresi |
| `login_required`, `login_scope`, `login_badge_tr`, `login_note_tr` | Giriş gereksinimi (`report_only`: araç girişsiz açılır, yalnız hesap/rapor için giriş gerekir) ve kullanıcıya gösterilen not (P2) |
| `fallback_note_tr` | Giriş servisi erişilemezken kullanıcıya gösterilen yedek yol. Yalnız EQ-Live'da zaten bulunan, hesap yapmayan bir görünüme yönlendirir (P1, P7) |
| `deep_link_template` | `null`, ya da yalnız `{lat}` ve `{lon}` içeren belgelenmiş bir şablon (P3, P8) |
| `reference_site`, `license`, `verified` | Referans zemin, lisans, son doğrulama tarihi (P5, P10) |

## Yürürlükteki araçlar

| Araç | Kapsam | Giriş | Durum |
|---|---|---|---|
| AFAD TDTH, https://tdth.afad.gov.tr | Türkiye (ulusal) | Harita girişsiz; hesap ve rapor için e-Devlet | **Etkin** (v1) |
| USGS Earthquake Hazard Toolbox | ABD NSHM'leri | Gerekmiyor | Planlı: URL parametreleri doğrulanacak |
| GEM Global Seismic Hazard Map | Küresel | Gerekmiyor | Planlı: koordinatla açma ve lisans (CC BY-NC-SA, yalnız bağlantı) |

## Gerekçe ve kaynaklar

- Tasarım notu: *EQ-Live — Harici Mühendislik Araçları Entegrasyon Politikası ve Tasarım Notu* v0.1 (2026-12-07). Bu notta kullanıcı kararları A–F onaylandı.
- Weatherill, G., Kotha, S. R., & Cotton, F. (2020). Re-thinking site amplification in regional seismic risk assessment. *Earthquake Spectra, 36*(1_suppl), 274–297. https://doi.org/10.1177/8755293019899956. Eğimden kestirilen Vs30'un büyütmeye doğrudan taşınmasının sınırlarını gösterir (P7, P8).
- Wald, D. J., & Allen, T. I. (2007). *BSSA, 97*(5), 1379–1395. https://doi.org/10.1785/0120060267. EQ-Live Vs30 katmanının yöntemi.
- Natural Earth 1:10m Admin 0 (kamu malı): `data/coverage_turkiye_ne10m.geojson`, AFAD TDTH kapsam testi. Üretim: `scripts/build_tool_coverage.py` (~1 km kıyı tamponu, komşu ülkeler çıkarılır).
