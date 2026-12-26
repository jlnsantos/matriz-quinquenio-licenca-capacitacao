// Análise da matriz das 99 situações funcionais.
// Uso: node analise-matriz.js <matriz.xlsx> <CodigosAfastamento.xlsx> <Vigencia.xlsx> [--figura saida.json] [--cega classes-cegas.json] [--apoio-como-norma | --setoriais-como-norma | --setoriais-como-apoio | --tcu-1809-como-decisao]
// --apoio-como-norma é a análise de sensibilidade do Apêndice B: conta como normas seis atos federais que a matriz registra como referência de apoio.
// --setoriais-como-norma conta como normas os atos normativos de órgãos e entidades fora do órgão central do Sipec e da AGU registrados como apoio (lista SETORIAL_APOIO).
// --setoriais-como-apoio conta como apoio as normas desses órgãos e entidades (lista SETORIAL_NORMA). As duas medem a desigualdade descrita no LEIA-ME.
// --tcu-1809-como-decisao conta como jurisprudência o Acórdão nº 1.809/2023 do Plenário do TCU, registrado como apoio.
// Sem dependências externas. Imprime todos os números usados no artigo.
// --cega recebe o arquivo gravado por calcula-kappa.js e acrescenta a comparação pela classificação cega e as três zonas.
const fs = require('fs');
// Ato datado, como "nº 132, de 22/07/2024", vira "nº 132/2024" antes de extrair a chave de número e ano.
const normData = t => t.replace(/n[ºo°]\s*([\d.]+)\s*,?\s*de\s*\d{1,2}\/\d{1,2}\/((?:19|20)\d\d)/gi, (m, a, b) => 'nº ' + a + '/' + b);
const { abas, canon, ALIAS, icPS, ic, fmt, PS, med, quart, conta, SEMENTE, REAMOSTRAS } = require('./comum-matriz.js');
const args = process.argv.slice(2); const opc = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const [qa, cod, vig] = args.slice(0, 3).map(abas);
// Seis atos federais que a matriz v1.1 registra como "Outra referência de apoio". Com --apoio-como-norma, passam a "Norma ou orientação".
const APOIO_NORMA = { 'IN nº 21/2021': 'IN SGP-Enap/SEDGG/ME nº 21/2021', 'MP nº 2.174-28/2001': 'MP nº 2.174-28/2001', 'MP nº 792/2017': 'MP nº 792/2017',
  'LC 64/1990': 'Lei Complementar nº 64/1990', 'LC 219/2025': 'Lei Complementar nº 219/2025' };
const apoioNorma = r => { const f = (r.F || '').trim(); if (!/apoio/.test(r.D)) return r; const N = 'Norma ou orientação';
  if (APOIO_NORMA[f]) return { ...r, D: N, F: APOIO_NORMA[f] }; if (/^MP nº 1573-9\/1997/.test(f)) return { ...r, D: N, F: 'MP nº 1.573-9/1997' }; return r; };
// Atos normativos (resoluções, portarias, instruções, deliberações, provimentos) de órgãos e entidades setoriais registrados como apoio.
// Manuais, perguntas frequentes, páginas e relatórios ficam fora: não são atos normativos.
const SETORIAL_APOIO = /(CJF Res|Resolução\. CJF|Resolução nº 141|IFSC\)|IFC$|IFAC|IFPB|IFSULDEMINAS|^Portaria nº 1\.(099|662)|BCB Resolução34|PRES\/INSS 1\.999|IFSP IN PRD|CNJ Provimento|Anatel Port|ANTT Delib|CBPF Port|IBICT\/MCTI Port|LNCC Port|IFMG Res|UNILA Res|ResCONSUP 50|UFF IS|UFVJM NT|RA ANS|Portaria GR 1072)/;
// Normas de órgãos e entidades setoriais (inclui os atos da CGU e do Ministério da Saúde; os pareceres da AGU ficam fora).
const SETORIAL_NORMA = /(INSS|Funai|IFSP|CETENE|Ibram|CGU NT|CGU Portaria|Portaria Normativa CGU|NT CGU|CGUNE|\(CGU\)|NT nº 2859\/2024\/CGU|GM\/MS|\(MS\)|Portaria MS|MDS|MRE|MTP|PRF|INPI)/;
const setNorma = r => { const f = (r.F || '').trim(); if (/apoio/.test(r.D) && SETORIAL_APOIO.test(f)) return { ...r, D: 'Norma ou orientação', F: f.replace(/^Resolução\. CJF 141\/2011$/, 'Resolução nº 141 de 28/02/2011 (CJF)') }; return r; };
const setApoio = r => { const f = (r.F || '').trim(); if (/Norma/.test(r.D) && SETORIAL_NORMA.test(f) && !/AGU/.test(f)) return { ...r, D: 'Outra referência de apoio' }; return r; };
const R0 = qa['Referências por situação'];
const tcuDec = r => /apoio/.test(r.D) && /^Acórdão TCU 1809\/2023/.test((r.F || '').trim()) ? { ...r, D: 'Jurisprudência', F: 'Acórdão 1809/2023-Plenário (TCU)' } : r;
const R = args.includes('--apoio-como-norma') ? R0.map(apoioNorma) : args.includes('--setoriais-como-norma') ? R0.map(setNorma) : args.includes('--setoriais-como-apoio') ? R0.map(setApoio) : args.includes('--tcu-1809-como-decisao') ? R0.map(tcuDec) : R0;
const S = qa['Situações'];
if (['--setoriais-como-norma', '--setoriais-como-apoio', '--tcu-1809-como-decisao'].some(o => args.includes(o))) { const ix = R.map((r, i) => i).filter(i => R[i].D !== R0[i].D);
  // Atos contados pelo nome unificado depois da reclassificação; grafias e nomes impressos são os da matriz.
  console.log('Vínculos reclassificados:', ix.length, '| atos distintos, unificadas as grafias:', new Set(ix.map(i => canon(R[i].F))).size, '| grafias na matriz:', new Set(ix.map(i => (R0[i].F || '').trim())).size); console.log('Atos reclassificados, como grafados na matriz:', [...new Set(ix.map(i => (R0[i].F || '').trim()))].sort().join(' | ')); }
