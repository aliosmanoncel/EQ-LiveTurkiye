# Poster bölge adı: Flinn–Engdahl coğrafi bölgesi + Şekil 1 koordinat yazımı

Tarih: 2026-11-29. Taban: origin/main `0d2f01c`.

## Sorun (kullanıcı bildirimi, USGS Güney Kaliforniya posteri)

**Başlıkta koordinat:** Başlık "33.61–34.04° N, 118.72–118.00° W: …" çıkıyordu.
- **Neden:** #53'ün ad zinciri: kullanıcı → literatür → katalogdaki Flinn–Engdahl adı (`place`, %50 çoğunluk) → koordinat. EMSC her olaya FE bölge adı yazar ("CENTRAL TURKEY"); USGS ise olaya özgü göreli tarifler yazar ("8 km NW of Malibu, CA"). Hiçbiri çoğunluk olmadığı için zincir koordinata düşüyordu.
- **İkinci hata (main'de doğrulandı):** Göreli tarif tesadüfen %50'yi aşarsa başlık "8 Km Nw Of Malibu, Ca" oluyordu.

**Şekil 1 başlığı:** "-118.72–-118.00°E" yazıyordu. Boylam işaretli yazılıp sonuna her zaman "E" ekleniyordu; daire merkezi de yarımküre harfsizdi.

## Düzeltme

**1. Coğrafi FE bölgesi (yeni zincir adımı):**
- Yöntem: Flinn–Engdahl 1995 bölgelendirmesi (Young, J. B., Presgrave, B. W., Aichele, H., Wiens, D. A. & Flinn, E. A. (1996). Phys. Earth Planet. Inter. 96, 223–297).
- Tablo: `lab/flinn-engdahl/fe1995.json` (61 KB; 757 bölge; 1° ızgara). USGS FE 1995 dağıtımının `names.asc`, `quadsidx.asc` ve `ne/nw/se/swsect.asc` dosyalarından dönüştürüldü (ObsPy 1.5.2 içindeki kopya). Arama kodu bağımsız yazıldı.
- **Doğrulama:** USGS/ObsPy bağımsız test kümesi 7 200/7 200 nokta eşleşti.
- **Yeni zincir:** kullanıcı → literatür → katalog FE adı (göreli tarifler sayılmaz) → **coğrafi FE** → koordinat.
- **Ad seçimi:** Dış merkezlerin en az %50'si aynı FE bölgesindeyse o ad kullanılır; değilse seçim alanının merkezinin FE bölgesi. Kaynak ve yöntem poster notunda yazılır; Kaynaklar listesine Young vd. (1996) eklenir.
- **Yükleme:** Tablo yalnız "Bölge adı" boşken ve poster üretilirken bir kez yüklenir. Yüklenemezse eski davranış geçerlidir (koordinat).
- **Türkçe adlar:** Mevcut `PB_FE_TR` tablosundan (ör. TURKEY → Türkiye); listede olmayan adlar başlık harfiyle yazılır.

**2. Katalog adımında koruma:** `/^\d+(\.\d+)?\s*KM\b|\bKM\s+[NSEW]{1,3}\s+OF\b/` kalıbındaki göreli tarifler sayılmaz.

**3. Şekil 1 başlığı:** `pbKoord` ve `pbAraMetni` ile yarımküre harfli yazım. Örnek: "rectangle 33.61–34.04° N, 118.72–118.00° W" / "dikdörtgen 33,61–34,04° K, 118,72–118,00° B".

## Regresyon (`scripts/tarayici/poster_fe_bolge_regresyon.js`; orijinal main ile bu dal)

| Senaryo | main | bu dal | Hesaplar |
|---|---|---|---|
| USGS Güney Kaliforniya (göreli tarifler) | 33,61–34,04° K, 118,72–118,00° B | **Southern California** (FE payı %100) | aynı |
| USGS, tekrar eden göreli tarif çoğunluğu | **"8 Km Nw Of Malibu, Ca"** | **Southern California** | aynı |
| EMSC Adıyaman (FE adlı place) | Doğu Türkiye | Doğu Türkiye (değişmedi) | aynı |
| AFAD tipi place (il/ilçe) | koordinat | Türkiye (FE payı %100) | aynı |
| Üç FE bölgesine eşit dağılım (Yunanistan / Ege / Türkiye) | koordinat | Türkiye — seçim alanının merkezi (39,00° K, 26,65° D); "%50 çoğunluk yok" yazılır | aynı |
| FE tablosu yüklenemez (404) | koordinat | koordinat (eski davranış) | aynı |

- **Hesaplar** (b(t), G-R, Benioff, M–t SVG) her senaryoda main ile birebir aynı; sayfa hatası 0.
- **Gerçek poster PNG'si** (TR ve EN; `goruntu/`): başlık "Southern California: …", Şekil 1 "rectangle 33.61–34.04° N, 118.72–118.00° W", Kaynaklar'da Young vd. (1996). Görüntülerdeki "Historical Catalogue" ibaresi testin yükleme yolundan kaynaklanıyor.

## Sınırlılıklar

- **FE 1995 coğrafi adlar geniştir:** Türkiye karası "TURKEY", Güney Kaliforniya "SOUTHERN CALIFORNIA". Daha özel bir ad isteniyorsa "Bölge adı" alanı her zaman önceliklidir.
- **Merkez yöntemi:** Seçim alanı birden çok FE bölgesine eşit yayılıyorsa merkezin adı kullanılır; notta açıkça yazılır.
- **Ad dili:** Listede olmayan FE adları Türkçe posterde İngilizce (başlık harfiyle) kalır.

## SHA-256

| Dosya | SHA-256 |
|---|---|
| `index.html` (önce, origin/main) | `13e235b120412ed75c80c00629662ebcc29abd7a8f4789fc36180f2e16978fcf` |
| `index.html` (sonra) | `9234ddd98bc6256d893d4a6bf021a681e410eca337d58349c3b674a965be674e` |
| `lab/flinn-engdahl/fe1995.json` | `58a990ad5092e2c2b9136b456c15cf4200113db6ae78c60da0dd1e693f9caea7` |
| `scripts/tarayici/poster_fe_bolge_regresyon.js` | `30180a5f7e3ee295aeb266169a42d4363281f0e49f300b582caa24e495584b02` |
| `poster_fe_rapor.json` | `920b7c2fa53265a7a9825fe63ca0763c8aa0cde39d4f02ac42d55516a85b2d30` |
