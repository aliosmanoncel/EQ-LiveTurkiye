# Arşiv dalı: derinlik sınıflandırıcısı 2.0.0-aday (2026-11-29)

**Bu dal canlıda AKTİF DEĞİLDİR.** Yalnızca arşivdir:
- main'e birleştirilmez;
- PR açılmamıştır.

Dal, `derinlik-zaman-prototip` (taslak PR #48) üzerine kuruldu. #48'in dalı DEĞİŞTİRİLMEDİ.

## İçerik
- `derinlik_kalite_v2.mjs`: 2.0.0-aday sınıflandırıcı. Sınıflar: olası sabit / belirlenemez / ölçüm.
  Parametreler: F ≥ 1,5 · N ≥ 500 · rejim %10 / %15 / %5 · rejim tam ürün kapsamından.
- `arsiv/derinlik_kalite_1.0.0.mjs` ve `arsiv/ARSIV.md`: 1.0.0 referansı.
  SHA-256 `c04b5a91f5d49980e4c9bd1c9a01180579bec3075b68c32266e170fa78a0d27e`; testte denetlenir.
- `scripts/derinlik_tests/derinlik_kalite_v2.test.mjs`: 11/11 test geçiyor.
- `analysis/2026-11-29_derinlik_zaman/`: `RAPOR_v2.md`, `RAPOR_v2_duyarlilik.md`, `analiz48/` (betikler ve sonuçlar).

**Not:** Benzetimlerde gözlenen %0 yanlış pozitif oranı yalnız test edilen koşullar için geçerlidir; genel bir garanti değildir.

**Siteye bağlanmadan önce:** PR-2 (veri üretim betiklerinde eksik derinlik) ele alınmalıdır.
