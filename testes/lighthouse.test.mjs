/* Configuração do Lighthouse (.lighthouserc.json): páginas medidas e metas.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho } from './util.mjs';
import { PAGINAS, link } from '../src/lib/idiomas.ts';
import { resumir } from '../ferramentas/resumir-lighthouse.mjs';

const ci = JSON.parse(readFileSync(caminho('.lighthouserc.json'), 'utf8')).ci;

test('Lighthouse mede todas as páginas em português e a página inicial em inglês', () => {
  const medidas = ci.collect.url.map((u) => new URL(u).pathname).sort();
  const esperadas = [...Object.keys(PAGINAS).map((pagina) => link('pt', pagina)), link('en', 'home')].sort();
  assert.deepEqual(medidas, esperadas, 'Página nova ou removida? Atualize a lista "url" em .lighthouserc.json.');
});

test('Lighthouse: metas das quatro categorias são avisos, não bloqueiam o PR', () => {
  for (const categoria of ['performance', 'accessibility', 'best-practices', 'seo']) {
    const [nivel, opcoes] = ci.assert.assertions[`categories:${categoria}`] ?? [];
    assert.equal(nivel, 'warn', `${categoria}: nível`);
    assert.ok(opcoes?.minScore > 0 && opcoes.minScore <= 1, `${categoria}: meta entre 0 e 1`);
  }
});

test('resumo do Lighthouse: uma linha por página, com as notas e as auditorias reprovadas', () => {
  const relatorio = (endereco, acessibilidade) => ({
    finalDisplayedUrl: `http://localhost:1234${endereco}`,
    categories: {
      performance: { title: 'Performance', score: 0.784, auditRefs: [] },
      accessibility: { title: 'Accessibility', score: acessibilidade, auditRefs: [{ id: 'color-contrast', weight: 7 }, { id: 'manual', weight: 0 }] },
    },
    audits: {
      'largest-contentful-paint': { displayValue: '3.1 s' },
      'color-contrast': { title: 'Contraste insuficiente', score: acessibilidade < 1 ? 0 : 1 },
      manual: { title: 'Conferência manual', score: 0 },
    },
  });
  const resumo = resumir([relatorio('/sobre-nos/', 0.97), relatorio('/', 1)]);
  assert.match(resumo, /\| \/ \| 78 \| 100 \| 3\.1 s \| – \| – \|\n\| \/sobre-nos\/ \| 78 \| 97 \|/);
  assert.match(resumo, /- \/sobre-nos\/ \(Accessibility\): Contraste insuficiente/);
  assert.doesNotMatch(resumo, /Conferência manual|- \/ \(/);
  assert.match(resumir([]), /Nenhum relatório/);
});
