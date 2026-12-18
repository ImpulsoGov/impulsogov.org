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

test('Lighthouse: nota abaixo da meta, em qualquer das quatro categorias, reprova o check', () => {
  for (const categoria of ['performance', 'accessibility', 'best-practices', 'seo']) {
    const [nivel, opcoes] = ci.assert.assertions[`categories:${categoria}`] ?? [];
    assert.equal(nivel, 'error', `${categoria}: nível`);
    assert.ok(opcoes?.minScore > 0 && opcoes.minScore <= 1, `${categoria}: meta entre 0 e 1`);
    assert.equal(opcoes.aggregationMethod, 'median', `${categoria}: a meta vale para a mediana das medições`);
  }
});

test('Lighthouse mede cada página um número ímpar de vezes, três ou mais, para a mediana existir', () => {
  const vezes = ci.collect.numberOfRuns;
  assert.ok(vezes >= 3 && vezes % 2 === 1, `numberOfRuns é ${vezes}`);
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

test('resumo do Lighthouse: de várias medições da mesma página, mostra a de desempenho mediano', () => {
  const medicao = (endereco, desempenho, tbt) => ({
    finalDisplayedUrl: `http://localhost:1234${endereco}`,
    categories: { performance: { title: 'Performance', score: desempenho, auditRefs: [] } },
    audits: { 'total-blocking-time': { displayValue: tbt } },
  });
  const resumo = resumir([medicao('/', 0.84, '650 ms'), medicao('/', 1, '0 ms'), medicao('/', 0.99, '40 ms'), medicao('/en/', 1, '0 ms'), medicao('/en/', 1, '10 ms'), medicao('/en/', 0.98, '60 ms')]);
  assert.match(resumo, /mediana de 3 medições por página/);
  assert.match(resumo, /\| \/ \| 99 \| – \| 40 ms \| – \|\n\| \/en\/ \| 100 \|/);
  assert.doesNotMatch(resumo, /650 ms|\| 84 \|/);
});
