// Conferência dos casos datados A a F (Quadro A1 e Apêndice A do artigo).
// Dados fictícios. Sem dependências: roda com Node.js 18 ou superior.
// Uso: node conferencia-quinquenio.js            (imprime a tabela e confere)
//      node conferencia-quinquenio.js --csv      (grava resultados.csv ao lado do script)
// Convenções: datas em calendário civil, extremidades incluídas, cada data contada uma vez,
// exclusões tratadas como união de conjuntos de dias. O efeito jurídico das entradas é pressuposto.
"use strict";
const fs = require("fs");
const path = require("path");

const LIMIAR = 1825;              // art. 87 combinado com o art. 101 da Lei nº 8.112/1990
const DIA = 86400000;

const d = (s) => { const [dd, mm, aa] = s.split("/").map(Number); return Date.UTC(aa, mm - 1, dd); };
const br = (t) => new Date(t).toISOString().slice(0, 10).split("-").reverse().join("/");
const dias = (ini, fim) => { const out = []; for (let t = d(ini); t <= d(fim); t += DIA) out.push(t); return out; };

// Lista os dias de exercício, retira a união das exclusões e devolve a posição LIMIAR, se houver.
function apurar(inicio, referencia, exclusoes) {
  const uniao = new Set(exclusoes.flatMap(([a, b]) => dias(a, b)));
  const elegiveis = dias(inicio, referencia).filter((t) => !uniao.has(t));
  const marco = elegiveis.length >= LIMIAR ? elegiveis[LIMIAR - 1] : null;
  return {
    excluidos: uniao.size,
    computaveis: elegiveis.length,
    integralizacao: marco ? br(marco) : null,
    diaSeguinte: marco ? br(marco + DIA) : null,
  };
}

// Limite de cômputo em janela (licença por doença em pessoa da família, art. 103, II, da
// Lei nº 8.112/1990 e art. 24 da Lei nº 12.269/2010): até 30 dias na janela de 12 meses.
function limiteFamilia(primeiro, segundo, teto = 30) {
  const usados = dias(...primeiro).length;
  const seg = dias(...segundo);
  const saldo = Math.max(0, teto - usados);
  const comp = seg.slice(0, saldo), exc = seg.slice(saldo);
  return {
    primeiroEvento: usados,
    computados: comp.length,
    computadosDe: comp.length ? `${br(comp[0])} a ${br(comp[comp.length - 1])}` : "-",
    excedentes: exc.length,
    excedentesDe: exc.length ? `${br(exc[0])} a ${br(exc[exc.length - 1])}` : "-",
  };
}

const INICIO = "01/03/2020", REFERENCIA = "10/03/2025";
const B = [["24/02/2025", "27/02/2025"]];
const C = [...B, ["26/02/2025", "01/03/2025"]];
const D = [...B, ["26/02/2025", "28/02/2025"]];

const res = {
  A: apurar(INICIO, REFERENCIA, []),
  B: apurar(INICIO, REFERENCIA, B),
  C: apurar(INICIO, REFERENCIA, C),
  D: apurar(INICIO, REFERENCIA, D),
  E: limiteFamilia(["10/01/2025", "05/02/2025"], ["10/02/2025", "16/02/2025"]),
  F: apurar(INICIO, "04/03/2025", C),
};
const ate2024 = dias(INICIO, "31/12/2024").length;

// Valores esperados, tal como publicados no Quadro A1 do Apêndice A.
const esperado = [
  ["A excluídos", res.A.excluidos, 0], ["A integralização", res.A.integralizacao, "27/02/2025"], ["A dia seguinte", res.A.diaSeguinte, "28/02/2025"],
  ["A dias até 31/12/2024", ate2024, 1767],
  ["B excluídos", res.B.excluidos, 4], ["B integralização", res.B.integralizacao, "03/03/2025"], ["B dia seguinte", res.B.diaSeguinte, "04/03/2025"],
  ["C excluídos", res.C.excluidos, 6], ["C integralização", res.C.integralizacao, "05/03/2025"], ["C dia seguinte", res.C.diaSeguinte, "06/03/2025"],
  ["C soma sem união", 4 + dias("26/02/2025", "01/03/2025").length, 8],
  ["D excluídos", res.D.excluidos, 5], ["D integralização", res.D.integralizacao, "04/03/2025"], ["D dia seguinte", res.D.diaSeguinte, "05/03/2025"],
  ["E primeiro evento", res.E.primeiroEvento, 27], ["E computados", res.E.computados, 3], ["E excedentes", res.E.excedentes, 4],
  ["E parcela computada", res.E.computadosDe, "10/02/2025 a 12/02/2025"], ["E parcela excedente", res.E.excedentesDe, "13/02/2025 a 16/02/2025"],
  ["F computáveis até o corte", res.F.computaveis, 1824], ["F integralização", res.F.integralizacao, null],
];

let falhas = 0;
console.log("Conferência dos casos A a F\n");
for (const [nome, obtido, esp] of esperado) {
  const ok = obtido === esp;
  if (!ok) falhas++;
  console.log(`${ok ? "OK   " : "FALHA"} ${nome.padEnd(28)} obtido ${String(obtido).padEnd(24)} esperado ${esp}`);
}
console.log(`\n${esperado.length - falhas} de ${esperado.length} verificações conferem.`);

if (process.argv.includes("--csv")) {
  const linhas = ["verificacao;obtido;esperado;confere", ...esperado.map(([n, o, e]) => `${n};${o};${e};${o === e ? "sim" : "nao"}`)];
  fs.writeFileSync(path.join(__dirname, "resultados.csv"), "﻿" + linhas.join("\r\n") + "\r\n", "utf8");
  console.log("resultados.csv gravado.");
}
process.exit(falhas ? 1 : 0);
