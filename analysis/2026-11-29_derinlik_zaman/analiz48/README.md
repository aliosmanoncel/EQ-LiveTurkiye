# #48 analizleri: 1.0.0 → 2.0.0-aday karşılaştırması ve eşik duyarlılığı (2026-11-29)

Bu dosyalar `/home/claude/analiz48` çalışma dizininden arşivlendi.

**Yollar:** Betiklerdeki sabit yollar o çalışma ortamına aittir:
- `/home/claude/eq-liveturkiye`: depo kökü;
- `/home/claude/wt-derinlik`: bu dalın çalışma kopyası.

Yeniden çalıştırmak için bu yollar uyarlanmalıdır. Benzetimler sabit tohumla (20261129) yeniden üretilebilir.

| Dosya | İçerik |
|---|---|
| `RAPOR_48_olasi_sabit_yanlis_pozitif.md`, `analiz.mjs`, `ek.mjs`, `sonuc.json` | 1.0.0 için yanlış pozitif ve yanlış negatif incelemesi |
| `karsilastir.mjs`, `karsilastirma.json` | 1.0.0 – 2.0.0 ilk karşılaştırma |
| `duyarlilik.mjs`, `duyarlilik.json` | F × N × rejim eşik duyarlılığı; ayrıntılı rapor: `../RAPOR_v2_duyarlilik.md` |
| `nihai.mjs`, `nihai.json` | Kullanıcının sabitlediği parametrelerle nihai sınıflandırma |

Sabitlenen parametreler: F ≥ 1,5 · N ≥ 500 · rejim eşikleri %10 / %15 / %5.
