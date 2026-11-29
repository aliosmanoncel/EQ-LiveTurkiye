# #49 ve #50 — birleştirme ve canlı yayın doğrulaması (2026-11-29)

## 1–4. Birleştirme akışı

| Adım | Sonuç |
|---|---|
| Güncellik kontrolü | Main `51d93c6`; #49 ve #50 `clean`, çakışma yok |
| CI (birleştirmeden önce) | #49 8/8 başarılı, #50 8/8 başarılı |
| #49 birleştirme | `de0b438` |
| #50 birleştirme (#49 sonrası yeniden kontrol: `clean`) | `fe5a549` |
| Main doğrulaması | `index.html` SHA-256 `b5a986fc292ab624…` = test edilen A+B dosyası |
| `data/` | Birleştirmelerle değişmedi |
| CI (main, `fe5a549`) | build, deploy, test işleri başarılı |

`de0b438`'in yayın işi, hemen ardından gelen `fe5a549` yayını tarafından iptal edildi; bu bir eşzamanlılık iptalidir, hata değildir.

## 5. Canlı EMSC doğrulaması

Ortam: kullanıcının Chrome'u (Europe/Istanbul). Canlı site, birleştirilmiş dosyayı sunuyor (SHA-256 `b5a986fc…`). Çalışan kodda iki düzeltme de var.

### A – UTC tarih

İzmit Doğusu, 2000-01-01 – 2026-11-28, M ≥ 2,5.

| Yol | EMSC sorgusu | Olay | İlk olay | 1999 kaydı |
|---|---|---|---|---|
| Normal | 2000-01-01T00:00:00 – 2026-11-28T23:59:59 | 7 160 | 2000-01-01T06:34:05Z | 0 |
| Parçalı | [2000-01-01T00:00:00.000, 2026-11-29T00:00:00.000) | 7 160 | 2000-01-01T06:34:05Z | 0 |

Birleştirme öncesi aynı sorgu UTC'de 1999-12-31T22:00 – 2026-11-28T20:59:59 aralığını kapsıyor ve 7 161 olay döndürüyordu; biri 1999 tarihliydi.

### B – M–t büyük olaylar

Adıyaman, aynı dönem, M ≥ 2,5, parçalı sorgu: 12 654 olay. Olay sayısı birleştirme öncesiyle aynı.

- **M–t çizimi:** 3 036 nokta, hepsi tekil. M ≥ 5 olayların 44/44'ü tam bir kez çiziliyor. En büyük beş olayın hepsi çizili: M7,8 ve M7,5 (2023-02-06), M6,8 (2020-01-24), iki M6,0.
- **Hesaplar, birleştirme öncesi canlı değerlerle birebir aynı:**
  - b(t) serisi özeti: `cfcbdb90:49213`
  - istatistik metni özeti: `a7c528f:49`
  - Mc = 3,0; b = 1,0345 (%95 GA: 1,0107–1,0686), N(M ≥ Mc) = 4 980
  - Benioff toplamı: 3 103 922 081 800,68
- **Görsel karşılaştırma:** Birleştirme öncesi canlı sitede en büyük nokta M ≈ 5,8'e karşılık geliyordu. Şimdi M7,8 grafiğin üst kenarında görünüyor (ekran görüntüleri ekte).

## 6. Sonuç

Hata ya da canlı doğrulama başarısızlığı yok. Sonraki adım: eksik derinlik (`|| 0`) etki analizi.
