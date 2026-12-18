/* Confere o /llms.txt gerado (resumo do site para assistentes de IA, https://llmstxt.org):
 * formato da proposta e uma linha por página em cada idioma, com o endereço final do site.
 * Rode depois do build:  pnpm run test:site */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { caminho } from '../testes/util.mjs';
import { PAGINAS, IDIOMAS, link } from '../src/lib/idiomas.ts';

const SITE = 'https://www.impulsogov.org';
const llms = readFileSync(caminho('dist/llms.txt'), 'utf8');
const linhas = llms.split('\n');

test('llms.txt: um título (#), um resumo (>) e uma seção (##) por idioma', () => {
  assert.match(linhas[0], /^# \S/, 'a primeira linha é o nome do site');
  assert.equal(linhas.filter((l) => l.startsWith('# ')).length, 1, 'só um título principal');
  assert.equal(linhas.filter((l) => /^> \S/.test(l)).length, 1, 'um resumo');
  assert.equal(linhas.filter((l) => l.startsWith('## ')).length, IDIOMAS.length);
});

test('llms.txt: cada página aparece uma vez por idioma, com título, endereço final e descrição', () => {
  const itens = linhas.filter((l) => l.startsWith('- '));
  const enderecos = itens.map((l) => /^- \[[^\]]+\]\(([^)\s]+)\): \S/.exec(l)?.[1]);
  assert.ok(enderecos.every(Boolean), `linha fora do formato "- [título](endereço): descrição":\n${itens.filter((_, i) => !enderecos[i]).join('\n')}`);
  const esperados = IDIOMAS.flatMap((idioma) => Object.keys(PAGINAS).map((pagina) => SITE + link(idioma, pagina)));
  assert.deepEqual([...enderecos].sort(), [...esperados].sort(), 'Página nova ou removida? Atualize COLECAO em src/pages/llms.txt.ts.');
  for (const endereco of enderecos) {
    assert.ok(existsSync(caminho('dist', new URL(endereco).pathname, 'index.html')), `${endereco}: página não foi gerada`);
  }
});
