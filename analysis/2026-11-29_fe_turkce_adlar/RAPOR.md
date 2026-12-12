# Poster başlığı: Flinn–Engdahl bölge adlarının Türkçe karşılıkları

Tarih: 2026-11-29. Taban: origin/main `4f2034c`. Kullanıcı isteği: "Southern California → Güney Kaliforniya gibi karşılıklar eklensin" (ayrı PR).

## Sorun

#58'den sonra FE adı bulunan her posterde ad doğru, ancak Türkçe karşılık yalnız 11 Türkiye çevresi bölgesi için vardı (`PB_FE_TR`). Diğer 746 bölge Türkçe posterde İngilizce kalıyordu. Örnek: "Southern California: b-Değeri, …".

## Değişiklik

- **Kaynak dosya:** `lab/flinn-engdahl/fe1995_tr.txt`. FE 1995'in 757 bölgesinin her biri elle çevrildi (`no|Türkçe ad`; insan tarafından okunur ve denetlenebilir).
- **Çeviri uzlaşımları** (dosya başında yazılı):
  - "OFF COAST OF X" → "X açıkları"; "NEAR COAST OF X" → "X kıyısı yakını".
  - "NORTH/SOUTH/EAST/WEST OF X" → "X kuzeyi/güneyi/doğusu/batısı".
  - "X REGION" → "X bölgesi"; "X-Y BORDER REGION" → "X–Y sınır bölgesi"; "X, ÜLKE" → "X (Ülke)".
  - Yerleşik Türkçe adı olanlar Türkçe yazıldı (Kamçatka, Sincan, Keşmir, Ölü Deniz, Ateş Toprakları…). Yerleşik karşılığı olmayan özel adlar özgün yazımıyla kaldı (Near, Rat, Unimak…).
- **Üretim ve denetim:** `scripts/fe_turkce/uret_fe_tr.py` → `lab/flinn-engdahl/fe1995_tr.json`. Denetimler:
  - 757 kayıt, 1–757 eksiksiz ve tekrarsız, boş ad yok;
  - Türkçe adlar benzersiz;
  - sitedeki el yapımı `PB_FE_TR` (11 ad) ile çelişki yok.
- **`index.html`:**
  - `pbFeYukle` coğrafi tabloyla birlikte Türkçe tabloyu da paralel ve bir kez yükler.
  - Yeni `pbFeTr(fe)` sırası: `PB_FE_TR` (EMSC Türkiye adları değişmesin) → tam tablo → başlık harfli İngilizce ad.
  - Hem katalog FE adı hem coğrafi FE adı bu işlevi kullanır.
- **Değişmeyenler:**
  - İngilizce başlıklar ve "Bölge adı" alanının önceliği.
  - Hesaplar (b(t), G-R, Benioff, M–t).

## Regresyon (`scripts/tarayici/fe_turkce_ad_regresyon.js`; origin/main ile bu dal)

| Senaryo | TR main | TR bu dal | EN | Hesaplar |
|---|---|---|---|---|
| USGS Güney Kaliforniya | Southern California | **Güney Kaliforniya** | aynı | aynı |
| USGS tekrar eden göreli tarif | Southern California | **Güney Kaliforniya** | aynı | aynı |
| EMSC Adıyaman | Doğu Türkiye | Doğu Türkiye (değişmedi) | aynı | aynı |
| AFAD tipi | Türkiye | Türkiye | aynı | aynı |
| EMSC "SOUTHERN GREECE" (katalog FE adı) | Southern Greece | **Güney Yunanistan** | aynı | aynı |
| Üç bölgeye eşit dağılım (merkez) | Türkiye | Türkiye | aynı | aynı |
| Türkçe tablo yüklenemez (404) | Southern California | Southern California (eski davranış) | aynı | aynı |
| Coğrafi tablo yüklenemez (404) | koordinat | koordinat (eski davranış) | aynı | aynı |

Sayfa hatası: 0.

## Sınırlılıklar

- **Çevirilerin yöntemi:** Çeviriler elle yapıldı. Yaygın kullanımda farklı yazımlar olabilir (ör. Tibet/Xizang, Arap Denizi/Umman Denizi). Düzeltme yalnız `fe1995_tr.txt`'de yapılıp betik yeniden çalıştırılarak uygulanır.
- **EMSC'ye özgü adlar:** EMSC'nin FE 1995 listesinde olmayan adları ("WESTERN TURKEY" gibi) yalnız `PB_FE_TR` ile çevrilir. Başkaları İngilizce kalır (önceki davranış).

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `cab1c12e5eebf0aff975493e2d1495a422763aaa3539ed47ba2329c8e1b54827` |
| `index.html` (sonra) | `39834bea46bdb1f831a8dce28a9a8cb5fcbc2e903f6e56ea446d987357632b80` |
| `lab/flinn-engdahl/fe1995_tr.txt` | `38c09cffe246565b44a4c4cbe46d8e727c38dee5a25aa9be21141a91110726dc` |
| `lab/flinn-engdahl/fe1995_tr.json` | `e4e7cb2b3dfef929e1256dfb2d14a8ed36614645cc20e4815a62e279b3c7e17e` |
| `lab/flinn-engdahl/fe1995.json` (değişmedi) | `58a990ad5092e2c2b9136b456c15cf4200113db6ae78c60da0dd1e693f9caea7` |
| `scripts/fe_turkce/uret_fe_tr.py` | `07b0e9402acbc7d24979e84fe13dd037ce9a01227815803ae2c985a5ecf4214e` |
| `scripts/tarayici/fe_turkce_ad_regresyon.js` | `799f5e7b91344144c84f183e85d3b0f78749bcd3ba9e96385bae1d7a6331afbb` |
| `fe_turkce_rapor.json` | `46678a28419c67097e452acbad0a8ad21a57841e1df1f242056bfb323cef7ef9` |