const G = cod['Situações agrupadas'], V = vig['25 ocorrências'], T = vig['Vigência dos normativos'];
const dec2 = x => x.toFixed(2).replace('.', ',');
const bloco = s => s.C === 'V' ? 'V' : ['C', 'L'].includes(s.C) ? 'C+L' : 'S+R+N+E';
const forcaLei = s => /^(Lei|CPC|EC |MP |Constitui|CF)/.test(s) || /Decreto-Lei/.test(s);
const tipo = s => forcaLei(s) ? 'ato com força de lei' : /^Decreto/.test(s) ? 'decreto' : 'ato infralegal';
const ano = s => { const m = s.match(/(?:\/|de |nº [\d.]+\/)((?:19|20)\d\d)/); return m ? +m[1] : null; };

console.log(`Bootstrap: ${REAMOSTRAS} reamostras, semente ${SEMENTE}, gerador mulberry32, intervalo percentil de 95%.`);
console.log('Situações:', S.length, conta(S, s => s.C), 'em aberto:', conta(S, s => s.E));
console.log('Natureza das 25 em aberto:', conta(V, v => v.C));
const nor = R.filter(r => /Norma/.test(r.D)), jur = R.filter(r => /Juris/.test(r.D)), apo = R.filter(r => /apoio/.test(r.D));
console.log('Vínculos situação-referência:', R.length, '| normas', nor.length, '| jurisprudência', jur.length, '| apoio', apo.length);
const brutas = new Set(nor.map(r => r.F.trim())), dist = new Set(nor.map(r => canon(r.F)));
console.log('Normas distintas: grafias na matriz', brutas.size, '| após unificar as grafias variantes de', new Set(Object.values(ALIAS)).size, 'atos:', dist.size, conta([...dist], tipo));
console.log('Jurisprudência distinta:', new Set(jur.map(r => r.F.trim())).size, '| apoio distinto:', new Set(apo.map(r => r.F.trim())).size);
const por = {}; nor.forEach(r => (por[r.A] = por[r.A] || new Set()).add(canon(r.F)));
const grp = {}; G.forEach(g => grp[g.B] = g.A); const cob = {}; G.forEach(g => cob[g.B] = g.H);
const NAOID = ['Constituição e Supremo (STF)'];
// Só conta como situação com decisão a que tem decisão identificada; menção ao tribunal sem decisão não conta.
// "A Constituição e o Supremo" é compilação de consulta, não acórdão. A entrada "TRF 3 1ª Turma" saiu da lista:
// o registro completo (coluna H) identifica a decisão (ApCiv 5001905-16.2021.4.03.6105).
const temJur = new Set(jur.filter(r => !NAOID.includes(r.F.trim())).map(r => r.A));
const judicial = f => !/TCU/.test(f) && !NAOID.includes(f.trim());
const temJud = new Set(jur.filter(r => judicial(r.F)).map(r => r.A));
const nN = s => (por[s.A] || new Set()).size;
const nP = s => (s.H || '').split('\n').map(z => z.trim()).filter(Boolean).length;
const anoSit = s => med([...(por[s.A] || [])].map(ano).filter(Boolean));
const fracInf = s => { const f = [...(por[s.A] || [])]; return f.length ? f.filter(x => tipo(x) === 'ato infralegal').length / f.length : 0; };
const COB = { lida: 'Com código na tabela lida', cat: 'Código no catálogo, em página ainda não lida', freq: 'Só código de frequência (SouGov), fora da tabela de afastamentos', sem: 'Sem código de afastamento: depende de ato ou marco funcional' };

