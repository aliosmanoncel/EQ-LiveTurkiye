# P30: Konum merkezli dinamik Poisson olasılık göstergesi

**Tarih:** 2026-12-13. **Amaç:** sismolojinin toplumsal katkısını görünür kılmak. Vatandaş seçtiği noktanın 100 km çevresindeki güncel deprem etkinliğinden türetilen bir olasılık göstergesini, hesabın bütün ayrıntısıyla birlikte görür.

> **Deprem tahmini değildir.** Son bir yıllık etkinlikten, b = 1 ve sabit oranlı Poisson varsayımıyla türetilen dinamik bir göstergedir; her güncellemede yeniden hesaplanır.

## 1. Tanım (kullanıcı kararı, 2026-12-13 01:47 TSİ)

| | Değer |
|---|---|
| Sabit | b = 1 · R = 100 km · M = 7 · **Tobs = son 365 gün** · **T = 30 yıl** |
| Değişken | a: noktanın 100 km çevresindeki son 1 yıllık etkinlikten, tamlığı doğrulanmış GR aralığından |
| Hesap | log₁₀ λ₇ = a − 7 ;  λ₇ = 10^(a−7) ;  P30 = 1 − exp(−30·λ₇) |

- **Tobs ve T ayrı kavramlardır.** Tobs, a'nın kestirildiği gözlem penceresidir. T ise herhangi bir 30 yıllık süredir; 2026–2056 gibi takvimsel bir aralık değildir.
- Son bir yılda M ≥ 7 olmaması olasılığın sıfır olduğu anlamına gelmez. a, doğrudan M ≥ 7 sayısından değil, Mc üzerindeki GR dağılımından kestirilir.

## 2. Uygulama

**a kestirimi**
- Dairede son 365 gündeki olaylar alınır.
- Mc = max(bölge Mc, yerel Mc). Her ikisi de MAXC + 0.2 (Wiemer & Wyss 2000). Yerel Mc yalnız ≥ 50 olayda hesaplanır.
- N = N(M ≥ Mc).
- a = log₁₀(N / Tobs[yıl]) + b·(Mc − Δm/2). Δm/2 düzeltmesi 0.1 ızgarasındaki sayımın alt sınırı içindir.

**Belirsizlik**
- N için kesin Poisson %95 aralığı (Garwood). Sayımın Poisson modeli için bkz. Greenhough & Main (2008).
- Bu aralık λ₇ ve P30'a taşınır.
- b sabit olduğundan b belirsizliği aralığa **girmez**. Gerçek b ≠ 1 ise λ₇, 10^((b−1)(7−Mc)) çarpanıyla değişir. Mc = 2.5 ve b = 0.9 için bu yaklaşık 3 kat, b = 1.1 için yaklaşık 1/3'tür.

**Güvenilirlik etiketi (seçim)**
- N ≥ 50: "yeterli"
- 10–49: "düşük"
- < 10, ya da katalog çekimi eksik: "güvenilir değil"

**Kapsam:** 100 km dairesi katalog sınırları (33–44°K, 23.5–47.5°D) içinde değilse sonuç "kapsam dışı".

**Katalog:** `data/eq_annual_tr.json`, yeni ve ayrı bir veri ürünü.
- EMSC FDSN, son 365 gün, M ≥ 2.0.
- 5 günlük parçalarla çekilir; çekim raporu ve "tam" bayrağı dosyaya yazılır.
- Ham büyüklük kullanılır, dönüşüm yapılmaz (veri hattı kuralı). Kümelenme giderilmez.
- Neden ayrı dosya: mevcut `eq_annual.json` küresel ve M ≥ 4.5. 100 km'lik dairede genellikle birkaç olay içeriyor; bununla tamlığı doğrulanmış bir GR aralığı kurulamaz.

**Arayüz**
- "📍 Daire bölge" paneline (🎯 Yakınımdaki depremler ve uzun basış) ayrı bir **📈 P30** bloğu eklendi. Blok, panelin merkezini MutationObserver ile izler.
- Mevcut fonksiyonlar değiştirilmedi: `index.html` farkı yalnız ekleme (101 satır, `P30-BASLA … P30-BITIR`).
- Konum izni davranışı değişmedi: konum yalnız 🎯'e basılınca istenir, ~10 km yuvarlanır ve tarayıcıda kalır.

