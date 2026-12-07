# Analiz manifesti standardı (İP1-a, sürüm 0.1 — taslak)

**Durum:** standart belgesi. Bu belge kod, veri, üretim eşiği veya iş akışı değiştirmez. Uygulayan araçlar (İP1-b ve sonrası) ayrı PR'larla ve ayrı onayla gelir.

**Temel ilke:** Her sonuç izlenebilir, her analiz tekrarlanabilir, her bilimsel iddia denetlenebilir olmalıdır.

---

## 1. Amaç ve kapsam

Bir **analiz**, belirli verilere belirli bir yazılım sürümüyle belirli bir yöntem ve parametre takımı uygulanarak üretilen sonuçlar bütünüdür. **Manifest**, bu bütünü başka bir araştırmacının aynı girdilerle yeniden üretebileceği ve denetleyebileceği biçimde tanımlayan tek bir JSON dosyasıdır.

Kapsam:
- **İlk aşama:** EQ-LiveTürkiye deposundaki **Python** analizleri. Örnekler: b-değeri, GK74 ayıklama, tamlık (Mc) denetimi.
- **Sonraki aşama:** Tarayıcı panelinden manifest dışa aktarma. Bu, İP1'in son aşamasında ayrıca değerlendirilecektir.
- **Kapsam dışı:** Haritanın canlı gösterimi. Ayrıca bir manifest **üretimdeki eşikleri ve hesap yöntemlerini değiştirmez**. Bir analizin sonucu ancak ayrı bir PR ve onayla üretime girebilir.

## 2. İlkeler ve bağlayıcı kurallar

Her ilke ölçülebilir bir kurala bağlanmıştır. İP1-b'deki denetim aracı bu kuralları uygulayacaktır.

| # | İlke | Kural |
|---|---|---|
| M1 | Veri kaynağı açık | Her girdi dosyası `veri[]` içinde kaynağı, lisansı, zaman kapsamı ve kayıt sayısıyla listelenir. Manifestte olmayan bir dosyayı okuyan analiz geçersizdir. |
| M2 | Bütünlük özet değerle doğrulanır | Her girdi ve çıktı için `sha256` zorunludur. Yeniden üretimde girdi özeti uyuşmazsa çalışma **başlamaz**. |
| M3 | Yazılım sürümü kayıtlı | `yazilim.commit` tam 40 karakterdir. `kirli_calisma_agaci` **false** olmalıdır; commit edilmemiş kodla üretilen sonuç manifest alamaz. Betik yolu ve özeti, Python ve paket sürümleri kaydedilir. |
| M4 | Yöntem ve parametreler eksiksiz | Sonucu etkileyen her parametre `yontem.parametreler` içinde açıkça yazılır; "varsayılan" bırakılmaz. Her yöntem en az bir kaynağa (DOI veya tam künye) bağlanır. |
| M5 | Gözlem, yorum ve sınırlılık ayrı | `gozlem`, `yorum` ve `sinirliliklar` ayrı alanlardır; `sinirliliklar` boş olamaz. **Sayısal sonuçlar** (ölçülen veya hesaplanan değerler) yalnız `gozlem` içinde yer alır ve bir çıktı dosyasına bağlanır. `yorum` maddeleri gözlemlere numarayla (`G1`, `G2`…) atıf yapar. Tanımlayıcılar sayısal sonuç sayılmaz; ayrıntı §4.6. |
| M6 | Aynı girdiyle yeniden üretilebilir | Belirlenimci analizler bayt düzeyinde aynı çıktıyı verir. Bayt eşitliği olası değilse tolerans `dogrulama.esitlik` içinde **önceden** beyan edilir. Rastgelelik içeren analizlerde `tohum` zorunludur. |
| M7 | Geçmiş değişmez | Bir manifest ve çıktıları yazıldıktan sonra **hiçbir zaman** düzenlenmez veya silinmez. Düzeltme ya da yeni yöntem, `onceki_analiz` alanıyla eskisine bağlanan **yeni** bir analizdir. Güvencenin sınırı: §10. |

