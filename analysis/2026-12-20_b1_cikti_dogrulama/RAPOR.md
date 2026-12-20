# #163 — Katalog doğrulama durumu ve kaynak bilgisinin çıktılara taşınması (B1 tam çözümü)

PR #122'de QC-1/QC-2 yalnız Bölge Analizi bilgi kutusundaki Mc/b satırına uygulanıyordu. Bu çalışma aynı doğrulama
durumunu ve ekrandaki verinin kaynağını G–R/Poisson paneline, katalog ve bölge karşılaştırmasına, CSV'ye ve postere taşır.
**Hesaplar, QC kuralları ve eşikler değişmedi; değer gizlenmez, poster üretimi engellenmez** (2026-12-14 kararı: gri +
"doğrulanmamış" + bant).

| Commit | Çıktı | Değişiklik | Test (main'de → dalda) |
| --- | --- | --- | --- |
| E1 `1492ab8` | Ortak çekirdek | `bolgeKatalogDurumu()`: QC-1 (`bolgeKatalogNedeni`), QC-2 (`dkKesmeTespit`), C3 (`regionSonucEski`), kaynak (`regionVeriKaynagi`) tek yerden | B1 kaldı → geçti |
| E2 `ee02d40` | Zaman–Büyüklük paneli | Kırmızı bant (neden + kaynak); Time-Mag, **b(t)**, G–R + P30/Poisson, Benioff istatistik kutuları gri "doğrulanmamış"; **declustering (GK74) açıkken de**; elle Mc kesmenin üstündeyse ℹ; başarısız sorguda "önceki sorguya ait" | B2 kaldı → geçti |
| E3 `048c5ac` | Katalog karşılaştırması | Doğrulama/kaynak satırı; doğrulanmamışsa tablo ve Utsu satırı gri | B3 kaldı → geçti |
| E4 `b3584d0` | Bölge karşılaştırması | Satır ekleme anındaki durum ve verinin kaynağı; "Katalog durumu" satırı; doğrulanmamış sütun gri; uyarı notu | B4 kaldı → geçti |
| E5 `e707b4d` | CSV | Bölge ve G–R CSV başlıklarına kaynak ve doğrulama durumu; karşılaştırma CSV'sine `katalog_durumu`, `katalog_durumu_aciklama` | B5 kaldı → geçti |
| E6 `bfc6ed5` | Poster ve PNG | AGU poster (TR/EN) Sonuçlar'ın ilk maddesi uyarı, değerler vurgusuz, kaynak verinin kaynağı; rapor PNG'si ve hızlı özet poster: bant satırı ve "— doğrulanmamış" | B6 kaldı → geçti |

**b(t) ve declustering:** bant panelin tamamını kapsar; B2, b(t) istatistik kutusunun (`tmStatsB`) ve GK74 açıkken tüm
kutuların gri olduğunu ayrıca denetler.

**Regresyon** (ref = main `index.html` md5 `23852288`, aday `bfc6ed5` md5 `d9a4fa0f`; sunulan md5'ler her portta denetlendi):
ref–dal eşdeğerlik 3/3 (414 alan, fark 0); poster 6/6 (78 alan fark 0, 11 PNG çifti piksel aynı — doğrulanmış
kataloglarda çıktı değişmez); P30/yerel b 105 nokta bayt aynı; korunan 69 bilimsel fonksiyon aynı; kabul 37/37, sınır
20/20, neden metni 5/5, `lp_kapsam`, AFAD 10/10, Türkiye 26/26, atıf 12/12, mobil 9/9; JS birim 20/20 birebir; QC-2 betiği tuttu.

**Kapsam dışı (değişmedi):** Mc(t) / dönem içi kesme; #164, #165, #166; artçı paneli (`aftPanel`, p/b dizileri dahil) ve Kor
paneli sayım satırı bu çıktı listesinde değildir; bantları yoktur.