function descreve(rot, ss) {
  const f = ss.map(nN), anos = ss.map(anoSit).filter(a => !isNaN(a)), c = conta(ss, s => cob[s.A]);
  const algum = ss.length - (c[COB.sem] || 0);
  console.log(`${rot}: n=${ss.length}; normas mediana ${med(f)} (Q1 ${quart(f, .25)}, Q3 ${quart(f, .75)}); base legal principal mediana ${med(ss.map(nP))}; infralegal mediana ${Math.round(100 * med(ss.map(fracInf)))}%; ano mediano por situação ${med(anos)} (${anos.length} com ano); com jurisprudência ${ss.filter(s => temJur.has(s.A)).length}; código na parte lida ${c[COB.lida] || 0}, catálogo ${c[COB.cat] || 0}, só frequência ${c[COB.freq] || 0}, sem código ${c[COB.sem] || 0}, algum código ${algum}/${ss.length} (${Math.round(100 * algum / ss.length)}%)`);
}
console.log('\nBlocos');
for (const k of ['C+L', 'S+R+N+E', 'V']) descreve(k, S.filter(s => bloco(s) === k));

const Vs = S.filter(s => s.C === 'V'), As = S.filter(s => s.C !== 'V'), CL = S.filter(s => ['C', 'L'].includes(s.C));
console.log('\nProbabilidade de superioridade (empates valem 0,5)');
console.log('V contra assentadas, normas:', dec2(PS(Vs.map(nN), As.map(nN))), 'IC95%', fmt(icPS(Vs.map(nN), As.map(nN))));
console.log('V contra C e L, normas:', dec2(PS(Vs.map(nN), CL.map(nN))), 'IC95%', fmt(icPS(Vs.map(nN), CL.map(nN))));
console.log('V contra assentadas, só a base legal principal:', dec2(PS(Vs.map(nP), As.map(nP))), 'IC95%', fmt(icPS(Vs.map(nP), As.map(nP))));
// A Lei nº 15.371/2026, na base legal principal de três situações assentadas, trata do empregado celetista e só vigora em 01/01/2027, como a própria matriz anota.
const nPv = s => (s.H || '').split('\n').map(z => z.trim()).filter(Boolean).filter(z => !/15\.371\/2026/.test(z)).length;
console.log('V contra assentadas, só a base legal principal, sem a Lei nº 15.371/2026 (vigência futura):', dec2(PS(Vs.map(nPv), As.map(nPv))), 'IC95%', fmt(icPS(Vs.map(nPv), As.map(nPv))), `| situações que a citam ${S.filter(s => nPv(s) !== nP(s)).map(s => s.A + ' ' + s.C).join(', ')}`);
const sj = ss => ss.filter(s => !temJur.has(s.A)).map(nN);
console.log('V contra assentadas, só situações sem decisão judicial nem do TCU:', dec2(PS(sj(Vs), sj(As))), 'IC95%', fmt(icPS(sj(Vs), sj(As))), `| n ${sj(Vs).length} e ${sj(As).length}, medianas ${med(sj(Vs))} e ${med(sj(As))}`);
console.log('Mediana geral de normas por situação:', med(S.map(nN)));
const aV = Vs.map(anoSit).filter(a => !isNaN(a)), aA = As.map(anoSit).filter(a => !isNaN(a));
console.log('V contra assentadas, ano mediano por situação (mais recente):', dec2(PS(aV, aA)), 'IC95%', fmt(icPS(aV, aA)), `| n ${aV.length} e ${aA.length}`);

// comparação dentro dos grupos que têm os dois tipos, com bootstrap estratificado por grupo
const GR = {}; for (const s of S) { const g = grp[s.A]; GR[g] = GR[g] || { n: 0, v: 0, f: [], cl: {} }; GR[g].n++; if (s.C === 'V') GR[g].v++; GR[g].f.push(nN(s)); GR[g].cl[s.C] = (GR[g].cl[s.C] || 0) + 1; }
const estratos = Object.keys(GR).map(g => [S.filter(s => grp[s.A] === g && s.C === 'V').map(nN), S.filter(s => grp[s.A] === g && s.C !== 'V').map(nN), g]).filter(([a, b]) => a.length && b.length);
const psEstr = (ests) => { let u = 0, np = 0; for (const [a, b] of ests) for (const x of a) for (const y of b) { u += x > y ? 1 : x === y ? .5 : 0; np++; } return [u / np, np]; };
const [pe, np] = psEstr(estratos);
console.log('Dentro do grupo:', estratos.map(([a, b, g]) => `${g.split('.')[0]}: V ${a.length} med ${med(a)}, assentadas ${b.length} med ${med(b)}, PS ${dec2(PS(a, b))}`).join(' | '));
console.log('PS estratificada por grupo:', dec2(pe), 'em', np, 'pares, IC95% (reamostragem dentro de cada grupo)', fmt(ic(re => psEstr(estratos.map(([a, b]) => [re(a), re(b)]))[0])));
const semMaior = estratos.filter(([, , g]) => !g.startsWith('11'));
console.log('PS estratificada sem o grupo 11:', dec2(psEstr(semMaior)[0]), 'em', psEstr(semMaior)[1], 'pares, IC95% (reamostragem dentro de cada grupo)', fmt(ic(re => psEstr(semMaior.map(([a, b]) => [re(a), re(b)]))[0])));