## 3. Dizin düzeni (önerilen; İP1-b'de oluşturulacak)

```
analizler/
  2026-12-08_tamlik-mc-denetimi_0358588b/
    manifest.json     # bu standarda uygun, yazıldıktan sonra değişmez
    cikti/            # analizin ürettiği dosyalar (CSV, PNG, TXT)
    RAPOR.md          # isteğe bağlı; İP4'te manifestten üretilecek
```

- **Analiz kimliği:** `YYYY-AA-GG_kisa-ad_<ilk 8 hex>`. Son bölüm, birincil çıktının (`ciktilar[0]`) sha256 değerinin ilk 8 karakteridir. Kimlik bir kez verilir ve değişmez.
- **Yalnız sona ekleme:** `analizler/` dizini, arşivdeki D6 kuralına benzer bir denetimle korunur. Git HEAD'deki hiçbir manifest veya çıktı dosyası değiştirilemez ya da silinemez.

## 4. Manifest alanları

Zorunlu alanlar **kalın** yazılmıştır.

### 4.1 Üst düzey

| Alan | Tür | Açıklama |
|---|---|---|
| **`sema_surumu`** | dize | Bu belgenin sürümü (`"0.1"`). |
| **`analiz_kimligi`** | dize | Bkz. §3. |
| **`olusturma_zamani`** | dize | ISO 8601, UTC. |
| **`soru`** | dize | Analizin yanıtladığı soru, tek cümle. |
| `yazar` | dize | Kişi veya iş akışı adı. |
| `onceki_analiz` | dize | Bu analiz bir öncekini düzeltiyor ya da yeniliyorsa, öncekinin kimliği. |
| `degisiklik_nedeni` | dize | `onceki_analiz` varsa zorunlu. |

### 4.2 `veri[]` — girdiler (M1, M2)

| Alan | Açıklama |
|---|---|
| **`ad`**, **`yol`** | Depo köküne göre göreli yol. |
| **`tur`** | `katalog` \| `arsiv_anlik_goruntu` \| `harici` |
| **`kaynak`** | Ör. `"ISC (1900–1997) + EMSC (1998–)"`, `"AFAD apiv2"`. |
| **`lisans`** | `docs/VERI_LISANSLARI.md` ile tutarlı olmalı. |
| **`sha256`**, **`bayt`** | Dosyanın tamamı için. |
| **`kayit_sayisi`** | Analizin okuduğu kayıt sayısı. |
| **`zaman_kapsami`** | `{"baslangic": …, "bitis": …}` |
| `arsiv` | Ham arşivden okunuyorsa: gün listesi ve İP2'de tanımlanacak toplu özet. Bkz. §7. |

### 4.3 `yazilim` (M3)

| Alan | Açıklama |
|---|---|
| **`depo`** | `aliosmanoncel/EQ-LiveTurkiye` |
| **`commit`** | 40 karakter. |
| **`kirli_calisma_agaci`** | Her zaman `false`. |
| `surum` | Varsa etiket veya DOI'li sürüm, ör. `"1.0.0"` (10.5281/zenodo.24947011). Commit'ten sonraki bir canlı geliştirme, bu sürümün içeriği gibi gösterilmez. |
| **`betik`** | `{"yol": …, "sha256": …, "komut": …}` |
| **`ortam`** | `{"python": …, "paketler": {"numpy": …}, "isletim_sistemi": …}` |
| `tohum` | Rastgelelik varsa zorunlu. |

### 4.4 `yontem` (M4)

| Alan | Açıklama |
|---|---|
| **`ad`** | Ör. `"MAXC+0.2; GFT %90/%95"`. |
| **`kaynaklar`** | DOI veya tam künye listesi. |
| **`parametreler`** | Sonucu etkileyen her değer. Asgari olarak `zaman_araligi`, `bolge`, `buyukluk` (§5), `kutu_genisligi` ve uygulanmışsa `ayiklama`. |

### 4.5 `ciktilar[]`

