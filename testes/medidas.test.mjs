/* Medidas da experiência de quem visita e erros de script (src/lib/medidas.ts): as contas e o que sai no evento.
 * Roda sem navegador:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho } from './util.mjs';
import { arredondarMedidas, calcularCls, calcularInp, eventoDaFalha } from '../src/lib/medidas.ts';
import { PROPRIEDADES_PERMITIDAS, filtrarPropriedades } from '../src/lib/telemetria.ts';

const ORIGEM = 'https://www.impulsogov.org';
const mudanca = (startTime, value, hadRecentInput = false) => ({ startTime, value, hadRecentInput });

test('CLS: vale a pior janela de mudanças seguidas, não a soma da visita inteira', () => {
  assert.equal(calcularCls([]), 0);
  assert.equal(calcularCls([mudanca(100, 0.05)]), 0.05);
  // Menos de 1 s entre uma e outra: mesma janela.
  assert.ok(Math.abs(calcularCls([mudanca(100, 0.05), mudanca(600, 0.1), mudanca(1500, 0.02)]) - 0.17) < 1e-9);
  // Mais de 1 s de intervalo: janela nova; vale a maior.
  assert.ok(Math.abs(calcularCls([mudanca(100, 0.05), mudanca(2000, 0.1), mudanca(2500, 0.1)]) - 0.2) < 1e-9);
  // Janela não passa de 5 s, mesmo com mudanças a cada 900 ms.
  const seguidas = Array.from({ length: 10 }, (_, i) => mudanca(i * 900, 0.01));
  assert.ok(Math.abs(calcularCls(seguidas) - 0.06) < 1e-9, 'seis mudanças cabem em 5 s (0 a 4500 ms)');
  // Mudança logo depois de um toque ou clique (ex.: abrir o menu) não conta.
  assert.equal(calcularCls([mudanca(100, 0.5, true), mudanca(200, 0.01)]), 0.01);
});

test('INP: a interação mais lenta, juntando os eventos de um mesmo gesto', () => {
  assert.equal(calcularInp([]), undefined);
  assert.equal(calcularInp([{ interactionId: 0, duration: 900 }, { duration: 900 }]), undefined, 'evento que não é interação (ex.: mouse por cima) não conta');
  assert.equal(calcularInp([{ interactionId: 7, duration: 48 }, { interactionId: 7, duration: 120 }, { interactionId: 9, duration: 64 }]), 120);
  // A partir de 50 interações, a pior é descartada (percentil 98).
  const muitas = Array.from({ length: 60 }, (_, i) => ({ interactionId: i + 1, duration: 40 + i }));
  assert.equal(calcularInp(muitas), 98);
  // O navegador só entrega as lentas: o total de interações da página vem à parte.
  assert.equal(calcularInp([{ interactionId: 1, duration: 500 }, { interactionId: 2, duration: 200 }], 120), 200);
  assert.equal(calcularInp([{ interactionId: 1, duration: 500 }], 400), 500, 'nunca descarta todas');
});

test('medidas: tempos em milissegundos inteiros, CLS com três casas e valor absurdo descartado', () => {
  assert.deepEqual(arredondarMedidas({ lcp: 1234.56, cls: 0.04567, inp: 88.4, ttfb: 120.5 }), { lcp: 1235, cls: 0.046, inp: 88, ttfb: 121 });
  assert.deepEqual(arredondarMedidas({ lcp: undefined, cls: 0, inp: undefined, ttfb: 0 }), { cls: 0, ttfb: 0 });
  assert.deepEqual(arredondarMedidas({ lcp: -5, cls: Number.NaN, inp: Infinity, ttfb: 7_200_000 }), {});
});

test('erro de script: só de arquivo do próprio site, e sem a mensagem do erro', () => {
  assert.deepEqual(eventoDaFalha({ tipo: 'error', nome: 'TypeError', arquivo: `${ORIGEM}/_astro/Apoie.abc123.js?v=1#x`, linha: 42 }, ORIGEM, 'apoie'), {
    nome: 'script_failed',
    propriedades: { page: 'apoie', kind: 'error', error: 'TypeError', file: '/_astro/Apoie.abc123.js', line: 42 },
  });
  // Extensão do navegador, script de outro site e "Script error." (sem arquivo): descartados.
  assert.equal(eventoDaFalha({ tipo: 'error', nome: 'TypeError', arquivo: 'chrome-extension://abcdef/content.js', linha: 1 }, ORIGEM, 'home'), undefined);
  assert.equal(eventoDaFalha({ tipo: 'error', nome: 'Error', arquivo: 'https://outro.exemplo/x.js', linha: 1 }, ORIGEM, 'home'), undefined);
  assert.equal(eventoDaFalha({ tipo: 'error', arquivo: '', linha: 0 }, ORIGEM, 'home'), undefined);
  // Nome fora do padrão de classe de erro (poderia carregar texto livre) vira "Error"; linha estranha vira 0.
  assert.deepEqual(eventoDaFalha({ tipo: 'error', nome: 'maria@exemplo.com', arquivo: `${ORIGEM}/_astro/a.js`, linha: -3 }, ORIGEM, 'home').propriedades, {
    page: 'home', kind: 'error', error: 'Error', file: '/_astro/a.js', line: 0,
  });
  assert.deepEqual(eventoDaFalha({ tipo: 'promise', nome: 'NotAllowedError' }, ORIGEM, '404').propriedades, {
    page: '404', kind: 'promise', error: 'NotAllowedError', file: '', line: 0,
  });
  assert.equal(eventoDaFalha({ tipo: 'promise' }, ORIGEM, 'home').propriedades.error, 'Error');
});

test('as propriedades dos eventos de medida e de erro passam pelo filtro; mensagem e pilha do erro, não', () => {
  const saida = filtrarPropriedades({ page: 'home', lcp: 1200, cls: 0.01, inp: 80, ttfb: 90, kind: 'error', error: 'TypeError', file: '/_astro/a.js', line: 3, message: 'x', stack: 'y' }, `${ORIGEM}/`);
  assert.deepEqual(Object.keys(saida).sort(), ['$current_url', 'cls', 'error', 'file', 'inp', 'kind', 'lcp', 'line', 'page', 'ttfb']);
  for (const proibida of ['message', 'stack', 'reason']) assert.ok(!PROPRIEDADES_PERMITIDAS.has(proibida), `${proibida} não pode estar na lista de permissão`);
  // O código que observa o navegador não lê a mensagem nem a pilha do erro.
  const navegador = readFileSync(caminho('src/lib/medidas-navegador.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(navegador, /\.message|\.stack/);
});
