# Harici araç kapsam poligonu üretimi (EETIP P4). Kullanım:
#   python scripts/build_tool_coverage.py ne_10m_admin_0_countries.geojson data/coverage_turkiye_ne10m.geojson
# Girdi: Natural Earth 1:10m Admin 0 (kamu malı). Gerekir: shapely>=2.
import json, sys
from shapely.geometry import shape, mapping, Point
from shapely.ops import unary_union
src, dst = sys.argv[1], sys.argv[2]
d = json.load(open(src))
feats = {f['properties'].get('ADM0_A3'): f for f in d['features']}
tur = shape(feats['TUR']['geometry'])
nb_codes = ['GRC','BGR','GEO','ARM','AZE','IRN','IRQ','SYR','CYP','CYN','CNM']
nb = unary_union([shape(feats[c]['geometry']) for c in nb_codes if c in feats])
cov = tur.buffer(0.01, quad_segs=4).difference(nb).simplify(0.0015, preserve_topology=True)
polys = [cov] if cov.geom_type == 'Polygon' else list(cov.geoms)
polys = [p for p in polys if p.area > 1e-5]
from shapely.geometry import MultiPolygon
cov = MultiPolygon(polys)
def rnd(g):
    m = mapping(g); 
    m['coordinates'] = [[[ [round(x,4), round(y,4)] for x,y in ring] for ring in poly] for poly in m['coordinates']]
    return m
out = {"type":"FeatureCollection",
 "_kaynak":"Natural Earth 1:10m Admin 0 – Countries (kamu malı / public domain), naturalearthdata.com. TUR (Türkiye) poligonu ~1 km (0,01°) kıyı tamponu ile genişletildi, komşu ülkeler (GRC, BGR, GEO, ARM, AZE, IRN, IRQ, SYR, CYP, CYN, CNM) çıkarıldı, 0,0015° ile sadeleştirildi. Amaç: harici araç kapsam testi (EETIP P4) — sınır gösterimi DEĞİLDİR. Üretim: tasarım notu 2026-12-07.",
 "features":[{"type":"Feature","properties":{"id":"TUR","name":"Türkiye (kapsam testi)"},"geometry":rnd(cov)}]}
json.dump(out, open(dst,'w'), ensure_ascii=False, separators=(',',':'))
npts = sum(len(r) for p in out['features'][0]['geometry']['coordinates'] for r in p)
print('polys', len(polys), 'pts', npts)