console.log('\nGrupo | situações | classes | em aberto | mediana de normas');
Object.entries(GR).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).forEach(([g, a]) => console.log(`${g} | ${a.n} | ${Object.entries(a.cl).map(([c, n]) => c + ' ' + n).join(', ')} | ${a.v} | ${med(a.f)}`));

console.log('\nComposição');
console.log('Atos infralegais por espécie:', conta([...dist].filter(x => tipo(x) === 'ato infralegal'), s => /^(IN|Instrução)/.test(s) ? 'instrução normativa' : /^(NT|Nota|NI |CGU NT)/.test(s) ? 'nota técnica ou informativa' : /^(CGU )?Portaria/.test(s) ? 'portaria' : /^(Parecer|Enunciado|Orientação|ON|OC |AGU Parecer)/.test(s) ? 'parecer, orientação ou enunciado' : /^Resolução/.test(s) ? 'resolução' : /^(Ofício|Of)/.test(s) ? 'ofício' : /Comunica|Mensagem/.test(s) ? 'comunicado' : 'outro'));
const idsV = new Set(Vs.map(s => s.A)); const citV = new Set(nor.filter(r => idsV.has(r.A)).map(r => canon(r.F))), citO = new Set(nor.filter(r => !idsV.has(r.A)).map(r => canon(r.F)));
for (const [rot, cj] of [['só em aberto', [...citV].filter(x => !citO.has(x))], ['só assentadas', [...citO].filter(x => !citV.has(x))], ['ambas', [...citV].filter(x => citO.has(x))]]) { const an = cj.map(ano).filter(Boolean); console.log('Ano por conjunto de normas,', rot + ':', cj.length, 'normas, mediana', med(an), ', de 2023 em diante', an.filter(a => a >= 2023).length + '/' + an.length); }
console.log('Normas citadas pelas situações em aberto:', citV.size, '| triagem de vigência (lista própria da planilha de subsídios):', T.length, conta(T, t => t.B));
const nat = {}; V.forEach(v => nat[v.A] = v.C);
for (const k of ['Interpretação', 'Dados ou ato']) console.log('Mediana de normas,', k, med(S.filter(s => nat[s.A] === k).map(nN)));
const jd = {}; jur.forEach(r => (jd[r.A] = jd[r.A] || new Set()).add(r.F.trim()));
console.log('Quadro C1 (decisões de tribunais; só Judiciário identificado entre parênteses):'); for (const c of ['QN50', 'QN54', 'QN58', 'QN68', 'QN84', 'QN21', 'QN71', 'QN92']) { const s = S.find(x => x.A === c); console.log(' ', c, s.B, '|', nat[c], '| normas', nN(s), '| decisões', (jd[c] || new Set()).size, '(' + [...(jd[c] || [])].filter(judicial).length + ')'); }
const cods = cod['Códigos x situações'];
console.log('\nCódigos da Tabela de Afastamentos relacionados a situações:', cods.length, 'linhas,', new Set(cods.map(c => c.A)).size, 'códigos distintos');
console.log('Nota da planilha de códigos:', (cod['Leia-me'] || []).map(l => l.A).filter(Boolean)[0]);

// classificação cega e três zonas
const cegaArq = opc('--cega');
if (cegaArq) {
  const cg = JSON.parse(fs.readFileSync(cegaArq, 'utf8'));
  const cV = S.filter(s => cg[s.A] === 'V'), cA = S.filter(s => cg[s.A] !== 'V');
  console.log('\nClassificação cega');
  console.log(`Densidade pela classificação cega: V n=${cV.length} mediana ${med(cV.map(nN))} | assentadas n=${cA.length} mediana ${med(cA.map(nN))} | PS ${dec2(PS(cV.map(nN), cA.map(nN)))} IC95% ${fmt(icPS(cV.map(nN), cA.map(nN)))}`);
  const zona = s => s.C === 'V' && cg[s.A] === 'V' ? 'núcleo em aberto' : (s.C === 'V') !== (cg[s.A] === 'V') ? 'disputada' : 'assentada nas duas';
  const Z = {}; for (const s of S) (Z[zona(s)] = Z[zona(s)] || []).push(s);
  console.log('Três zonas');
  for (const k of ['núcleo em aberto', 'disputada', 'assentada nas duas']) descreve(k, Z[k]);
  const n = Z['núcleo em aberto'], d = Z['disputada'], a = Z['assentada nas duas'];
  console.log('PS núcleo contra assentadas nas duas:', dec2(PS(n.map(nN), a.map(nN))), 'IC95%', fmt(icPS(n.map(nN), a.map(nN))));
  console.log('PS disputadas contra assentadas nas duas:', dec2(PS(d.map(nN), a.map(nN))), 'IC95%', fmt(icPS(d.map(nN), a.map(nN))));
  console.log('PS núcleo contra disputadas:', dec2(PS(n.map(nN), d.map(nN))), 'IC95%', fmt(icPS(n.map(nN), d.map(nN))));
  console.log('PS núcleo contra assentadas nas duas, só a base legal principal:', dec2(PS(n.map(nP), a.map(nP))), 'IC95%', fmt(icPS(n.map(nP), a.map(nP))));
  console.log('Natureza da pendência no núcleo:', conta(n, s => nat[s.A]), '| classes da matriz nas disputadas:', conta(d, s => s.C), '| classes cegas nas disputadas:', conta(d, s => cg[s.A]));
  console.log('Disputadas:', d.map(s => `${s.A} ${s.B} (matriz ${s.C}, cega ${cg[s.A]}, normas ${nN(s)})`).join('; '));
}

