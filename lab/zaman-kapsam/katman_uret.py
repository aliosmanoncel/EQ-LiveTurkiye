# canli_katman.js üretici: kapsam.mjs + baslik.mjs + prototip.html betiği → canlı sayfaya eklenebilen tek dosya (salt okuyan katman).
import re, pathlib
D = pathlib.Path(__file__).parent
k = (D / 'kapsam.mjs').read_text(); b = (D / 'baslik.mjs').read_text(); h = (D / 'prototip.html').read_text()
strip = lambda s: re.sub(r'^export\s+', '', s, flags=re.M)
css = re.search(r'<style>(.*?)</style>', h, re.S).group(1)
css = css.replace('html,body{margin:0;background:#0b0f17;color:#cbd5e1;font:13px Arial,sans-serif}', '#kapsamKatman{background:#0b0f17;color:#cbd5e1;font:13px Arial,sans-serif}')
css = re.sub(r'#site\{[^}]*\}', '', css)
css = css.replace('body.poster #', '#kapsamKatman.poster #').replace('body.poster{', '#kapsamKatman.poster{')
css = re.sub(r'(^|[\s,}])(#(?:ust|sekil|bilgi|baslik|bBaslik|bAlt|bNot))', r'\1#kapsamKatman \2', css)
css = css.replace('#kapsamKatman.poster #kapsamKatman #', '#kapsamKatman.poster #')
js = re.search(r'<script type="module">(.*?)</script>', h, re.S).group(1)
js = re.sub(r'^import .*$', '', js, flags=re.M)
old = "const Q = new URLSearchParams(location.search), POSTER = Q.get('poster') === '1', DIL = Q.get('dil') === 'en' ? 'en' : 'tr'; if (POSTER) document.body.classList.add('poster');"
assert old in js; js = js.replace(old, "const OPT = window.__KAPSAM_OPT || {}, POSTER = !!OPT.poster, DIL = OPT.dil === 'en' ? 'en' : 'tr'; if (POSTER) KAT.classList.add('poster');")
js = re.sub(r"const fr = document\.getElementById\('site'\).*?;\n", "const fr = { contentWindow: window }, durum = document.getElementById('durum');\n", js, count=1)
js = js.replace("const bekle = setInterval(", "const bekle = window.__kapsamKur = setInterval(")
head = f"""// EQ-Live zaman kapsamı + dinamik başlık — CANLI SAYFA KATMANI. OTOMATİK ÜRETİLİR (katman_uret.py); elle düzenlemeyin.
// Siteyi DEĞİŞTİRMEZ: yalnız sitenin global değerlerini okur ve sayfanın üstüne kapatılabilir bir katman çizer. Rapor: window.__kapsam.
(function () {{ if (window.__kapsamKur) {{ clearInterval(window.__kapsamKur); document.getElementById('kapsamKatman')?.remove(); document.getElementById('kapsamStil')?.remove(); }}
const st = document.createElement('style'); st.id = 'kapsamStil'; st.textContent = {css!r}; document.head.appendChild(st);
const KAT = document.createElement('div'); KAT.id = 'kapsamKatman'; KAT.style.cssText = 'position:fixed;inset:0;z-index:2147483000;overflow:auto';
KAT.innerHTML = '<div id="ust">Zaman kapsamı katmanı (canlı sayfa; siteye bağlı değil) · <span id="durum">bekleniyor…</span> · <a href="#" id="kapsamKapat" style="color:#60a5fa">kapat</a></div><div id="baslik"><h1 id="bBaslik"></h1><div id="bAlt"></div><div id="bNot"></div></div><div id="sekil"></div><div id="bilgi"></div>';
document.body.appendChild(KAT); document.getElementById('kapsamKapat').onclick = e => {{ e.preventDefault(); KAT.style.display = KAT.style.display === 'none' ? '' : 'none'; }};
"""
body = ("const { kapsam, etiketler } = (() => {\n" + strip(k) + "\nreturn { kapsam, etiketler }; })();\n"
        + "const { baslikUret } = (() => {\n" + strip(b) + "\nreturn { baslikUret }; })();\n" + js + "\n})();\n")
(D / 'canli_katman.js').write_text(head + body)
print('yazıldı', len(head + body))
