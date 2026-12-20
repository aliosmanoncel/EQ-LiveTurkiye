# Dinamik katalog veri kalitesi — QC-1…QC-4 (2026-12-14)

Kaynak: Rapor 4, Bölüm 6 (EMSC ve USGS dinamik kataloglarının Mc(t) için yeterliliği). Kapsam yalnız veri kalitesi;
Mc(t) özelliği, hesap yöntemleri ve canlı yayın bu değişikliğin dışında.

## Değişiklikler (yalnız `index.html`; `data/` değişmedi)

| Kod | Ne değişti | Nerede |
| --- | --- | --- |
| QC-1 | Eksik/kesilmiş katalogda (tek sorgu limite takıldı, parçalı sorguda bölünemeyen 20.000'lik parça) Bölge Analizi Mc/b satırı **hesaplanmaz**; açıklayıcı uyarı gösterilir. Önceden "⚠ limite takıldı, Mc/b düşük olabilir" uyarısıyla hesaplanıyordu. | `computeRegionStatsLine` |
| QC-2 | Canlı EMSC/USGS bölge sorgusunda katalog kesme sınırı tespiti: N ≥ 50 ve en küçük 0,1 sınıfı = en kalabalık sınıf (MAXC) → otomatik Mc yerine "belirlenemez" uyarısı. Elle Mc seçilirse b hesaplanır, uyarı eklenir. Tarihsel Katalog ve statik kaynaklarda uygulanmaz. | `dkKesmeTespit`, `dkKesmeMetni` (yeni), `computeRegionStatsLine` |
| QC-3 | USGS parçalı sorguda 20.000'e ulaşan parça yeniden bölünür (ikiye ayrılır, yarılar sayılır, gerekirse daha da bölünür); kesik parçanın olayları kullanılmaz. Bölünemeyen (< 2 saat) parçada eski davranış (anyCapped). Parça günlüğünde "↯ yeniden bölündü". | `fetchUsgsChunked`, `renderChunkLog` |
| QC-4 | USGS GeoJSON `net`, `sources`, `type` alanları olay nesnesinde korunur (`net`, `sources`, `evtype`). USGS bölge bilgi kutusunda kaynak ağ dağılımı ve deprem dışı olay sayısı gösterilir. Olaylar süzülmez. | `parseGeoJSON`, `usgsKaynakQcSatiri` (yeni), `renderRegionInfo` |

Değişen fonksiyonlar (main `1102799` ile metin karşılaştırması, 644 → 647 fonksiyon):
`parseGeoJSON`, `computeRegionStatsLine`, `renderRegionInfo`, `fetchUsgsChunked`, `renderChunkLog`; eklenen:
`usgsKaynakQcSatiri`, `dkKesmeTespit`, `dkKesmeMetni`. Korunan 52 fonksiyon (computeMc, computeMcScale, computeMcSrc,
mcScale, computeBvalue, computeBvalueBender, bCiFields, bCiTxt, bGrid*, GK74*, P30*, Poisson*, Weichert*, Reasenberg*,
decluster*, cs*) **metin olarak birebir aynı**; yalnız gösterim sarmalayıcısı `computeRegionStatsLine` değişti.

## Kabul testleri

`scripts/tarayici/dinamik_katalog_qc_regresyon.js` (ağ taklit edilir; sentetik EMSC metni ve 25.000 olaylı sahte USGS
veri tabanı, count servisi gerçeğin %60'ını döndürür). Aynı betik main üzerinde de çalıştırıldı.

| Test | Dal | main (eski davranış) |
| --- | --- | --- |
| K1a limitte (500/500) Mc yok | GEÇTİ | KALDI (Auto-Mc 2,5 + "düşük olabilir") |
| K1b limit altı (499) Mc var — kontrol | GEÇTİ | GEÇTİ |
| K1c bölünemeyen parça (anyCapped) Mc yok | GEÇTİ | KALDI |
| K2a M 2,0'da kesik katalog → uyarı | GEÇTİ | KALDI (Auto-Mc 2,2 = kesme + 0,2) |
| K2b doğal katalog Mc var — kontrol | GEÇTİ | GEÇTİ |
| K2c elle Mc 2,5 → b var + kesme uyarısı | GEÇTİ | KALDI (uyarı yok) |
| K2d Tarihsel Katalogda kural uygulanmaz — kontrol | GEÇTİ | GEÇTİ |
| K3 USGS 20.000'lik parça yeniden bölünür (25.000/25.000 olay) | GEÇTİ | KALDI (20.000 olay, anyCapped) |
| K4a parseGeoJSON net/sources/evtype | GEÇTİ | KALDI |
| K4b bilgi kutusu ağ + deprem dışı sayısı, süzme yok | GEÇTİ | KALDI |
| E sayfa hatası yok | GEÇTİ | GEÇTİ |

Ham çıktılar: `kabul_testi_dal.txt`, `kabul_testi_main_eski_davranis.txt`.

## Regresyon

- JS birim testleri (`scripts/test_*.js`, 20 dosya): hepsi rc=0; çıktılar main ile aynı, yalnız `test_fit_range.js`
  "git HEAD" referans notu farklı (çalışma ağacı değiştiği için beklenen; önceki PR'lardaki gibi).
  (`birim_testleri_dal.txt`, `birim_testleri_main.txt`)
- `scripts/emsc_tests/emsc_chunk.test.mjs`: 8/8 geçti (modül değişmedi).
- P30 Python testleri (`scripts/p30/test_p30.py`, `test_p30_vatandas.py`): 30/30 geçti.
- Tarayıcı regresyonları (dal üzerinde): `gk74_dugme`, `rb_url_durum`, `turkiye_entegrasyon_regresyon`,
  `afad_kaynak_regresyon`, `lp_kapsam_regresyon` — hepsi geçti, sayfa hatası yok.
- `p30_yerel_b_dogrulama.js` çalıştırılamadı: `/tmp/eq_annual_tr.json` ve `/tmp/fik105.json` girdi dosyaları bu
  ortamda yok. P30/yerel b fonksiyonları metin olarak değişmediği için risk düşük; yine de eksik olarak raporlanır.

## Bilinen sınırlar

- QC-1/QC-2 yalnız Bölge Analizi Mc/b satırını kapsar. Zaman–Büyüklük paneli (G–R, P30, Poisson) kendi mevcut
  kesilme QC'sini (`capTime`/`capChunk`, "sorgu kesilmiş: T, b, λ geçersiz") korur; P30 ve Poisson'a dokunmamak için
  orada Mc hesabı kapatılmadı.
- QC-2 kesmeyi tüm sorgu dönemi için test eder; dönem içi (ör. yalnız 2015–2022) kesmeyi bulmak Mc(t) özelliğinin işidir.
- QC-4 olayları süzmez; deprem dışı olaylar istatistiklere girmeye devam eder (yalnız sayıları gösterilir).


---

## Sürüm 2 — bağımsız inceleme düzeltmeleri (2026-12-14, commit 0952008 · 3605aba · 8af3816)

İnceleme kararı "B — küçük düzeltmelerden sonra hazır" üzerine yapılan üç düzeltme. Hesap yöntemleri ve mevcut
hesap sonuçları değişmedi (aşağıda regresyon). Ayrıntı: `QC2_ESIK_DOGRULAMA.md`, `QC3_SINIR.md`.

| # | Düzeltme | Önce (d5ff074) | Sonra |
| --- | --- | --- | --- |
| 1 | QC-2 v2: basamak (alt iki sınıf < 0,10 × mod) + sızıntı (mod altı < 0,05 × N) | gerçek kesik pencere 48/60; EMSC 2016 kaçırılıyor (K2e KALDI) | 56/60, kesik olmayanda 0/18, USGS 0/45 yanlış alarm; K2e GEÇTİ; JS–Python paritesi 238/238 (K2f) |
| 2 | QC-3 sınır: tam saniye bölme, [t0, m] + [m, t1] | .999 bölmede 50/50 olay kayıp, işaretsiz (U2) | kayıp 0; çiftler eventid ile atılıyor (U3: 20) |
| 3 | QC-3 son sayım + sıfır toplam doğrulaması | sayım hep 0 → 30.000 olay sessizce yok (U7); alt aralık sayımı 0 → 10.080 sessiz kayıp (U8); uçtan uca 12.500 olay sessiz eksik (K5) | U7 açık hata; U8 ve K5 "EKSİK İNDİRME" + Mc/b hesaplanmaz |

Kabul testi (`dinamik_katalog_qc_regresyon.js`, 14 denetim): d5ff074 11/14 → düzeltme 2 sonrası 13/14 →
düzeltme 3 sonrası **14/14**. USGS sınır testi (`usgs_parcali_sinir_regresyon.js`, 9 senaryo): d5ff074 6/9 →
düzeltme 2 sonrası 7/9 → düzeltme 3 sonrası **9/9**.

Regresyon (ref = main 1102799, aday = 8af3816): fonksiyon metni — korunan 56 fonksiyonun hiçbiri değişmedi;
ref–dal eşdeğerlik 214 hesap alanında 0 fark; P30/yerel b 105 nokta bayt bayt aynı (md5 62900521…); poster
alanlarında 0 fark ve 7 PNG piksel piksel aynı; JS birim 20/20 (çıktılar main ile aynı), EMSC parçalı 8/8,
P30 Python 30/30.

Ayrı bulgu (düzeltilmedi, P30/Poisson'a dokunmamak için): kesilmiş sorguda (500/500) Bölge Analizi "Mc/b:
hesaplanmadı" derken Zaman–Büyüklük paneli Mc = 2,5 ve b = 0,93 gösteriyor; gerçek 2016 kesmesinde Bölge Analizi
"belirlenemez", G–R paneli Mc = 2,2 ve b = 1,03. Panelde kesilme/kesme uyarısı görünmüyor.

## Sürüm 3 — ikinci bağımsız incelemenin bulguları (C1–C6) ve tam regresyon (2026-12-20)

Commit'ler: C1 `4e0efb9` (D1), C2 `e0c4f0c` (D2), C3 `b06a40d` (D3), C4 `08bd3ff` (D4), K6b testi `5c2606c`,
C5 `3b42488` (B1 metin daraltma), C6 `ffe5516` (QC-2 yeniden üretim betiği, `scripts/qc2/`). Ayrıntılar PR
açıklamasında ve commit mesajlarında.

**Tam regresyon** (ref = main'in `index.html`'i, md5 `cb432a89` = `1102799` = güncel main; aday = `ffe5516`,
md5 `e313d0d1`; sunulan dosyaların md5'i her portta denetlendi — `v3_regresyon_durum.txt`, betik `v3_regresyon.sh`):

| Denetim | Sonuç |
| --- | --- |
| Ref–dal eşdeğerlik (`derinlik_zaman`, `harita_orneklem`, `fe_turkce_ad`) | 3/3 rc=0; ortak rapor alanları 414 (bunların 198'i `hesap.*`), fark 0; raporlar sürüm 2 koşusuyla bayt bayt aynı |
| Poster (6 betik) | 6/6 rc=0; ortak rapor alanları 78, fark 0; ref ↔ aday 11 PNG çifti piksel piksel aynı; aday PNG'leri (19) sürüm 2 ile piksel aynı (raporlarda yalnız dosya adındaki tarih ve süre farklı) |
| P30 / yerel b, 105 nokta | main ve dal çıktısı bayt bayt aynı (md5 `62900521…`, sürüm 2 ile aynı) |
| Korunan bilimsel fonksiyonlar (59) | main ile metin olarak aynı; değişen 12 fonksiyonun tümü veri bütünlüğü / gösterim |
| Tüm tarayıcı betikleri (27, depo kökünden) | sürüm 2 ile 23 satır aynı; farklar yalnız yeni/genişletilen testler (kabul 23/23, sınır 20/20, `lp_kapsam` 18/18, yeni `katalog_neden_metin` 5/5). Kökten rc=1 veren 11 betik ref/D/F düzeni ister; düzen içinde ayrıca koşuldu (yukarıda). |
| `poster_b_azalma_uyari_regresyon` | düzen içinde 29 GEÇTİ, 1 KALDI: `A2_ref_azalma_eski_ifade_var` ref'in #43 öncesi sürüm olmasını bekler; ref = güncel main olduğu için tasarım gereği kalır (dalla ilgisiz). |
| JS birim testleri | 20/20, çıktılar sürüm 2 ile birebir; `test_fit_range` 37/37 |
| QC-2 yeniden üretim (`scripts/qc2/qc2_esik_dogrulama.py --simulasyon`) | 56/60, 0/18, 0/45; üç CSV ile fark 0; temiz sanal ortamda `requirements.txt` ile doğrulandı |

Sayım yöntemi notu: sürüm 2 raporundaki "214 hesap alanı / 231 poster alanı" sayımlarının üretildiği betik
kaydedilmemişti. Bu sürümde sayım açık bir betikle yapıldı (`v3_rapor_karsilastir.py`: ref ve aday raporlarının
ORTAK yaprak alanları, ölçüm süreleri hariç). Aynı betik sürüm 2 raporlarına uygulandığında da aynı sayıları
(414 / 198 / 78) ve 0 farkı verir; yani sonuç değişmedi, yalnız sayma yöntemi şimdi kayıtlı.

## Sürüm 5 — v4 incelemesi bulguları (C12–C14), main ile senkronizasyon ve güncel main'e karşı tam regresyon (2026-12-20)

Commit'ler: C7 `2caf48c`, C8 `8f1db1e`, C9 `836d5d3`, C10 `f4082b6`, C11 `111c413`, belge `27b2427`, C12 `b467524`,
C13 `2a3c3a3`, C14 `f149e21`; main senkronizasyonu `1d447b9` (main `c4a6efe`: P30 #154–#156 ve otomatik data/;
çakışma yok; senkron sonrası `data/` main ile aynı).

**Tam regresyon** (ref = main `c4a6efe` index md5 `d3fc395e`; aday = `1d447b9` index md5 `23852288`; sunulan md5'ler her
portta denetlendi — `v5_regresyon_durum.txt`):

| Denetim | Sonuç |
| --- | --- |
| Ref–dal eşdeğerlik (3 betik) | 3/3 rc=0; 414 ortak alan (198 `hesap.*`), fark 0 |
| Poster (6 betik) | 6/6 rc=0; 78 alan fark 0; 11 ref↔aday PNG çifti piksel aynı |
| P30 / yerel b, 105 nokta | main ve dal bayt aynı (md5 `62900521…`) |
| Korunan bilimsel fonksiyonlar (güncel main'de 68 aday) | main ile aynı; PR'da eksik yok |
| PR tarayıcı testleri | kabul 31/31, sınır 20/20, neden metni 5/5, `lp_kapsam` hepsi, AFAD 10/10, Türkiye 26/26, atıf 12/12, mobil 9/9 (`v5_pr_testleri.txt`) |
| JS birim | 20/20, çıktılar sürüm 2 ile birebir |
| QC-2 betiği | tuttu (56/60, 0/18, 0/45; CSV fark 0) |

Yeni testler ilgili düzeltmeden önceki kodda kalır (K15b C12 öncesi, K14b C13 öncesi, K16b C10 öncesi); K6
sağlamlaştırması mutasyon denetimiyle sınandı (durum uyarısı kaldırılmış kopyada K6, K6b, K7 kalır). Bu, kısa bağımsız
incelemeyle (karar A) ayrıca doğrulandı.

**Bilinen sınırlar (bu PR'da bilerek bırakıldı):** geride kalmış bir sorgunun BAŞARILI sonucu yenisinin üstüne
yazabilir (PR öncesinden); C3'ün kırmızı durum satırı ana akışın periyodik mesajıyla ezilebilir (PR öncesinden; bilgi
kutusundaki işaret kalır); statik kaynakların bazı eski durum mesajları kaçışlanmaz (yerel dosya mesajları, düşük risk);
poster/CSV/karşılaştırma çıktılarındaki kaynak etiketi seçili kaynağı izler.
