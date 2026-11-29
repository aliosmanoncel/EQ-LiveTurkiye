// Örnek çıktı üretimi: olgular/*.json → ornek/<bölge>_<dil>.json (poster alanları) ve ornek/<bölge>.md (okunabilir, kural kimlikli).
// Kullanım (depo kökünde): node analysis/2026-11-29_poster_motoru/ornek_uret.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { yorumla, SURUM } from '../../lab/poster-motoru/yorum_motoru.mjs';
const D = path.dirname(fileURLToPath(import.meta.url));
for (const f of fs.readdirSync(path.join(D, 'olgular')).filter(x => x.endsWith('.json')).sort()) {
  const nm = f.replace('.json', ''), o = JSON.parse(fs.readFileSync(path.join(D, 'olgular', f), 'utf8'));
  let md = `# Örnek poster metni — ${o.bolge.ad}\n\nMotor: \`${SURUM}\` · Olgular: \`olgular/${f}\` (${o.katalog.fikstur}; kaynak SHA-256 \`${o.katalog.sha256.slice(0, 12)}…\`)\n\n`;
  for (const dil of ['tr', 'en']) {
    const r = yorumla(o, dil);
    fs.writeFileSync(path.join(D, 'ornek', `${nm}_${dil}.json`), JSON.stringify({ posterTitle: r.baslik, posterEvent: r.altBaslik, posterIntro: r.giris, posterMessage: r.anaMesaj, posterResults: r.sonuclar.map(x => x.metin).join('\n'), kurallar: r.kurallar, denetim: r.denetim }, null, 1));
    md += `## ${dil === 'tr' ? 'Türkçe' : 'English'}\n\n**Başlık:** ${r.baslik}  \n**Alt satır:** ${r.altBaslik}\n\n**Giriş:** ${r.giris}\n\n**Ana mesaj:** ${r.anaMesaj}\n\n**Sonuçlar** (poster sırası):\n\n` +
      r.sonuclar.map(x => `- \`${x.kural}\` ${x.metin}`).join('\n') + `\n\n**Veri ve yöntem özeti** (posterin Veri ve Yöntem kutusunda zaten var):\n\n` + r.veriYontem.map(x => `- \`${x.kural}\` ${x.metin}`).join('\n') +
      `\n\n**Büyük depremler (M ≥ 6):** ${r.buyukDepremler.join(' · ') || '—'}\n\n**Tetiklenen kurallar:** ${r.kurallar.map(k => '`' + k + '`').join(', ')} · **Yasaklı iddia denetimi:** ${r.denetim.temiz ? 'temiz' : r.denetim.ihlal.length + ' ihlal'}\n\n`;
  }
  fs.writeFileSync(path.join(D, 'ornek', `${nm}.md`), md); console.log(nm, 'tamam');
}
