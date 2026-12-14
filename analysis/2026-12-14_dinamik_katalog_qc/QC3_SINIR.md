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
