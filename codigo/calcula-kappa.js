// Concordância entre a classificação da matriz e a classificação cega devolvida, com concordância específica e kappa por grau de segurança.
// Uso: node calcula-kappa.js <planilha-devolvida.xlsx> [saida.txt] [classes-cegas.json]
// Lê a aba Classificação, junta com chave-classificacao-cega.json pelo Nº e calcula concordância observada,
// kappa de Cohen nas sete classes e na dicotomia V contra assentadas, kappa máximo e PABAK na dicotomia,
// com IC95% por bootstrap (comum-matriz.js). O terceiro argumento grava as classes cegas por código QN,
// para analise-matriz.js --cega. Linhas sem classe ficam fora.
const fs = require('fs'), path = require('path');
const { abas, ic, fmt } = require('./comum-matriz.js');
const [arq, saidaTxt, cegasJson] = process.argv.slice(2);
const chave = JSON.parse(fs.readFileSync(path.join(__dirname, 'chave-classificacao-cega.json'), 'utf8'));
const L = abas(arq)['Classificação'];
const out = []; const log = (...a) => { const t = a.join(' '); out.push(t); console.log(t); };
const pc = x => (100 * x).toFixed(1).replace('.', ',') + '%', d2 = x => x.toFixed(2).replace('.', ',');

const pares = [];
for (const l of L) {
  const n = parseInt(l.A, 10), c = (l.D || '').trim().toUpperCase().charAt(0);
  if (!n || !c) continue;
  const k = chave.find(x => x.n === n); if (!k) throw new Error('Nº sem chave: ' + n);
  if (!'CLSVRNE'.includes(c)) throw new Error('classe inválida na linha ' + n + ': ' + l.D);
  pares.push({ n, codigo: k.codigo, situacao: k.situacao, matriz: k.classe, cega: c, seg: (l.E || '').trim(), obs: (l.F || '').trim(), base: (l.C || '') });
}
const preenchidas = pares.map(p => p.n).sort((a, b) => a - b);
log('Situações classificadas:', pares.length, 'de 99', preenchidas.every((n, i) => n === i + 1) ? '(em sequência desde a 1ª)' : '(ATENÇÃO, há linhas puladas)');

const kappa = (ps, f) => {
  const n = ps.length; const a = ps.map(p => f(p.matriz)), b = ps.map(p => f(p.cega)); const cats = [...new Set([...a, ...b])];
  const po = a.filter((x, i) => x === b[i]).length / n;
  const pa = c => a.filter(x => x === c).length / n, pb = c => b.filter(x => x === c).length / n;
  const pe = cats.reduce((s, c) => s + pa(c) * pb(c), 0);
  const pmax = cats.reduce((s, c) => s + Math.min(pa(c), pb(c)), 0);
  return { po, pe, k: pe === 1 ? 1 : (po - pe) / (1 - pe), kmax: (pmax - pe) / (1 - pe) };
};
const id = x => x, dic = x => x === 'V' ? 'V' : 'assentada';
const k7 = kappa(pares, id), k2 = kappa(pares, dic);
log('Sete classes: concordância observada', pc(k7.po), '| kappa', d2(k7.k), '| IC95%', fmt(ic(re => kappa(re(pares), id).k)));
log('V contra assentadas: concordância observada', pc(k2.po), '| kappa', d2(k2.k), '| IC95%', fmt(ic(re => kappa(re(pares), dic).k)), '| kappa máximo dadas as marginais', d2(k2.kmax), '| PABAK', d2(2 * k2.po - 1));
log('Situações V na matriz', pares.filter(p => p.matriz === 'V').length, '| na classificação cega', pares.filter(p => p.cega === 'V').length, '| V nas duas', pares.filter(p => p.matriz === 'V' && p.cega === 'V').length);

