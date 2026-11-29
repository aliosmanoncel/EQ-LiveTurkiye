"""Veri hattı eksik derinlik testi (2026-11-29). Ağ kullanmaz. Çalıştırma: python3 scripts/derinlik_tests/test_eq_fetch_derinlik.py
eq_fetch_turkey.py: boş/eksik derinlik None (JSON'da null) olmalı, gerçek 0.0 korunmalı, olay ATILMAMALI; mw kuralı değişmemeli."""
import json, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import eq_fetch_turkey as F

H = []
def ok(kosul, ad):
    H.append((bool(kosul), ad)); print(('✓ ' if kosul else '✗ ') + ad)

fdsn = lambda dep, mt='ml', m='2.8': f"20261129_0000196|2026-11-29T14:37:45.4Z|40.67|21.41|{dep}|EMSC|EMSC-RTS|EMSC|1|{mt}|{m}|EMSC|GREECE"
for dep, bek in [('', None), ('   ', None), ('nan', None), ('inf', None), ('0.0', 0.0), ('0', 0.0), ('10.5', 10.5), ('-1.2', -1.2)]:
    e = F.parse_fdsn_line(fdsn(dep))
    ok(e is not None and e['dep'] == bek and (bek is None or isinstance(e['dep'], float)), f'FDSN derinlik {dep!r} → {bek!r} (olay korunur)')
ok(F.parse_fdsn_line(fdsn('', 'mw', '5.1'))['mw'] == 5.1, 'FDSN: boş derinlikte Mw (doğal mw) değişmez')
ok(F.parse_fdsn_line(fdsn('', 'ml'))['mw'] is None, 'FDSN: ml için mw None (otomatik dönüşüm yok, değişmedi)')

afad = lambda **k: {'eventID': '1', 'date': '2026-11-29T10:00:00', 'latitude': '38.1', 'longitude': '37.2', 'magnitude': '3.1', 'type': 'ML', 'location': 'X', **k}
for ad, kw, bek in [('depth anahtarı yok', {}, None), ('depth None', {'depth': None}, None), ("depth ''", {'depth': ''}, None),
                    ("depth '0'", {'depth': '0'}, 0.0), ("depth '7.2'", {'depth': '7.2'}, 7.2), ('depth 12.0', {'depth': 12.0}, 12.0)]:
    e = F.parse_afad_event(afad(**kw))
    ok(e is not None and e['dep'] == bek, f'AFAD {ad} → {bek!r} (olay korunur)')

ok(json.dumps({'dep': F.parse_fdsn_line(fdsn(''))['dep']}) == '{"dep": null}', 'JSON çıktısında eksik derinlik null')
# build_hazard_grid.py: dep = e.get('dep', 10.0) or 10.0 → None ve 0.0 eskisi gibi 10 km (ızgara çıktısı değişmez)
hz = lambda e: e.get('dep', 10.0) or 10.0
ok(hz({'dep': None}) == 10.0 and hz({'dep': 0.0}) == 10.0 and hz({'dep': 7.0}) == 7.0, 'build_hazard_grid: None ve 0 → 10 km (eski 0.0 ile aynı sonuç)')

n = sum(1 for g, _ in H if not g); print(f'\n{len(H) - n}/{len(H)} geçti'); sys.exit(1 if n else 0)
