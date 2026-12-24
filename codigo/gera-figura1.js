// Figura 1: atos normativos distintos por situação, por bloco de classes (pontos empilhados + mediana).
// Uso: node gera-figura1.js contagens.json saida.svg
const fs = require('fs');
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const W = 1600, H = 900, L = 150, R = 200, T = 50, B = 190, ymax = 30;
const y = v => T + (H - T - B) * (1 - v / ymax);
const blocos = [['C+L', 'Conta integralmente', 'ou até o limite (C e L, n = 57)'], ['S+R+N+E', 'Demais situações assentadas', '(S, N, R e E, n = 17)'], ['V', 'Em aberto', '(V, n = 25)']];
const larg = (W - L - R) / 3, r = 9, passo = 20, tinta = '#1f2937', ponto = '#2f5f8a', grade = '#d1d5db';
const med = a => { a = [...a].sort((x, y) => x - y); const n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif"><rect width="${W}" height="${H}" fill="#ffffff"/>`;
for (let v = 0; v <= ymax; v += 5) s += `<line x1="${L}" x2="${W - 60}" y1="${y(v)}" y2="${y(v)}" stroke="${grade}" stroke-width="1"/><text x="${L - 16}" y="${y(v) + 9}" font-size="26" text-anchor="end" fill="${tinta}">${v}</text>`;
s += `<text transform="translate(48 ${(T + H - B) / 2}) rotate(-90)" font-size="28" text-anchor="middle" fill="${tinta}">Normas e orientações distintas por situação</text>`;
blocos.forEach(([k, r1, r2], j) => {
  const cx = L + larg * (j + .5), vals = d[k], cont = {};
  // linha da mediana antes dos pontos, para não cobri-los
  const m = med(vals);
  s += `<line x1="${cx - 150}" x2="${cx + 150}" y1="${y(m)}" y2="${y(m)}" stroke="${tinta}" stroke-width="4"/><text x="${cx + 160}" y="${y(m) + 9}" font-size="26" fill="${tinta}">mediana ${String(m).replace('.', ',')}</text>`;
  for (const v of [...vals].sort((a, b) => a - b)) {
    const n = cont[v] = (cont[v] || 0) + 1, desl = (n % 2 ? 1 : -1) * Math.floor(n / 2) * passo;
    s += `<circle cx="${cx + desl}" cy="${y(v)}" r="${r}" fill="${ponto}" stroke="#ffffff" stroke-width="2"/>`;
  }
  s += `<text x="${cx}" y="${H - B + 60}" font-size="28" text-anchor="middle" fill="${tinta}">${r1}</text><text x="${cx}" y="${H - B + 100}" font-size="26" text-anchor="middle" fill="#4b5563">${r2}</text>`;
});
s += `<line x1="${L}" x2="${W - 60}" y1="${y(0)}" y2="${y(0)}" stroke="${tinta}" stroke-width="2"/></svg>`;
fs.writeFileSync(process.argv[3], s);