`{"yol", "sha256", "tur", "aciklama"}`. Analizin ürettiği her dosya listelenir. `ciktilar[0]` birincil çıktıdır.

### 4.6 Bilimsel bölümler (M5)

| Alan | Biçim | İçerik |
|---|---|---|
| **`gozlem`** | `[{"no": "G1", "metin": …, "cikti": …}]` | Ölçülen ve hesaplanan olgular. `no` benzersizdir (`G` + sayı). `cikti`, `ciktilar[].yol` değerlerinden biri olmalıdır. |
| `yorum` | `[{"metin": …, "dayanak": ["G1"]}]` | Gözlemlerden çıkarılan anlam. `dayanak` boş olamaz ve var olan gözlem numaralarını gösterir. Metin sayısal sonuç içermez. |
| **`sinirliliklar`** | `[dize]`, en az 1 | Yöntemin, verinin ve kapsamın bilinen sınırları. |

**Sayısal sonuç ile tanımlayıcı ayrımı.** M5'teki "sayı yalnız gözlemde" kuralı yalnızca ölçülen veya hesaplanan değerleri kapsar. Örnekler: Mc, b-değeri, olay sayısı, oran, yüzde, fark, kestirim, eşikle karşılaştırılan değer. Aşağıdakiler tanımlayıcıdır ve `yorum` ile `sinirliliklar` içinde serbestçe kullanılabilir:

| Tanımlayıcı | Örnek |
|---|---|
| Tarih ve dönem adı | `1980–1989`, `2026-12-08` |
| Gözlem numarası | `G1` |
| Analiz kimliği, commit, sürüm | `2026-12-08_tamlik-mc-denetimi_0358588b`, `3a9ea8d`, `1.0.0` |
| Yöntem adı ve sabit adlandırma | `MAXC+0.2`, `GFT %90`, `GK74` |
| Kaynak künyesi ve DOI | `Wiemer & Wyss (2000)`, `10.1785/0220200231` |
| Bölüm ve tablo numarası | `§6`, `Tablo 2` |

Bu ayrımın bir kısmını JSON Schema denetleyebilir: alanların varlığı, `G` numarası biçimi, boş olmama. Gözlem–çıktı ve yorum–gözlem atıflarının çözülmesi ile yorum metninde sayısal sonuç aranması ise İP1-b'deki denetim aracının işidir (§9).

### 4.7 `dogrulama` (M6)

| Alan | Açıklama |
|---|---|
| **`esitlik`** | `"bayt"` veya `{"sayisal_tolerans": 1e-9, "alanlar": […]}`. Analizden **önce** yazılır. |
| `testler` | Çalıştırılan testler ve sonuçları. |
| `yeniden_uretim` | Her yeniden üretim denemesi ayrı bir kayıt olarak **sona eklenir**: tarih, ortam, sonuç. Manifestin kendisi değişmez; bu kayıtlar `analizler/<kimlik>/yeniden_uretim.jsonl` dosyasında tutulur. |

## 5. Büyüklük ölçeği kuralları

Bu kurallar kullanıcının 2026-12-08 kararına dayanır.