const figArq = opc('--figura');
if (figArq) { const fig = {}; for (const s of S) (fig[bloco(s)] = fig[bloco(s)] || []).push(nN(s)); fs.writeFileSync(figArq, JSON.stringify(fig)); }

// ---- Seção 4.2 e Tabela B1: jurisprudência, dossiê, recência e espécies de norma ----
console.log('\n=== Seção 4.2 e Tabela B1, jurisprudência, dossiê e recência ===');
const jurD = [...new Set(jur.map(r => r.F.trim()))];
const jurJ = new Set(jurD.filter(judicial).map(f => f === 'STF ADI 7495' ? 'ADI 7495 (STF)' : f));
console.log('Jurisprudência distinta', jurD.length, '| acórdãos do TCU', jurD.filter(f => /TCU/.test(f)).length, '| sem decisão identificada', jurD.filter(f => NAOID.includes(f)).length, '| decisões judiciais distintas, unificada a ADI 7495', jurJ.size);
for (const k of ['C+L', 'S+R+N+E', 'V']) { const ss = S.filter(s => bloco(s) === k); console.log(`Bloco ${k}: com decisão judicial ${ss.filter(s => temJud.has(s.A)).length}/${ss.length}; com decisão judicial ou do TCU ${ss.filter(s => temJur.has(s.A)).length}/${ss.length}; só TCU ${ss.filter(s => temJur.has(s.A) && !temJud.has(s.A)).length}`); }
const sjJ = ss => ss.filter(s => !temJud.has(s.A)).map(nN);
console.log('V contra assentadas, só situações sem decisão judicial (TCU não conta como judicial):', dec2(PS(sjJ(Vs), sjJ(As))), 'IC95%', fmt(icPS(sjJ(Vs), sjJ(As))), `| n ${sjJ(Vs).length} e ${sjJ(As).length}, medianas ${med(sjJ(Vs))} e ${med(sjJ(As))}`);
const sjT = ss => ss.filter(s => !temJur.has(s.A)).map(nN);
console.log('  (mesma medida sem decisão judicial nem do TCU:', dec2(PS(sjT(Vs), sjT(As))), fmt(icPS(sjT(Vs), sjT(As))), `n ${sjT(Vs).length} e ${sjT(As).length})`);

// sensibilidade ao esforço de busca (dossiê)
const porA = {}; apo.forEach(r => (porA[r.A] = porA[r.A] || new Set()).add(r.F.trim()));
const porJ = {}; jur.forEach(r => (porJ[r.A] = porJ[r.A] || new Set()).add(r.F.trim()));
const nA = s => (porA[s.A] || new Set()).size, nJ = s => (porJ[s.A] || new Set()).size, nT = s => nN(s) + nA(s) + nJ(s), pN = s => nT(s) ? nN(s) / nT(s) : 0;
for (const [rot, f] of [['referências de apoio', nA], ['jurisprudência (judicial ou TCU)', nJ], ['total de referências', nT], ['proporção de normas no dossiê', pN]])
  console.log(`Dossiê, ${rot}: V mediana ${dec2(med(Vs.map(f)))}, assentadas ${dec2(med(As.map(f)))}, PS ${dec2(PS(Vs.map(f), As.map(f)))} IC95% ${fmt(icPS(Vs.map(f), As.map(f)))}`);

// hierarquia
const SR = S.filter(s => bloco(s) === 'S+R+N+E');
for (const [rot, B] of [['assentadas', As], ['C e L', CL], ['S, R, N e E', SR]]) console.log(`Proporção infralegal, V contra ${rot}: PS ${dec2(PS(Vs.map(fracInf), B.map(fracInf)))} IC95% ${fmt(icPS(Vs.map(fracInf), B.map(fracInf)))}`);

