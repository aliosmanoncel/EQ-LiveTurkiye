# Poster: elle girilen analiz metinlerinin bağlama bağlanması + başlıkta "Bağımsız Katalog"

Tarih: 2026-11-30. Taban: origin/main `9869da8` (site kodu `65ed391`).

## Sorun (kullanıcı bildirimi, Güney Kaliforniya posteri)

Posterin başlığı, şekilleri ve G-R kutusu doğruydu: Güney Kaliforniya, 2010–2026, Mc 1,7. Buna karşılık şu bölümlerde başka bir analize ait metin vardı:
- Giriş;
- Şekil 1, 2 ve 4 altyazıları;
- Sonuçlar ve Ana mesaj.

Bu metinler "Northern Mid-Atlantic Ridge", "R = 1500 km", "centre 30.124°N, 42.610°W", "1900–2026", "Mc 4,6", "b 1,502" ve "Mw 5,5" ifadelerini içeriyordu.

**Neden:**
- Bu alanlar elle girilen serbest metindir ve doluysa otomatik metnin yerine geçer.
- Hepsi tarayıcıda (`localStorage`, `eqlivePoster`) **bölgeden bağımsız** saklanıyordu.
- Önceki bir Orta Atlantik Sırtı posteri için girilen metinler bu yüzden sonraki bütün posterlere taşındı.

Kodda bu alanlara otomatik yazan bir mekanizma yok: metin elle girilmiş ya da yapıştırılmıştı. Aynı neden şu bulguları da açıklıyor:
- tarih ve sayı uyumsuzluğu;
- Türkçe başlıklı posterde İngilizce gövde metni;
- "Mw" yazımı;
- Şekil 2'deki yarım cümle.

## Düzeltme

**1. Metinlerin bağlamı:** Analize özgü alanlar yazıldıkları analizin bağlamına bağlanır. Alanlar: Bölge adı, Başlık, Alt satır, Giriş, Sonuçlar, Ana mesaj, Şekil 1–4. Bağlamın öğeleri:
- bölge geometrisi (0,01° yuvarlanmış);
- katalog kaynağı;
- tarih aralığı (tarihsel modda seçim penceresi).

Bağlam yalnız bu alanlardan biri düzenlendiğinde güncellenir (`eqlivePosterBaglam`).

**2. Poster üretiminde denetim:** Dolu alanlar başka bir bağlama aitse posterde kullanılmaz, yerlerine otomatik metin gelir.
- **Kenara alma:** Metinler silinmez; `eqlivePosterEski` yığınına alınır (son 5 kayıt).
- **Uyarı:** Arayüzde turuncu bir uyarı hangi alanların kullanılmadığını yazar ve "bu analiz için geri yükle" düğmesi sunar.
- **Bağlamı bilinmeyen eski metinler:** Bu düzeltmeden önce yazılmış metinlerin bağlamı bilinmez; bunlar da kenara alınır ve geri yüklenebilir.
- **Bölge seçilmeden yazılan metin:** İlk posterde o anki bölgeye bağlanır.

**3. Değişmeyen alanlar:** Kimlik ve biçim alanları eskisi gibi saklanır: yazar, kurum, iletişim, tema, dil, teşekkür, harita, ön ayar, fotoğraf, logo.

**4. Başlık:** Reasenberg bağımsız katalog seçiliyken başlık eki ", Reasenberg Bağımsız Katalog (S+R)" yerine ", Bağımsız Katalog" (EN ", Independent Catalogue"). Kullanıcı kararıdır. Yöntemin adı (Reasenberg 1985), parametreleri ve S+R tanımı yöntem satırında ve Kaynaklar'da kalır.

## Regresyon (`scripts/tarayici/poster_metin_baglam_regresyon.js`; gerçek poster PNG'leri indirildi)

| Senaryo | main | bu dal |
|---|---|---|
| (1) Bağlamsız eski metin (Orta Atlantik) + Güney Kaliforniya | eski metin posterde | kullanılmadı, otomatik metin; 5 alan yığında; uyarı görünür |
| (2) Aynı bölgede yazılan Giriş | kullanılır | kullanılır |
| (3) Sonra başka bölge | eski Giriş yeni posterde | kullanılmadı; yığına eklendi (Orta Atlantik kaydı korunur) |
| (4) "Geri yükle" | — | Giriş geri geldi, bu bölgeye bağlandı, sonraki posterde kullanıldı |
| (5) Bölge seçilmeden yazılan Giriş | kullanılır | ilk posterde bağlandı ve kullanıldı |
| (6) Yazar/kurum bölge değişince | korunur | korunur |
| (7) Reasenberg bağımsız başlık eki | ", Reasenberg Bağımsız Katalog (S+R)" | ", Bağımsız Katalog" |

- **Hesaplar:** b(t), G-R, Benioff ve M–t SVG her senaryoda main ile birebir aynı. Sayfa hatası 0.
- **Görüntüler:** `goruntu/once_main_eski_metin.png` (main, eski metinli) ve `goruntu/sonra_eski_metin.png` (bu dal).

## Bu PR'ın kapsamı dışında kalanlar (ayrı PR)

Aşağıdaki yerleşim sorunları test posterlerinde de görüldü. Bunlar metin–bağlam sorunundan bağımsızdır:
- **Altyazı taşması:** Uzun altyazılar kutuda kesiliyor; otomatik Şekil 1 altyazısında da oluyor.
- **Şekil 3:** "Olay sayısı / hafta" etiketi yıl etiketleriyle çakışıyor.
- **Şekil 1:** Harita lejantı ve atıf satırı sıkışık.

Poster boyutu seçenekleri (SSA, AGU, özel) kullanıcının kararına bağlıdır.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `39834bea46bdb1f831a8dce28a9a8cb5fcbc2e903f6e56ea446d987357632b80` |
| `index.html` (sonra) | `46d9dedbde240c5cbdf7a7ebd2afa5e6fd9a7e135f3ebb9106c87c6c288f9ba1` |
| `scripts/tarayici/poster_metin_baglam_regresyon.js` | `10817f104124e964ed03a08c0c9ebc1d3dcd031ee685db433480896fd3e013a8` |
| `poster_metin_baglam_rapor.json` | `7935a087370a64578412b3c872607461c1f3988707c80699e4709d2e7638bff2` |
| `goruntu/once_main_eski_metin.png` | `0956a8be9954436213f5d3aea860b33bd63b3dbcc4991c542d92a3c99cd024b6` |
| `goruntu/sonra_eski_metin.png` | `1d517939d1f1c10c4f47cdaf0f4fbdbcc9e6e7ee7144aeefdd82f038f4536995` |