1. **Ham katalog:** Analiz `mtype` alanına göre ayrılır (Ms, mb, Md, ML, Mw). Farklı türler aynı dağılımda birleştirilmez. `parametreler.buyukluk` şu biçimde yazılır: `{"olcek": "ham_tur_bazli", "alan": "mag", "turler": ["mb"]}`.
2. **ISC-GEM Mw:** Bağımsız karşılaştırma ve doğrulama içindir. Biçimi: `{"olcek": "iscgem_mw", "alan": "mw_iscgem"}`.
3. **Ayrı analizler:** Ham ve ISC-GEM sonuçları **aynı manifestte birleştirilmez**. Karşılaştırma, iki analizi `veri[]` içinde girdi olarak gösteren üçüncü bir analizdir.
4. **Tarihsel istisna:** Türü karışık `mag` alanı yalnız geçmiş sonuçları yeniden üretmek için kullanılabilir (ör. §8'deki örnek). Bu durumda `"olcek": "karisik_tarihsel"` yazılır ve `sinirliliklar` içinde açıkça belirtilir.

## 6. Yeniden üretim prosedürü

1. Depo, `yazilim.commit` üzerine alınır.
2. `veri[]` içindeki her dosyanın sha256 değeri hesaplanır. Bir uyuşmazlık varsa çalışma durur ve uyuşmazlık raporlanır (M2).
3. `yazilim.betik.komut` aynı parametrelerle çalıştırılır.
4. Çıktılar `dogrulama.esitlik` kuralına göre karşılaştırılır.
5. Sonuç ("eşit" ya da "fark: …") `yeniden_uretim.jsonl` dosyasına sona eklenir. **Fark gizlenmez ve manifest düzeltilmez.** Fark bir hata gösteriyorsa düzeltme, yeni bir analizdir (M7).

Ortam farkı (Python veya paket sürümü) tek başına başarısızlık sayılmaz. Ancak kaydedilir ve tolerans dışındaki her fark raporlanır.

## 7. Arşivle ilişki (İP2'ye bağlantı)

Ham arşiv (`docs/ARSIV.md`) bu standardın veri temelidir:
- Her arşiv satırı kendi içerik özetini (`icerik_ozeti`) taşır ve D1–D6 denetimleriyle korunur.
- **Revizyon kaydı (F4) mevcut tasarımda büyük ölçüde zaten vardır.** Aynı kimlik farklı içerikle gelirse eski satır korunur, yeni satır `surum+1` ve `onceki_ozet` ile eklenir; D5 bu zinciri denetler. İP2'deki F4 işi bu nedenle yeni bir saklama mekanizması değil, değişiklik zamanının ve alan farklarının **raporlanması** olacaktır. Bu tespit, İP2 süre tahminini aşağı çekebilir.
- İP2'de tanımlanacak aylık **arşiv anlık görüntüsü** (dosya listesi, dosya özetleri, toplu özet) bir analizde `veri[].tur = "arsiv_anlik_goruntu"` olarak kullanılacaktır. Anlık görüntüler depoda kalır; Zenodo'ya yüklenmez (kullanıcı kararı, 2026-12-08).

## 8. Örnek: #89 tamlık denetimi

Bu örnek gerçek değerlerle doldurulmuştur. Henüz `analizler/` dizinine yazılmamıştır; dizin İP1-b ile oluşturulacaktır.

```json
{
  "sema_surumu": "0.1",
  "analiz_kimligi": "2026-12-08_tamlik-mc-denetimi_0358588b",
  "olusturma_zamani": "2026-12-08T00:00:00Z",
  "soru": "Tablo 2 sorgu eşikleri, veriden kestirilen Mc değerlerinin altında kalıyor mu?",
  "veri": [{
    "ad": "Birleşik tarihsel katalog",
    "yol": "data/eq_historical.json",
    "tur": "katalog",
    "kaynak": "ISC (1900–1997) + EMSC (1998–)",
    "lisans": "kaynakların koşulları; docs/VERI_LISANSLARI.md",
    "sha256": "bd303aa30a17ae590073cfe664fd58c87cf93ed643cdb8374aa33c27a6d7545b",
    "kayit_sayisi": 88333,
    "zaman_kapsami": {"baslangic": "1900-01-01", "bitis": "2026-09-14"}
  }],
  "yazilim": {
    "depo": "aliosmanoncel/EQ-LiveTurkiye",
    "commit": "3a9ea8da9a6e5a3c5e8f4d981e332a1cbeef1939",
    "kirli_calisma_agaci": false,
    "betik": {
      "yol": "docs/arastirma/tamlik_mc_kontrol.py",
      "sha256": "f7d0d0eac254f4b3321b94b4a69c0bd4d7fc0002b5c44e46d9b2c5f55a140cbd",
      "komut": "python docs/arastirma/tamlik_mc_kontrol.py data/eq_historical.json"
    },
    "ortam": {"python": "3.13.18", "paketler": {"numpy": "2.5.3"}, "isletim_sistemi": "Linux"}
  },
  "yontem": {
    "ad": "MAXC+0.2; GFT %90/%95",
    "kaynaklar": ["Wiemer & Wyss (2000), BSSA 90(4), 859–869", "Woessner & Wiemer (2005), BSSA 95(2), 684–698"],
    "parametreler": {
      "zaman_araligi": [[1900,1965],[1965,1980],[1980,1990],[1990,1998],[1998,null]],
      "bolge": {"bbox": [33, 45, 23, 48]},
      "buyukluk": {"olcek": "karisik_tarihsel", "alan": "mag"},
      "kutu_genisligi": 0.1,
      "gft_asgari_olay": 50,
      "ayiklama": "yok"
    }
  },
  "ciktilar": [{"yol": "cikti/mc_tablosu.tsv", "sha256": "0358588b8e550802b928c956eb39d2e9a01a6e7174bbd4fb4e75f19088e95a3f", "tur": "tsv", "aciklama": "Dönem başına n, MAXC+0.2, GFT %90/%95"}],
  "gozlem": [
    {"no": "G1", "metin": "1980–1989: sorgu eşiği 4.0; GFT %90 = 4.4; MAXC+0.2 = 4.6", "cikti": "cikti/mc_tablosu.tsv"},
    {"no": "G2", "metin": "1900–1964: sorgu eşiği 5.5; MAXC+0.2 = 5.8; GFT %90 ölçütüne ulaşılmadı (n = 173)", "cikti": "cikti/mc_tablosu.tsv"}
  ],
  "yorum": [
    {"metin": "1980–1989 ve 1900–1964 dönemlerinde sorgu eşiği, veriye dayalı kestirimlerin altında kalmaktadır; bu dönemlerin istatistikleri eksik kayıttan etkilenebilir.", "dayanak": ["G1", "G2"]}
  ],
  "sinirliliklar": [
    "Katalog sorgu eşiğinde kesildiği için kestirim eşiğin altına inemez.",
    "Büyüklük türleri karışık (karisik_tarihsel); bölgesel ayrım yok."
  ],
  "dogrulama": {"esitlik": "bayt"}
}
```

Örnekteki `commit`, betiğin ana dala girdiği birleştirme commit'idir (#89). Betiğin bu commit'teki sha256 değeri yukarıdaki `betik.sha256` ile aynıdır. Gerçek manifestlerde bu alanı elle değil, İP1-b aracı yazacaktır.

## 9. Kararlar (2026-12-08) ve JSON Schema gereksinimleri

İP1-b öncesindeki üç soru kullanıcı tarafından karara bağlandı:

| Konu | Karar |
|---|---|
| Birincil çıktı | Her zaman makinece okunur bir tablo (TSV/CSV). Grafikler ek çıktıdır. |
| `analizler/` konumu | Depo kökü. Analiz sonuçları ham veriden ayrı tutulur. |
| JSON Schema | Evet: `docs/analiz_manifesti.schema.json`, İP1-b ile eklenecek. |

Hedef dizin:

```
EQ-LiveTurkiye/
├── analizler/<analiz_kimligi>/{manifest.json, cikti/, RAPOR.md, yeniden_uretim.jsonl}
└── docs/{ANALIZ_MANIFESTI.md, analiz_manifesti.schema.json}
```

**Şemanın asgari kapsamı (İP1-b kabul ölçütü).** Şema yalnızca biçimi değil, içeriğin asgari geçerliliğini de denetler:

| Denetim | Kural |
|---|---|
| Zorunlu alanlar | §4'te kalın yazılan her alan `required` olarak tanımlanır. |
| Türler | Her alanın türü tanımlanır; bilinmeyen üst düzey alanlar reddedilir (`additionalProperties: false`). |
| Boş değer | Zorunlu dizeler `minLength: 1`. `veri`, `ciktilar`, `gozlem` ve `sinirliliklar` en az bir öğe içerir. Bir `yorum` maddesinin `dayanak` listesi boş olamaz. |
| SHA-256 | `^[0-9a-f]{64}$` |
| Commit | `^[0-9a-f]{40}$` |
| Temiz çalışma ağacı | `kirli_calisma_agaci` için `const: false` |
| Ölçek | `buyukluk.olcek` ∈ {`ham_tur_bazli`, `iscgem_mw`, `karisik_tarihsel`}. `ham_tur_bazli` ise `turler` zorunludur. |
| Gözlem numarası | `^G[0-9]+$` |
| Değişiklik gerekçesi | `onceki_analiz` varsa `degisiklik_nedeni` zorunludur (`dependentRequired`). |
| Analiz kimliği | `^[0-9]{4}-[0-9]{2}-[0-9]{2}_[a-z0-9-]+_[0-9a-f]{8}$` |

**Şemanın denetleyemeyeceği ve İP1-b aracının denetleyeceği kurallar:**
- `gozlem[].cikti` gerçekten `ciktilar[]` içinde var mı?
- `yorum[].dayanak` numaraları var olan gözlemlere mi işaret ediyor?
- Kimliğin son 8 karakteri birincil çıktının özetiyle uyuşuyor mu?
- Dosya özetleri ve commit gerçekten doğru mu?
- `yorum` metninde sayısal sonuç var mı? Bu denetim §4.6'daki tanımlayıcı istisnalarıyla yapılır; şüpheli durumlar uyarı olarak raporlanır, otomatik silinmez.
- `analizler/` için yalnız sona ekleme kuralı (M7).

## 10. Değişmezlik iddiasının sınırı

Bu standart ve denetleyicisi (`scripts/analiz_dogrula.py`) **kriptografik değiştirilemezlik kanıtı sunmaz.** Sağladıkları güvence ve sınırları şunlardır:

| Ne denetlenir | Nasıl | Sınırı |
|---|---|---|
| Girdi, betik ve çıktı dosyalarının manifestle tutarlılığı | sha256 karşılaştırması (T4–T6) | Manifestin **kendisi** de değiştirilirse, yeni özetlerle tutarlı görünebilir. |
| Manifestin ve çıktıların sonradan değiştirilmemesi | Her dosya, `analizler/` dizinine **ilk eklendiği commit'teki** içerikle karşılaştırılır; geçmişte eklenip sonradan commit ile silinen ya da taşınan dosyalar da yakalanır (T7) | Güvence git geçmişine dayanır. Geçmiş yeniden yazılırsa (zorla push, rebase) T7 bunu tek başına yakalayamaz. |
| Girdi ve betiğin tarihsel içeriği | Dosyalar güncel çalışma ağacından değil, kayıtlı commit'in git nesnelerinden okunur | Git'in kendi nesne özetleri (SHA-1) bütünlüğe katkı verir, ama bir zaman damgası hizmeti değildir. |

Daha güçlü bir güvence için şunlar ayrıca gerekir; bu standart bunları **sağlamaz**:
- korumalı ana dal (zorla push yasağı)
- dış bir zaman damgası (ör. DOI'li bir arşiv sürümü)
- imzalı commit

Bu nedenle "değişmez" ifadesi bu belgede **"değişiklik denetlenebilir ve yakalanır"** anlamında kullanılır, "değiştirilemez" anlamında kullanılmaz.

## 11. Yol güvenliği

- Manifestteki girdi, betik ve çıktı yolları depo içi göreli yollardır. Mutlak yol, `..` bileşeni ve ters bölü reddedilir. Bu kural hem şemada hem denetleyicide uygulanır; şema hatası olsa bile denetleyici güvensiz yolu okumaz.
- Girdi ve betik, kayıtlı commit'in git nesnelerinden okunur. Commit ağacındaki sembolik bağlantılar reddedilir. Çalışma ağacındaki bir dosya, sembolik bağlantıysa ya da depo dışına işaret ediyorsa okunmaz.
- Çıktılar yalnızca analiz dizini içinden okunur. Sembolik bağlantı izlenmez.
