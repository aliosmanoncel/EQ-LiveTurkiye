# data/sinirlar — ülke sınırları (yalnız DD rozeti için)

- `turkiye_komsular_ne10m.geojson`
  - **Kaynak:** Natural Earth, 1:10m Cultural Vectors, Admin 0 – Countries. Dosya: `geojson/ne_10m_admin_0_countries.geojson`, nvkelso/natural-earth-vector deposu, `master` dalı.
  - **İndirme tarihi:** 2026-12-13. Ham dosya sha256 öneki: `239eec57ac17f100`.
  - **Lisans:** Kamu malı (Natural Earth, "public domain"). Atıf zorunlu değildir, ancak kaynak burada belirtilmiştir.
  - **Alınan ülkeler:** TUR, GRC, BGR, GEO, ARM, AZE, IRN, IRQ, SYR, CYP, CYN.
    - Natural Earth "de facto" sınırları kullanır.
    - CYN (Kuzey Kıbrıs) ayrı bir öğedir.
    - EQ-Live bir sınırın hukuki durumu hakkında görüş bildirmez.
  - **Sadeleştirme:** Douglas–Peucker, tolerans 0,002°. Hausdorff hatası ≤ 0,002° (≈ 0,2 km). Koordinatlar 5 ondalığa yuvarlandı. Üretilen dosyanın sha256 öneki: `e0ca905f1b16b171`.
  - **Kullanım:** Yalnız TBDY 2018 DD kodu rozetinin Türkiye içindeki ve sınırdan uzak bir noktada gösterilip gösterilmeyeceğine karar vermek için kullanılır (`index.html` içindeki `DD-ROZET` bloğu). Harita katmanı değildir; hesaplamalara girmez.
  - **Konum doğruluğu:** 1:10m ölçekte haritacılık doğruluğu yaklaşık 0,5 mm × 10.000.000 = 5 km'dir. Bu, haritacılıkta kullanılan genel bir kuraldır; Natural Earth'ün kendi beyanı değildir. Bu nedenle sınıra 5 km'den yakın noktalara DD kodu gösterilmez. Eşiğe, seçim belirsizliği (dokunma ya da GPS) eklenir.
