// Funções comuns às rotinas analise-matriz.js e calcula-kappa.js.
// Sem dependências externas. Gerador pseudoaleatório mulberry32,
// bootstrap com 10.000 reamostras e semente fixa por medida, unificação das grafias variantes do mesmo ato.
const fs = require('fs'); const zlib = require('zlib');

function lerZip(arq) {
  const b = fs.readFileSync(arq); let e = b.length - 22;
  while (b.readUInt32LE(e) !== 0x06054b50) e--;
  const n = b.readUInt16LE(e + 10); let p = b.readUInt32LE(e + 16); const out = {};
  for (let i = 0; i < n; i++) {
    const met = b.readUInt16LE(p + 10), csz = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28),
      xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), off = b.readUInt32LE(p + 42);
    const nome = b.toString('utf8', p + 46, p + 46 + nl);
    const lo = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28);
    const dado = b.subarray(lo, lo + csz);
    // aceita planilha salva com prefixo x: nas tags, como a que volta de editor online
    out[nome] = (met === 8 ? zlib.inflateRawSync(dado) : dado).toString('utf8').replace(/<(\/?)x:/g, '<$1');
    p += 46 + nl + xl + cl;
  }
  return out;
}
const dec = s => s.replace(/&#(\d+);/g, (m, c) => String.fromCharCode(+c)).replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
// lê todas as abas; a primeira linha de cada aba (cabeçalho) é descartada
function abas(arq) {
  const z = lerZip(arq);
  const ss = z['xl/sharedStrings.xml'] ? [...z['xl/sharedStrings.xml'].matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => m[1].replace(/<[^>]+>/g, '')) : [];
  const nomes = [...z['xl/workbook.xml'].matchAll(/<sheet [^>]*name="([^"]+)"/g)].map(m => dec(m[1]));
  const res = {};
  nomes.forEach((nm, i) => {
    const x = z[`xl/worksheets/sheet${i + 1}.xml`]; const linhas = [];
    for (const r of x.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const l = {};
      for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const t = (c[2].match(/t="(\w+)"/) || [])[1]; let v = '';
        if (c[3]) v = t === 's' ? ss[+(c[3].match(/<v>(\d+)/) || [])[1]] : t === 'inlineStr' ? c[3].replace(/<[^>]+>/g, '') : ((c[3].match(/<v>([^<]*)/) || [])[1] || '');
        l[c[1]] = dec(v || '');
      }
      linhas.push(l);
    }
    res[dec(nm)] = linhas.slice(1);
  });
  return res;
}

// grafias variantes do mesmo ato na matriz (oito atos)
const ALIAS = {
  'IN SGP nº 2/2018 (controle de frequência), com as alterações da IN SRT/MGI nº 38/2023': 'IN SGP nº 2/2018',
  'IN nº 2/2018': 'IN SGP nº 2/2018',
  'NT SEI nº 21248/2021/ME (emergência sanitária)': 'NT SEI nº 21248/2021/ME',
  'NT SEI nº 45995/2023/MGI (licença para tratar de interesses particulares)': 'NT SEI nº 45995/2023/MGI',
  'Parecer GM-013/2000 (AGU)': 'Parecer AGU GM-013/2000',
  'NT nº 589/2009/COGES/DENOP/SRH/MP (tempo militar)': 'NT nº 589/2009/COGES/DENOP/SRH/MP',
  'ON DENOR nº 1/1999 (disponibilidade e licença-prêmio, escopo histórico)': 'ON DENOR nº 1/1999',
  'CGU NT 491/2023/CGUNE/DICOR/CRG': 'NT CGU nº 491/2023/CGUNE/CRG',
  'Ofício nº 146/99-COGLE/DENOR/SRH/SEAP, de 25/05/1999': 'Ofício nº 146/1999 e NT nº 177/2014 (frequência)',
};
const canon = s => { s = (s || '').trim(); return ALIAS[s] || s; };

// gerador pseudoaleatório de 32 bits (mulberry32), estável em JavaScript
function gerador(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const SEMENTE = 20261221, REAMOSTRAS = 10000;
// intervalo percentil de 95%: f recebe uma função que reamostra um vetor e devolve a estatística
function ic(f) {
  const r = gerador(SEMENTE); const re = a => a.map(() => a[Math.floor(r() * a.length)]);
  const v = []; for (let k = 0; k < REAMOSTRAS; k++) v.push(f(re)); v.sort((a, b) => a - b);
  return [v[Math.floor(0.025 * REAMOSTRAS)], v[Math.ceil(0.975 * REAMOSTRAS) - 1]];
}
const fmt = ([a, b]) => a.toFixed(2).replace('.', ',') + ' a ' + b.toFixed(2).replace('.', ',');
const PS = (x, y) => { let u = 0; for (const a of x) for (const c of y) u += a > c ? 1 : a === c ? .5 : 0; return u / (x.length * y.length); };
const icPS = (x, y) => ic(re => PS(re(x), re(y)));
const med = a => { a = [...a].sort((x, y) => x - y); const n = a.length; if (!n) return NaN; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
// quantil por interpolação linear (tipo 7 de Hyndman e Fan, o padrão do R)
const quart = (a, f) => { a = [...a].sort((x, y) => x - y); const h = f * (a.length - 1), l = Math.floor(h); return l + 1 < a.length ? a[l] + (h - l) * (a[l + 1] - a[l]) : a[l]; };
const conta = (a, f) => a.reduce((o, x) => { const k = f(x); o[k] = (o[k] || 0) + 1; return o; }, {});

module.exports = { abas, canon, ALIAS, gerador, ic, icPS, fmt, PS, med, quart, conta, SEMENTE, REAMOSTRAS };
