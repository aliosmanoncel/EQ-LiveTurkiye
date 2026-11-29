# PR-1 (#51) — birleştirme ve canlı doğrulama (2026-11-29 17:05)

| # | Kontrol | Sonuç |
|---|---|---|
| 1 | #51 main'e birleşti | `f5d912c`. Birleştirme öncesi güncel main `fe5a549`, CI 8/8, çakışma yok. Main'deki `index.html` SHA-256 `bcee560f2af5313e…` = test edilen `adf5b6a`. `data/` değişmedi. Main CI: build, deploy, test başarılı. |
| 2 | Canlı site yeni sürümle açılıyor | Sunulan `index.html` SHA-256 `bcee560f…`. `depNum` ve `depSuzgec` mevcut. A (#49) ve B (#50) korunuyor. |
| 3 | Adıyaman, süzgeç kapalı, canlı EMSC (2000-01-01 – 2026-11-28, M ≥ 2,5) | 12 654 olay. b(t) serisi, istatistik metni, Mc = 3,0, b = 1,0345 (%95 GA 1,0107–1,0686), N(M ≥ Mc) = 4 980 ve Benioff toplamı birleştirme öncesiyle **birebir aynı**. Canlı veride boş derinlik 0, tam 0 km 25. |
| 4 | Süzgeç açık (0–30 km): bilinmeyen derinlik hariç | Canlı 12 654 olay + 3 yapay bilinmeyen derinlikli olay (yalnız sekme belleğinde). Sonuç 12 578 = canlı olaylardan derinliği 0–30 km olanlar. Yapay olayların 3'ü de hariç. 25 adet tam 0 km olay **dahil**. Süzgeç kapalıyken 12 657 (yapaylar dahil). |
| 5 | Durum satırı | Bölge: "Bölgede 12578 deprem — Tarihsel Katalog TAMAMI, limit yok · derinliği bilinmeyen 3 olay derinlik süzgeci dışında". Ana harita: "12578 / 12657 · derinliği bilinmeyen 3 hariç". Süzgeç kapalıyken not yok. |

**Not:** Canlı EMSC verisinde boş derinlik olmadığı için 4. ve 5. adımlar, canlı kodda yapay `null` olaylarla sınandı. Site ve veri değiştirilmedi.

**Kapsam dışı (dokunulmadı):** PR-2, `data/`, hesaplama kodu, dinamik poster, derinlik 2.0.0, harita örneklemesi.
