/* Contraste das combinações de cor de texto e fundo que o site usa (WCAG 2.2 AA).
 * As cores vêm de src/styles/identidade.css; mudar uma cor ali pode reprovar este teste.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho } from './util.mjs';

const css = readFileSync(caminho('src/styles/identidade.css'), 'utf8');
const tokens = Object.fromEntries([...css.matchAll(/--(cor-[a-z0-9-]+):\s*(#[0-9a-f]{6}|var\(--cor-[a-z0-9-]+\))/gi)].map((m) => [m[1], m[2]]));
const cor = (nome) => {
  const v = tokens[nome];
  assert.ok(v, `cor --${nome} não existe em identidade.css`);
  return v.startsWith('var(') ? cor(v.slice(6, -1)) : v;
};
const luminancia = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a, b) => {
  const [x, y] = [luminancia(cor(a)), luminancia(cor(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** [texto, fundo, mínimo, onde]. 4,5 para texto comum; 3 para título grande (24px, ou 18,66px em negrito). */
const PARES = [
  ['cor-azul-escuro', 'cor-branco', 4.5, 'texto padrão'],
  ['cor-azul-escuro', 'cor-azul-claro-fundo', 4.5, 'seções de fundo claro'],
  ['cor-azul-escuro', 'cor-azul-claro', 4.5, 'botões azul-claro, cartões de Valores'],
  ['cor-texto-sobre-escuro', 'cor-azul-escuro', 4.5, 'texto sobre o azul-escuro'],
  ['cor-texto-sobre-cor', 'cor-azul', 4.5, '"Seja um apoiador", Relatórios, botões azuis'],
  ['cor-texto-sobre-cor', 'cor-laranja', 4.5, 'botões laranja, botão do Pix, cartões laranja do Portal'],
  ['cor-texto-sobre-cor', 'cor-verde', 4.5, 'botões e cartões verdes'],
  ['cor-azul-texto', 'cor-branco', 4.5, 'etiquetas em azul'],
  ['cor-azul-texto', 'cor-azul-claro-fundo', 4.5, 'etiqueta "Quem já apoiou"'],
  ['cor-azul-titulo', 'cor-branco', 3, 'palavras em azul nos títulos ("Faça parte do impulso")'],
  ['cor-azul-titulo', 'cor-azul-claro-fundo', 3, 'palavras em azul nos títulos'],
  ['cor-verde-titulo', 'cor-branco', 3, 'palavras em verde nos títulos'],
  ['cor-laranja-titulo', 'cor-branco', 3, 'palavras em laranja nos títulos'],
  ['cor-pendente-texto', 'cor-pendente', 4.5, 'notas de pendência'],
  ['cor-foco', 'cor-branco', 3, 'contorno de foco (WCAG 2.4.13 / 1.4.11)'],
];

test('combinações de texto e fundo com contraste AA', () => {
  const ruins = PARES.filter(([t, f, min]) => contraste(t, f) < min).map(
    ([t, f, min, onde]) => `  ✗ --${t} sobre --${f}: ${contraste(t, f).toFixed(2)}:1 (mínimo ${min}:1) — ${onde}`,
  );
  assert.equal(ruins.length, 0, `\n${ruins.join('\n')}\nTexto com pouco contraste fica ilegível para quem tem baixa visão ou usa o celular no sol.\nComo resolver: escureça a cor do texto ou clareie o fundo em src/styles/identidade.css.`);
});
