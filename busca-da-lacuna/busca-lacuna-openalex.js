// Busca complementar da lacuna no OpenAlex, 23/12/2026, com treze expressões: cada expressão entre aspas no título e no resumo,
// primeira página de até 200 registros por expressão. Uso: node busca-lacuna-openalex.js > openalex-saida.txt
const fs = require('fs');
// Repete a consulta com espera quando a API falha ou devolve resposta vazia.
async function pega(u){for(let i=0;i<8;i++){try{const x=await fetch(u,{headers:{'User-Agent':'busca-academica/1.0'},signal:AbortSignal.timeout(60000)});if(x.ok){const j=await x.json();if(j)return j}if(x.status===429){await new Promise(s=>setTimeout(s,45000));continue}}catch(e){}await new Promise(s=>setTimeout(s,3000*(i+1)))}throw new Error('falhou '+u)}
const frases = ['rules as code', 'legislation as code', 'law as code', 'machine-consumable', 'automated discretion', 'digital discretion', 'system-level bureaucracy', 'regra como código', 'regras como código', 'discricionariedade digital', 'decisão automatizada', 'decisões automatizadas', 'automated decision'];
const alvo = /civil servant|public employee|public servant|personnel|human resource|staff|leave|seniority|length of service|promotion|servidor|pessoal|licença|tempo de serviço/i;
const conc = /inter-?rater|intercoder|inter-coder|agreement|kappa|reliabilit|similarit|concordância|confiabilidade/i;
const inv = a => { if (!a) return ''; const w = []; for (const [k, ps] of Object.entries(a)) for (const p of ps) w[p] = k; return w.join(' '); };
(async () => {
  const todos = new Map();
  for (const f of frases) {
    const u = `https://api.openalex.org/works?filter=title_and_abstract.search:${encodeURIComponent('"' + f + '"')}&per-page=200&select=id,doi,title,publication_year,abstract_inverted_index`;
    const r = await pega(u);
    for (const w of r.results) todos.set(w.id, { t: w.title || '', a: inv(w.abstract_inverted_index), ano: w.publication_year, doi: w.doi, frase: f });
    console.log(f, '| total na base', r.meta.count, '| lidos', r.results.length);
  }
  const L = [...todos.values()];
  console.log('distintos', L.length);
  const ambos = L.filter(x => alvo.test(x.t + ' ' + x.a) && conc.test(x.t + ' ' + x.a));
  for (const [rot, s] of [['servidores, pessoal ou licença', L.filter(x => alvo.test(x.t + ' ' + x.a))], ['concordância ou semelhança entre codificadores', L.filter(x => conc.test(x.t + ' ' + x.a))], ['os dois critérios', ambos]]) { console.log('\n##', rot, s.length); s.forEach(x => console.log('-', x.ano, x.t, '|', x.frase, '|', x.doi)); }
  fs.writeFileSync('openalex.json', JSON.stringify([...todos.entries()], null, 1));
})();
