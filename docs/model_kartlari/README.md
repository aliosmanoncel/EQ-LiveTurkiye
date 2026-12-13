# EQ-Live model kartları

**Amaç:** EQ-Live'daki her hesap modülünü tek bir sayfada anlatmak: ne yaptığı, hangi veriyi kullandığı, formülü, varsayımları, sınırları, nasıl test edildiği ve kaynakları. Esin kaynağı, OpenSHA'nın model bileşenlerini adlandırma ve belgeleme yaklaşımı (Field vd. 2003); kod alınmadı.

**Kurallar**
- Kartlar **yalnız belgedir**. Hesap kodunu değiştirmez; kodla çelişirse doğru olan koddur ve kart düzeltilir.
- Her kartta kodun yeri (fonksiyon adı) ve test dosyası yazılıdır.
- **Durum etiketi:** `doğrulanmış analiz`, `gösterge` ya da `deneysel araştırma`.

| Kart | Modül | Durum |
|---|---|---|
| [p30.md](p30.md) | Güncel Deprem Etkinliği Göstergesi | gösterge |
| [gr_poisson.md](gr_poisson.md) | Gutenberg–Richter, Mc, b ve Poisson olasılık paneli | doğrulanmış analiz |
| [b_zaman.md](b_zaman.md) | b-değerinin zaman içindeki değişimi, b(t) | doğrulanmış analiz (betimleyici) |
| [omori_utsu.md](omori_utsu.md) | Omori–Utsu artçı sönüm uyumu | doğrulanmış analiz |
| [gk74.md](gk74.md) | Gardner–Knopoff (1974) ayıklama | doğrulanmış analiz |
| [vs30.md](vs30.md) | Vs30 zemin katmanı | çıkarsanmış veri katmanı |
| [ftls.md](ftls.md) | Öncü şok trafik ışığı sistemi (FTLS) | deneysel araştırma |

Terimler için: [../sozluk.md](../sozluk.md)

## Kart şablonu
```
# <Modül adı>
Durum · Kodun yeri · Test
## Amaç
## Veri
## Yöntem ve formül
## Varsayımlar
## Sınırlar ve bilinen riskler
## Doğrulama
## Kullanıcıya gösterim
## Kaynaklar
## Sürüm geçmişi
```