**Şeffaflık tablosu ("Hesap ayrıntısı"):** merkez, R, Tobs tarihleri, Mc (bölge / yerel), N (ve dairedeki tüm olaylar), b, a, λ₇, ortalama dönüş süresi, T, yöntem, katalog.

## 3. Bilinen sınırlamalar

1. **Kümelenme:** son bir yıldaki artçı dizileri (ör. 2023 Kahramanmaraş bölgesinde süren etkinlik) a'yı ve P30'u yükseltir. Gösterge "güncel etkinlik" ölçer, uzun dönem tehlike değil.
2. **b = 1 varsayımı ve uzun dışa kestirim:** Mc ≈ 2.5'ten M 7'ye 4.5 birimlik dışa kestirim yapılıyor. b'deki küçük farklar sonucu katlarca değiştirir (Bölüm 2).
3. **Ham ve karışık büyüklük türleri:** Türkiye'de EMSC kayıtları çoğunlukla ML ve genel "m" türünde; hedef M 7 ise pratikte Mw ölçeğindedir. Dönüşüm yapılmadığı için ölçek tutarsızlığı var.
4. **Poisson varsayımı:** sabit oran ve olayların bağımsızlığı varsayılıyor.
5. **Bir yıllık pencere:** sessiz ama tehlikeli bölgelerde (uzun yinelenme aralıklı faylar) gösterge düşük çıkabilir. Bu nedenle ulusal tehlike haritasının (TDTH) yerini tutmaz.

## 4. Testler

**Python ve JS (15/15 geçti, `scripts/p30/test_p30.py`)**
- Poisson aralığı: tablo değerleri ve scipy ki-kare ile eşitlik.
- Formül elle hesaplanmış değerle aynı.
- T yalnız olasılığı değiştiriyor; λ₇ ve a sabit kalıyor (Tobs ≠ T).
- 365 günden eski olaylar sayılmıyor.
- Bilinen oranlı yapay katalogda λ₇ geri kazanılıyor; %95 aralığının kapsama oranı 0.90–0.99 arasında (200 tekrar).
- Güvenilirlik eşikleri; sıfır olay; eksik katalog; kapsam dışı; Mc'nin bölge Mc'sinin altına düşmemesi.
- **JS ↔ Python eşitliği:** `index.html` içindeki blok Node ile çalıştırılıyor; 6 durumda a, λ₇ ve P30 göreli farkı 1e-9 altında, aralıklar 1e-6 altında.

**Tarayıcı duman testi (Playwright, yapay fikstür)**
- 🎯 akışında blok paneli bozmadan ekleniyor.
- Kapsam dışı noktada doğru mesaj çıkıyor.
- P30 kaynaklı JS hatası yok.

**CI (`p30-katalog.yml`):** PR'da testler ve gerçek EMSC ile kuru çalışma; 10 şehir için P30 özeti iş akışı özetinde.

## 5. Sonraki adımlar (onay gerektirir)

- Ekte önerilen **değişken R ve T** modülü (R: 25–200 km, T: 1–100 yıl): bu PR'da sabit tanım uygulandı; değişken sürüm ayrı karar.
- Arama kutusu ("searchLocation") açılır penceresine P30 eklenmesi.
- Kümelenmesi giderilmiş (GK74 / Reasenberg) sayımın ayrıca gösterilmesi.

## 6. Kaynaklar

- Gutenberg, B., Richter, C. F. (1944). Frequency of earthquakes in California. *BSSA* 34, 185–188.
- Chang vd. (2025). b-Value evaluation and applications to seismic hazard assessment (GR biçimi log N(M ≥ Mc) = a − bM; Zotero).
- Wiemer, S., Wyss, M. (2000). *BSSA* 90(4), 859–869. doi:10.1785/0119990114 (MAXC).
- Greenhough, J., Main, I. G. (2008). A Poisson model for earthquake frequency uncertainties in seismic hazard analysis. *GRL* 35, L19313. doi:10.1029/2008GL035353 (Zotero).
- Doyle vd. (2019). Communicating model uncertainty for natural hazards: a qualitative systematic thematic review (belirsizliğin iletilmesi; Zotero).
- Garwood, F. (1936). Fiducial limits for the Poisson distribution. *Biometrika* 28, 437–442.