// recência por ano mínimo, máximo, corte e só leis e decretos
const anosDe = s => [...(por[s.A] || [])].map(ano).filter(Boolean);
const amin = s => Math.min(...anosDe(s)), amax = s => Math.max(...anosDe(s));
const comAno = ss => ss.filter(s => anosDe(s).length);
for (const [rot, f] of [['ano mínimo', amin], ['ano máximo', amax]]) console.log(`Recência por ${rot}: V mediana ${med(comAno(Vs).map(f))}, assentadas ${med(comAno(As).map(f))}, PS ${dec2(PS(comAno(Vs).map(f), comAno(As).map(f)))} IC95% ${fmt(icPS(comAno(Vs).map(f), comAno(As).map(f)))}`);
const ateN = (s, lim, dir) => [...(por[s.A] || [])].filter(x => { const a = ano(x); return a && (dir ? a >= lim : a <= lim); }).length;
console.log(`Normas até 2018: PS ${dec2(PS(Vs.map(s => ateN(s, 2018, 0)), As.map(s => ateN(s, 2018, 0))))} IC95% ${fmt(icPS(Vs.map(s => ateN(s, 2018, 0)), As.map(s => ateN(s, 2018, 0))))} | de 2019 em diante: PS ${dec2(PS(Vs.map(s => ateN(s, 2019, 1)), As.map(s => ateN(s, 2019, 1))))} IC95% ${fmt(icPS(Vs.map(s => ateN(s, 2019, 1)), As.map(s => ateN(s, 2019, 1))))}`);
const nLD = s => [...(por[s.A] || [])].filter(x => tipo(x) !== 'ato infralegal').length;
console.log(`Só leis e decretos: V mediana ${med(Vs.map(nLD))}, assentadas ${med(As.map(nLD))}, PS ${dec2(PS(Vs.map(nLD), As.map(nLD)))} IC95% ${fmt(icPS(Vs.map(nLD), As.map(nLD)))}`);
const nSemNT = s => [...(por[s.A] || [])].filter(x => !/^(NT|Nota|NI |CGU NT)/.test(x)).length;
console.log(`Sem notas técnicas e informativas: PS ${dec2(PS(Vs.map(nSemNT), As.map(nSemNT)))} IC95% ${fmt(icPS(Vs.map(nSemNT), As.map(nSemNT)))}`);

// código de afastamento só (lido ou inferido pelo catálogo)
for (const k of ['C+L', 'S+R+N+E', 'V']) { const ss = S.filter(s => bloco(s) === k); const l = ss.filter(s => cob[s.A] === COB.lida).length, c = ss.filter(s => cob[s.A] === COB.cat).length; console.log(`Bloco ${k}: código de afastamento lido ${l}/${ss.length} (${Math.round(100 * l / ss.length)}%), lido ou inferido pelo catálogo ${l + c}/${ss.length} (${Math.round(100 * (l + c) / ss.length)}%)`); }

// NT 61/2015 e normas marcadas sem eficácia nas assentadas
const nt61 = [...new Set(nor.filter(r => /61\/2015/.test(r.F)).map(r => r.A))];
console.log('Situações que citam a NT 61/2015:', nt61.map(c => `${c} (${S.find(s => s.A === c).C})`).join(', '));
console.log('Triagem de vigência: registros', T.length, '| normas distintas citadas pelas V', citV.size);

// sensibilidade às classificações admitidas como desiguais
const comTroca = (troca) => { const cls = s => troca[s.A] || s.C; const v = S.filter(s => cls(s) === 'V').map(nN), a = S.filter(s => cls(s) !== 'V').map(nN); return `${dec2(PS(v, a))} IC95% ${fmt(icPS(v, a))}`; };
console.log('Sensibilidade, tempo militar (QN74) e recondução (QN85) como V:', comTroca({ QN74: 'V', QN85: 'V' }));
console.log('Sensibilidade, tempo civil anterior (QN71) como C:', comTroca({ QN71: 'C' }));
console.log('Sensibilidade, cautelar judicial (QN89) como V:', comTroca({ QN89: 'V' }));
console.log('Sensibilidade, cautelar por improbidade (QN99) como C:', comTroca({ QN99: 'C' }));
console.log('Sensibilidade, QN74, QN85 e QN89 como V e QN71 e QN99 como C:', comTroca({ QN74: 'V', QN85: 'V', QN89: 'V', QN71: 'C', QN99: 'C' }));
['QN54', 'QN89', 'QN99', 'QN71', 'QN74', 'QN85', 'QN96', 'QN06', 'QN97'].forEach(c => { const s = S.find(x => x.A === c); console.log(' ', c, s.B, '| classe', s.C, '| normas', nN(s)); });

if (cegaArq) {
  const cg = JSON.parse(fs.readFileSync(cegaArq, 'utf8'));
  const zona = s => s.C === 'V' && cg[s.A] === 'V' ? 'núcleo em aberto' : (s.C === 'V') !== (cg[s.A] === 'V') ? 'disputada' : 'assentada nas duas';
  for (const z of ['núcleo em aberto', 'disputada', 'assentada nas duas']) { const ss = S.filter(s => zona(s) === z); console.log(`Zona ${z}: n ${ss.length}; com decisão judicial ${ss.filter(s => temJud.has(s.A)).length}; judicial ou TCU ${ss.filter(s => temJur.has(s.A)).length}; código de afastamento lido ou inferido ${ss.filter(s => [COB.lida, COB.cat].includes(cob[s.A])).length}; algum código ${ss.filter(s => cob[s.A] !== COB.sem).length}; ano mediano (inteiro) ${Math.round(med(ss.map(anoSit).filter(a => !isNaN(a))))}`); }
}

