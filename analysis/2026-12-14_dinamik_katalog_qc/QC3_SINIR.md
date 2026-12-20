# QC-3 düzeltme 2 — USGS parça sınırlarının tam saniyeye hizalanması (2026-12-14)

## Bulgu (canlı USGS, kullanıcının Chrome'undan salt okuma sınaması)
USGS FDSN `starttime`/`endtime` değerlerini saniyeye aşağı yuvarlar; bitiş kapsayıcıdır. 6 bağımsız olayda:
bitiş = olay anı (ör. .613 ms) → 0 olay; bitiş = olay + 1 ms → 0; başlangıç = olay + 1 ms → 1 olay.
Eski bölme düzeni `[t0, mid]` + `[mid + 1 ms, t1]`, `mid` .999 ms'ye düşerse `(floor(mid), floor(mid) + 1 s)`
aralığını iki parçadan da dışarıda bırakıyordu (3 gerçek olayla doğrulandı: A = 0, B = 0, beklenen 1).

## Düzeltme
Bölme noktası `m = floor((t0 + (t1 − t0)/2) / 1 s) × 1 s`; parçalar `[t0, m]` ve `[m, t1]`. Kapsayıcı bitiş ve
saniye yuvarlamasıyla birleşim boşluksuzdur; yalnız tam `m.000` anındaki olaylar iki parçaya girer ve eventid
ile tekilleştirilir. İlk planlama ve yeniden bölme aynı fonksiyonu kullanır.

## Test (`scripts/tarayici/usgs_parcali_sinir_regresyon.js`, sahte servis gerçek saniye anlamını taklit eder)
| Senaryo | d5ff074 (önce) | düzeltme 2 (sonra) |
| --- | --- | --- |
| U1 40.000 rastgele ms | kayıp 0 | kayıp 0 |
| U2 .999 bölme + o saniyede 50 olay | **kayıp 50**, işaretsiz | **kayıp 0** |
| U3 bölme anında 20 olay | kayıp 0, 20 çift atıldı | kayıp 0, 20 çift atıldı |
| U4 25.000, sayım %60 | kayıp 0 | kayıp 0 |
| U5 100.000 | kayıp 0 | kayıp 0 |
| U6 90 dk'da 25.000, sayım %60 | kayıp 0 | kayıp 0 |
| U9 boş bölge | 0 olay, hata yok | 0 olay, hata yok |

Tüm senaryolarda: yabancı olay 0, sonuçta kalan çift 0. U7/U8 (sayım servisi hatası) düzeltme 3'ün konusu.

## Bilinen sınır (değiştirilmedi)
Kullanıcı aralığının bitişi `23:59:59Z`; saniye yuvarlaması nedeniyle son saniyedeki (`23:59:59.001–.999`)
olaylar her zaman dışarıda kalır. Bu davranış PR öncesinde de vardı; düzeltmek olay kümesini değiştireceği için
bu PR'da dokunulmadı.

## C1 ve C2 (PR #122 bağımsız incelemesi D1, D2) — 2026-12-19

**C1 (D1).** Toplam sayım 0 olduğunda `limit=1` doğrulama sorgusu yapılır. Bu sorgu başarısızsa (ağ hatası,
zaman aşımı, HTTP hatası, JSON olmayan yanıt, `features` dizisi olmayan yanıt) boş katalog kabul edilmez, açık
hata verilir. Gerçekten boş bölge yalnız doğrulama sorgusu başarılı yanıt verip 0 olay döndürdüğünde (200 + boş
liste, ya da FDSN `nodata` 204) kabul edilir. `count` alanı eksik, sayısal olmayan, negatif ya da tamsayı
olmayan bir değerse de doğrulama hatasıdır.

**C2 (D2).** İndirme sonunda tüm aralık yeniden sayılır. İndirilen benzersiz ham olay sayısı bundan azsa
**tek** kurtarma turu yapılır: plandaki tüm yaprak parçalar (sayımı 0 olup atlananlar dahil) yeniden sayılır;
yeniden sayımı ilk indirilenden fazla olan parçalar bir kez yeniden indirilir ve olaylar `eventid` ile birleştirilir
(var olan kayıt korunur; çift kayıt oluşmaz). Bu turdan sonra açık kapanmadıysa açık hata verilir ve eksik
katalogla analiz yapılmaz. Son sayım, yeniden sayım ya da yeniden indirme sırasında ağ / HTTP / zaman aşımı /
geçersiz yanıt hatası da açık hatadır. Olay listesinin sıralaması değişmedi (zamana göre artan).

**Bilinen sınır (C2 kapsamında bilerek bırakıldı).** Denetim yalnız SAYILARI karşılaştırır; olay kimlikleri tek tek
doğrulanmaz. İndirme sırasında kaynakta bir olay silinir ya da iki olay birleştirilirse sayım düşer; aynı anda
gerçekleşen gerçek bir kayıp bununla örtülebilir ("indirilen ≥ son sayım" görünür). Bu yöntem kaynaktaki her
değişikliği yakalamaz. Parça başına ek doğrulama, ek istek maliyeti nedeniyle bu PR'da yapılmadı (karar
2026-12-14).

| Senaryo (`usgs_parcali_sinir_regresyon.js`) | C2 öncesi (`4e0efb9`) | C2 sonrası |
| --- | --- | --- |
| U8 bir alt aralığın sayımı kalıcı 0 | eksik bayrağı (10.080 olay eksik), analiz Mc/b'siz sürer | açık hata ("hâlâ … olay eksik") |
| U12 indirme sırasında 7 olay eklenir | yanlış "eksik" (7) | hata yok, 7 olay kurtarıldı, kayıp 0, çift 0 |
| U13 bir olay her sorguda gelmiyor | eksik bayrağı | açık hata ("hâlâ 1 olay eksik") |
| U18 U13 + yeniden sayım HTTP 503 | eksik bayrağı | açık hata (yeniden sayım) |
| U19 U13 + yeniden indirme HTTP 503 | eksik bayrağı | açık hata (yeniden indirme) |
| U20 son sayım HTTP 503 | eksik bayrağı | açık hata (son sayım) |
