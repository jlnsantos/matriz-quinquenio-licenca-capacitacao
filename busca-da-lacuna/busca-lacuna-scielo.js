// Busca da lacuna na SciELO Brasil pelo Crossref (membro 530, FapUNIFESP (SciELO), prefixo 10.1590), 23/12/2026.
// A busca do portal search.scielo.org recusa acesso por script. Mesmas treze expressões e mesmo critério da rotina do Crossref:
// cada expressão entre aspas, mil primeiros registros por relevância, mantidos os que trazem a expressão no título ou no resumo.
// Uso: node busca-lacuna-scielo.js > scielo-saida.txt
const fs = require('fs');
// Repete a consulta com espera quando a API falha ou devolve resposta vazia.
async function pega(u){for(let i=0;i<8;i++){try{const x=await fetch(u,{headers:{'User-Agent':'busca-academica/1.0'},signal:AbortSignal.timeout(60000)});if(x.ok){const j=await x.json();if(j)return j}if(x.status===429){await new Promise(s=>setTimeout(s,45000));continue}}catch(e){}await new Promise(s=>setTimeout(s,3000*(i+1)))}throw new Error('falhou '+u)}
const frases = ['rules as code', 'legislation as code', 'law as code', 'machine-consumable', 'automated discretion', 'digital discretion', 'system-level bureaucrac', 'regra como código', 'regras como código', 'discricionariedade digital', 'decisão automatizada', 'decisões automatizadas', 'automated decision'];
const alvo = /civil servant|public employee|public servant|personnel|human resource|staff|leave|seniority|length of service|servidor|pessoal|licença|tempo de serviço/i;
const conc = /inter-?rater|intercoder|inter-coder|agreement|kappa|reliabilit|concordância|confiabilidade/i;
const comp = /legal complexity|regulatory complexity|indetermina|open texture|hard case|legal uncertainty|complexidade normativa/i;
(async () => {
  const todos = new Map();
  for (const f of frases) {
    let n = 0, lidos = 0;
    for (let off = 0; off < 1000; off += 500) {
      const u = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent('"' + f + '"')}&filter=member:530&rows=500&offset=${off}&select=DOI,title,abstract,issued,type,container-title`;
      const r = await pega(u);
      lidos += r.message.items.length;
      for (const w of r.message.items) {
        const t = (w.title || []).join(' '), a = (w.abstract || '').replace(/<[^>]+>/g, ' ');
        const txt = (t + ' ' + a).toLowerCase();
        if (txt.includes(f)) { n++; todos.set(w.DOI, { t, a, ano: w.issued?.['date-parts']?.[0]?.[0], frase: f, rev: (w['container-title'] || [''])[0] }); }
      }
      if (r.message.items.length < 500) break;
    }
    console.log(f, n, '(lidos ' + lidos + ')');
  }
  const L = [...todos.values()];
  console.log('distintos', L.length);
  console.log('\n## todos');
  L.forEach(x => console.log('-', x.ano, x.t, '|', x.rev, '|', x.frase));
  for (const [rot, re] of [['servidores ou licença', alvo], ['concordância', conc], ['complexidade ou indeterminação', comp]]) { const s = L.filter(x => re.test(x.t + ' ' + x.a)); console.log('\n##', rot, s.length); s.forEach(x => console.log('-', x.ano, x.t, '|', x.frase)); }
  fs.writeFileSync('scielo.json', JSON.stringify([...todos.entries()], null, 1));
})();