console.log('\n=== Tabela B1, reclassificações, zonas e Tabela 2 ===');
{
  const { gerador, SEMENTE, REAMOSTRAS } = require('./comum-matriz.js');
  const jurU = new Set(jur.map(r => r.F.trim() === 'STF ADI 7495' ? 'ADI 7495 (STF)' : r.F.trim()));
  console.log('Decisões de tribunais distintas, unificada a ADI 7495:', jurU.size);
  console.log('Sensibilidade, só tempo militar (QN74) como V:', comTroca({ QN74: 'V' }), '| só recondução (QN85) como V:', comTroca({ QN85: 'V' }));
  console.log('Sensibilidade, complementação da licença parental (QN97) como V:', comTroca({ QN97: 'V' }));
  console.log('Sensibilidade, todas as trocas e QN97 como V:', comTroca({ QN74: 'V', QN85: 'V', QN89: 'V', QN71: 'C', QN99: 'C', QN97: 'V' }));
  // bootstrap por conglomerado: reamostra os grupos temáticos inteiros
  const gs = [...new Set(S.map(s => grp[s.A]))];
  const pg = {}; S.forEach(s => (pg[grp[s.A]] = pg[grp[s.A]] || []).push(s));
  const clus = (f) => { const r = gerador(SEMENTE); const v = []; for (let k = 0; k < REAMOSTRAS; k++) { const ss = []; gs.forEach(() => ss.push(...pg[gs[Math.floor(r() * gs.length)]])); const a = ss.filter(s => s.C === 'V').map(f), b = ss.filter(s => s.C !== 'V').map(f); v.push(a.length && b.length ? PS(a, b) : NaN); } const w = v.filter(x => !isNaN(x)).sort((x, y) => x - y); return [w[Math.floor(0.025 * w.length)], w[Math.ceil(0.975 * w.length) - 1]]; };
  console.log('Grupos temáticos:', gs.length, '| PS principal, IC95% por conglomerado de grupo:', fmt(clus(nN)), '| base legal principal:', fmt(clus(nP)));
  // normas que a classificadora não viu (fora da base legal principal), por correspondência de número e ano
  const chave = x => { const m = normData(x).match(/(\d[\d.]*)\s*\/\s*((?:19|20)\d\d)/); return m ? m[1].replace(/\./g, '') + '/' + m[2] : x.toLowerCase(); };
  const naoVistas = s => { const h = normData(s.H || '').replace(/\./g, ''); return [...(por[s.A] || [])].filter(x => { const k = chave(x); return !h.includes(k.includes('/') ? k : '\u0000'); }).length; };
  console.log('Só normas fora da base legal principal: V mediana', med(Vs.map(naoVistas)), ', assentadas', med(As.map(naoVistas)), ', PS', dec2(PS(Vs.map(naoVistas), As.map(naoVistas))), 'IC95%', fmt(icPS(Vs.map(naoVistas), As.map(naoVistas))));
  if (cegaArq) {
    const cg = JSON.parse(fs.readFileSync(cegaArq, 'utf8'));
    const nat = {}; V.forEach(v => nat[v.A] = v.C);
    for (const n of [...new Set(Object.values(nat))]) { const ss = Vs.filter(s => nat[s.A] === n); console.log(`Em aberto de natureza "${n}": ${ss.length}; também V na cega ${ss.filter(s => cg[s.A] === 'V').length}`); }
    const cv = S.filter(s => cg[s.A] === 'V').map(naoVistas), cn = S.filter(s => cg[s.A] !== 'V').map(naoVistas);
    console.log('Classificação cega, só normas fora da base legal principal: PS', dec2(PS(cv, cn)), 'IC95%', fmt(icPS(cv, cn)));
    const z = s => s.C === 'V' && cg[s.A] === 'V' ? 'n' : (s.C === 'V') !== (cg[s.A] === 'V') ? 'd' : 'a';
    const zn = S.filter(s => z(s) === 'n').map(naoVistas), za = S.filter(s => z(s) === 'a').map(naoVistas);
    console.log('Núcleo contra assentadas nas duas, só normas fora da base legal principal: PS', dec2(PS(zn, za)), 'IC95%', fmt(icPS(zn, za)));
  }
}