const cl = 'CLSVRNE'.split('');
log('\nMatriz (linhas) contra classificação cega (colunas)');
log('     ' + cl.map(c => c.padStart(4)).join(''));
for (const r of cl) { const lin = pares.filter(p => p.matriz === r); if (!lin.length) continue; log('  ' + r + '  ' + cl.map(c => String(lin.filter(p => p.cega === c).length).padStart(4)).join('') + '   n=' + lin.length); }
const seg = {}; pares.forEach(p => { const s = p.seg || 'sem marca'; seg[s] = seg[s] || [0, 0]; seg[s][0]++; if (p.matriz === p.cega) seg[s][1]++; });
log('\nConcordância por grau de segurança:', Object.entries(seg).map(([s, [n, a]]) => `${s} ${a}/${n}`).join(' | '));
const a2 = pares.filter(p => p.matriz === 'V' && p.cega === 'V').length, b2 = pares.filter(p => p.matriz === 'V' && p.cega !== 'V').length, c2 = pares.filter(p => p.matriz !== 'V' && p.cega === 'V').length, d2n = pares.length - a2 - b2 - c2;
log('Concordância específica (Fleiss), positiva para V', d2(2 * a2 / (2 * a2 + b2 + c2)), '| negativa', d2(2 * d2n / (2 * d2n + b2 + c2)), '| discordâncias matriz V e cega assentada', b2, '| matriz assentada e cega V', c2);
for (const s of Object.keys(seg)) { const ps = pares.filter(p => (p.seg || 'sem marca') === s); log('Kappa V contra assentadas, segurança', s + ':', d2(kappa(ps, dic).k), '| IC95%', fmt(ic(re => kappa(re(ps), dic).k)), '| n', ps.length, '| V na matriz', ps.filter(p => p.matriz === 'V').length, '| V na cega', ps.filter(p => p.cega === 'V').length, '| V nas duas', ps.filter(p => p.matriz === 'V' && p.cega === 'V').length); }
// Intervalo da concordância específica e anotações da autoria na base legal entregue.
// Conta como anotação o parêntese que traz rótulo temático ou juízo de vigência. O que só traz espécie, número e ano de um ato,
// como "(Lei nº 13.105/2015)", é nome do ato e não conta. O rótulo temático é o mesmo que comum-matriz.js trata como parte
// do nome do ato na contagem de normas. Conta como juízo de vigência o parêntese que diz que a norma está exaurida
// ou só tem efeito histórico.
const espec = (ps, pos) => { const a = ps.filter(p => p.matriz === 'V' && p.cega === 'V').length, b = ps.filter(p => p.matriz === 'V' && p.cega !== 'V').length, c = ps.filter(p => p.matriz !== 'V' && p.cega === 'V').length, d = ps.length - a - b - c; return pos ? 2 * a / (2 * a + b + c) : 2 * d / (2 * d + b + c); };
log('Concordância específica, IC95%: positiva', fmt(ic(re => espec(re(pares), 1))), '| negativa', fmt(ic(re => espec(re(pares), 0))));
const nomeAto = x => /^\((Lei|Decreto-Lei|Decreto|Lei Complementar|Medida Provisória|Emenda Constitucional)\s+n[ºo°]\s*[\d.]+\/\d{4}\)$/i.test(x.trim());
const parens = p => (p.base.match(/\([^)]*\)/g) || []).filter(x => !nomeAto(x));
const anot = p => parens(p).length > 0, juizo = p => parens(p).some(x => /exaur|hist/i.test(x));
for (const [rot, f] of [['em aberto na matriz', p => p.matriz === 'V'], ['assentadas na matriz', p => p.matriz !== 'V']]) { const ps = pares.filter(f), com = ps.filter(anot), sem = ps.filter(p => !anot(p)); log(`Anotações entre parênteses, ${rot}: ${com.length} de ${ps.length} | com juízo de vigência ${ps.filter(juizo).length} | marcadas V pela cega: com anotação ${com.filter(p => p.cega === 'V').length}/${com.length}, sem anotação ${sem.filter(p => p.cega === 'V').length}/${sem.length}`);
  const cj = ps.filter(juizo), sj = ps.filter(p => !juizo(p)); log(`Juízo de vigência, ${rot}: marcadas V pela cega com juízo ${cj.filter(p => p.cega === 'V').length}/${cj.length}, sem juízo ${sj.filter(p => p.cega === 'V').length}/${sj.length}`); }
log('Concordância esperada ao acaso: sete classes', d2(k7.pe), '| V contra assentadas', d2(k2.pe));
log('\nDiscordâncias');
pares.filter(p => p.matriz !== p.cega).forEach(p => log(`  ${p.codigo} | ${p.situacao} | matriz ${p.matriz}, cega ${p.cega} | ${p.seg}${p.obs ? ' | ' + p.obs : ''}`));
if (saidaTxt) fs.writeFileSync(saidaTxt, out.join('\n') + '\n', 'utf8');
if (cegasJson) fs.writeFileSync(cegasJson, JSON.stringify(Object.fromEntries(pares.map(p => [p.codigo, p.cega])), null, 1));
