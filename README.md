# EQ-LiveTurkiye — Live Seismic Heat Map

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24947010.svg)](https://doi.org/10.5281/zenodo.24947010)

**Interactive earthquake heat map for the Euro-Mediterranean region, powered by EMSC data.**

🔴 **Live demo:** [aliosmanoncel.github.io/EQ-LiveTurkiye](https://aliosmanoncel.github.io/EQ-LiveTurkiye/)

---

## Features

- **Seismic heat map** — magnitude-weighted density visualization (EMSC does not currently provide this)
- **Active fault overlay** — MTA 2026 Turkey active fault database (12,963 fault segments; Elmacı et al., Özel Yayın Serisi-60), color-coded by fault type (strike-slip / normal / thrust)
- **Magnitude-scaled circles** — color and size by magnitude class (Minor → Major)
- **EMSC WebSocket live stream** — real-time earthquake events as they are reported
- **Time windows** — Last 1h / 24h / 48h / 1 week
- **Auto-refresh** — GitHub Actions fetches EMSC FDSN data every hour and updates the repository

## Coverage

Follows EMSC monitoring area: **10–75°N, 45°W–120°E** (Euro-Mediterranean + Middle East + Central Asia)

## Data Sources

| Source | Usage |
|--------|-------|
| [EMSC SeismicPortal FDSN](https://www.seismicportal.eu/fdsnws/event/1/) | Historical earthquake catalog (M≥2.0, auto-updated hourly) |
| [EMSC WebSocket](wss://www.seismicportal.eu/standing_order/websocket) | Real-time live event stream |
| [MTA Active Fault Map 2026](https://github.com/aliosmanoncel/fay-yolu-aricilik-veri-bankasi) | Turkey active fault GeoJSON — Elmacı et al., Özel Yayın Serisi-60 |
| [USGS Global Vs30 Mosaic](https://doi.org/10.5066/P1NV6UNM) | VS30 layer (25–45°E, 34–43°N, 30″) shown as an *approximate* ZA–ZE indicator from TBDY 2018 Vs30 thresholds (not a TBDY site classification; ZE only as a candidate) with click query; slope-based proxy in Türkiye (Wald & Allen 2007); **not a site measurement**; **not linked to the Hazard layer** — that layer is the official *AFAD Türkiye Deprem Tehlike Haritası* (PGA, 475-yr; reference ground Vs30 = 760 m/s) shown via the AFAD/ÇŞB TUCBS WMS service, not an EQ-Live computation; public domain |

## Large/Excluded Data Files

Some source data files are intentionally **excluded from git** (see `.gitignore`) — this is a deliberate data-management decision, not a missing or forgotten file. If a file below isn't present locally, regenerate it with its download script.

| File | Source | Produced by | Role | Git policy |
|------|--------|-------------|------|------------|
| `data/eshm20_catalogue_declustered.dbf` | ESHM20 Unified Declustered Catalogue v02a — Danciu et al. (2021), EFEHR Technical Report 001 | `scripts/_download_eshm20_cat.py` | Source/intermediate data — full pan-European catalog (~59,599 events, 113MB). `index.html` never reads this file directly. | Excluded — exceeds GitHub's 100MB limit; regenerate locally if needed. |
| `vs30/vs30_mosaic.tif` (USGS `vs30.zip`, ~1 GB package) | USGS Global Vs30 Mosaic (2025), doi:10.5066/P1NV6UNM | `scripts/build_vs30_layer.py --tif` | Source data — global 30″ mosaic (43201×16801, int32). `index.html` never reads it. | Excluded — exceeds GitHub limits. Derived clip `data/vs30_usgs_clip.npz` (2.4 MB), `data/vs30_usgs_sinif.png` (0.3 MB, map) and `data/vs30_usgs_deger.png` (2.7 MB, point query, loaded on first click) are committed. |

**Source vs. derived output:** the `.dbf` above is EFEHR's original data, not ours. `data/eshm20_turkey_historical.json` — this project's own filtered subset (Turkey + surroundings, M≥4.0), produced from that `.dbf` by the same script — **is** committed (small, git-friendly). Keep this distinction when adding similar large source datasets: the raw/source file stays out of git, the processed/derived output goes in.

## VS30 Tabanlı Zemin Özellikleri Haritası (VS30-based ground-condition layer)

Earthquake data in EQ-Live (EMSC, USGS) are **global**. The VS30 ground-condition layer is added **region by region**; **Türkiye and surroundings is the first case study** (chosen partly because the global USGS mosaic is ~1 GB and is clipped per region).

- **Registry:** `data/vs30_regions.json` lists regions (`meta`, `class_png`, `value_png`). `index.html` reads the registry; adding a region needs **no code change**.
- **Build a region:** `python scripts/build_vs30_layer.py --tif vs30/vs30_mosaic.tif --region <id> --bbox MINLON MINLAT MAXLON MAXLAT`, then add the printed entry to the registry.
- **UI:** layer panel → "🧱 VS30 Tabanlı Zemin Özellikleri Haritası"; click a point (or 📍 own location, shared with 🎯) for an *approximate* ZA–ZE indicator, VS30 (m/s) and the TBDY 2018 Table 16.1 description; 🔗 share (point rounded to 0.01°).
- **Scientific limits (kept visible in the UI):** slope-based proxy (Wald & Allen 2007), not a site measurement; not a TBDY classification (ZE only as a candidate; ZF out of scope); regional indicator — not a parcel site investigation or a building performance assessment; **not linked to the Hazard layer** — that layer is the official *AFAD Türkiye Deprem Tehlike Haritası* (PGA, 475-yr; reference ground Vs30 = 760 m/s) shown via the AFAD/ÇŞB TUCBS WMS service, not an EQ-Live computation.

## How it works

```
GitHub Actions (every hour)
  └── scripts/eq_fetch_turkey.py
        └── EMSC FDSN → data/turkey_eq.json (committed to repo)
              └── index.html reads via raw.githubusercontent.com (no CORS)
```

## Doğrulama — GK74 (bağlamlı, Faz 1)

Bağlamlı GK74 davranışı fixture tabanlı donmuş referansla tanımlıdır (`GK74_VERSION = gk74-ctx-frozen-2026-10-06`). Kurallar ve doğrulama: `WORKFLOW.md` → 1D; komut: `python scripts/validate_gk74_parity.py --context scripts/fixtures/gk74_ctx_*_ref_*.json`.

## Author

**Prof. Dr. Ali Osman Öncel**  
Istanbul University–Cerrahpaşa, Department of Geophysics  
ali.oncel@iuc.edu.tr

*Contribution to EMSC open seismological data visualization.*

## Scientific Citation, DOI and Software License / Bilimsel Atıf, DOI ve Yazılım Lisansı

**1. Academic record / Akademik kayıt**

- Zenodo Concept DOI (all versions / tüm sürümler): [10.5281/zenodo.24947010](https://doi.org/10.5281/zenodo.24947010)
- Version DOI (v1.1.0): [10.5281/zenodo.25442380](https://doi.org/10.5281/zenodo.25442380)
- Previous version / Önceki sürüm (v1.0.0): [10.5281/zenodo.24947011](https://doi.org/10.5281/zenodo.24947011)
- GitHub: [aliosmanoncel/EQ-LiveTurkiye](https://github.com/aliosmanoncel/EQ-LiveTurkiye)

**2. How to cite / Nasıl atıf verilir? (APA 7)**

> Öncel, A. O. (2026). *EQ-LiveTürkiye: canlı sismisite haritası ve AFAD–EMSC ham katalog arşivi* [EQ-LiveTürkiye: Live seismicity map and archive of raw AFAD–EMSC earthquake catalogues] (Version 1.1.0) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.25442380

The title is the original (Turkish) title of the Zenodo record; the English translation in square brackets follows APA 7. / Başlık Zenodo kaydındaki özgün başlıktır; köşeli parantez içindeki İngilizce çeviri APA 7'ye göre eklenmiştir.

Machine-readable metadata: [`CITATION.cff`](CITATION.cff) (GitHub "Cite this repository").

**3. Which DOI? / Hangi DOI kullanılmalı?**

| Use / Kullanım | DOI |
|---|---|
| General project citation; always resolves to the latest version / Genel proje atfı | Concept DOI · 10.5281/zenodo.24947010 |
| A specific version, for reproducibility / Belirli sürüme atıf | Version DOI · 10.5281/zenodo.25442380 (v1.1.0) |

**4. Software license / Yazılım lisansı**

MIT License, see [`LICENSE`](LICENSE). It sets the terms for using, modifying and distributing the source code. The usage terms of earthquake catalogues and other third-party data must be assessed separately: they are not covered by MIT and keep their own licenses (e.g. ISC-GEM CC BY-SA 3.0, GSRM CC BY-NC-SA 3.0 non-commercial, EPICA CC BY 4.0, USGS public domain). See [`docs/VERI_LISANSLARI.md`](docs/VERI_LISANSLARI.md).

**5. Source code and documentation / Kaynak koduna ve belgelere erişim**

[EQ-LiveTurkiye GitHub Repository](https://github.com/aliosmanoncel/EQ-LiveTurkiye) · [Zenodo record](https://zenodo.org/records/25442380) · [Technical methodology report / Teknik metodoloji raporu](https://aliosmanoncel.blogspot.com/p/eq-live-turkiye-technical-report.html) (the report documents the software; it has no DOI of its own — cite the software DOI)

The same information is shown in the live app (bottom bar → "📑 Atıf · DOI · Lisans" / "📑 Cite · DOI · License", with a TR/EN switch; direct links [`#atif`](https://aliosmanoncel.github.io/EQ-LiveTurkiye/#atif) (Turkish) and [`#cite`](https://aliosmanoncel.github.io/EQ-LiveTurkiye/#cite) (English)) and in the methodology report.