// ---- Tabela B1, base legal principal, ano por bloco e disputadas ----
console.log('\n=== Tabela B1, base legal principal, ano por bloco e disputadas ===');
{
  const chave8 = x => { const m = normData(x).match(/(\d[\d.]*)\s*\/\s*((?:19|20)\d\d)/); return m ? m[1].replace(/\./g, '') + '/' + m[2] : x.toLowerCase(); };
  const fora = s => { const h = normData(s.H || '').replace(/\./g, ''); return [...(por[s.A] || [])].filter(x => { const k = chave8(x); return !h.includes(k.includes('/') ? k : '\u0000'); }).length; };
  // ano mediano por bloco, com a mesma regra de arredondamento da Tabela 2 (meio ano para cima)
  for (const k of ['C+L', 'S+R+N+E', 'V']) { const ss = S.filter(s => bloco(s) === k); const m = med(ss.map(anoSit).filter(a => !isNaN(a))); console.log(`Ano mediano das normas, bloco ${k}: ${m} | arredondado ${Math.round(m)}`); }
  // decisão judicial no conjunto das assentadas
  console.log(`Com decisão judicial: em aberto ${Vs.filter(s => temJud.has(s.A)).length}/${Vs.length} | assentadas em conjunto ${As.filter(s => temJud.has(s.A)).length}/${As.length}`);
  // situações cuja única entrada de jurisprudência não identifica a decisão
  const soNaoId = S.filter(s => jur.some(r => r.A === s.A) && jur.filter(r => r.A === s.A).every(r => NAOID.includes(r.F.trim())));
  console.log('Situações com jurisprudência só por entrada sem decisão identificada (não contam como com decisão):', soNaoId.map(s => `${s.A} (${bloco(s)})`).join(', ') || 'nenhuma');
  if (cegaArq) {
    const cg = JSON.parse(fs.readFileSync(cegaArq, 'utf8'));
    const soM = S.filter(s => s.C === 'V' && cg[s.A] !== 'V'), soC = S.filter(s => s.C !== 'V' && cg[s.A] === 'V'), a66 = S.filter(s => s.C !== 'V' && cg[s.A] !== 'V');
    console.log(`Disputadas, V só na matriz: n ${soM.length}, mediana ${med(soM.map(nN))} | V só na cega: n ${soC.length}, mediana ${med(soC.map(nN))} | assentadas nas duas: n ${a66.length}`);
    console.log('PS V só na matriz contra V só na cega:', dec2(PS(soM.map(nN), soC.map(nN))), 'IC95%', fmt(icPS(soM.map(nN), soC.map(nN))));
    console.log('PS V só na matriz contra assentadas nas duas:', dec2(PS(soM.map(nN), a66.map(nN))), 'IC95%', fmt(icPS(soM.map(nN), a66.map(nN))));
    console.log('PS V só na cega contra assentadas nas duas:', dec2(PS(soC.map(nN), a66.map(nN))), 'IC95%', fmt(icPS(soC.map(nN), a66.map(nN))));
    console.log(`Idem, só normas fora da base legal principal: medianas ${med(soM.map(fora))} e ${med(soC.map(fora))} | PS V só na matriz contra V só na cega ${dec2(PS(soM.map(fora), soC.map(fora)))} IC95% ${fmt(icPS(soM.map(fora), soC.map(fora)))}`);
  }
}

// ---- Seção 4.2: mediana das assentadas, triagem de vigência nas assentadas e acórdãos do TCU ----
{
  console.log('\n=== Seção 4.2, assentadas, vigência e acórdãos do TCU ===');
  console.log('Mediana de normas das 74 assentadas:', med(As.map(nN)));
  const revog = new Set(T.filter(t => /Revogado/.test(t.B)).map(t => canon(t.A)));
  const aRev = As.filter(s => [...(por[s.A] || [])].some(n => revog.has(n)));
  const nt61 = [...revog].filter(n => /61\/2015/.test(n));
  const aNt = aRev.filter(s => [...(por[s.A] || [])].some(n => nt61.includes(n)));
  console.log('Assentadas que citam norma triada como revogada, exaurida ou encerrada:', aRev.length, '|', aRev.map(s => s.A).join(', '));
  console.log('  das quais citam', nt61.join(' / ') || '(NT 61/2015 não achada na triagem)', ':', aNt.length, '|', aNt.map(s => s.A).join(', '));
  const soTCU = Vs.filter(s => temJur.has(s.A) && !temJud.has(s.A));
  const cnt = {}; soTCU.forEach(s => new Set(jur.filter(r => r.A === s.A).map(r => r.F.trim())).forEach(f => cnt[f] = (cnt[f] || 0) + 1));
  const top = Object.entries(cnt).sort((x, y) => y[1] - x[1]);
  console.log('Situações em aberto só com decisão do TCU:', soTCU.length, '| acórdãos citados:', top.map(([f, n]) => f + ' ' + n).join('; '));
  const dois = top.slice(0, 2).map(x => x[0]);
  const semDois = ss => ss.filter(s => jur.some(r => r.A === s.A && !NAOID.includes(r.F.trim()) && !dois.includes(r.F.trim()))).length;
  console.log('Sem os dois acórdãos mais citados, com decisão identificada: em aberto', semDois(Vs) + '/' + Vs.length, '| assentadas', semDois(As) + '/' + As.length);
}
