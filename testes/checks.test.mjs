/* Checks obrigatórios da main (ruleset "Proteção da main"): o workflow de cada um precisa rodar em todo PR.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parse, parseDocument } from 'yaml';
import { caminho } from './util.mjs';

/** Workflow e nome do job (o nome do check no PR) de cada check obrigatório. */
const OBRIGATORIOS = {
  'ci.yml': 'Testes e build',
  'varredura-segredos.yml': 'TruffleHog',
  'navegador.yml': 'Testes de navegador',
  'revisao-dependencias.yml': 'Revisão de dependências',
};

for (const [arquivo, check] of Object.entries(OBRIGATORIOS)) {
  test(`check obrigatório "${check}" (${arquivo}) roda em todo PR para a main`, () => {
    const workflow = parse(readFileSync(caminho('.github/workflows', arquivo), 'utf8'));
    const pr = workflow.on?.pull_request;
    assert.notEqual(pr, undefined, 'o workflow precisa do gatilho pull_request');
    // Check obrigatório que não roda fica "esperando" e o PR nunca entra: nada de filtro de arquivos no gatilho.
    assert.equal(pr?.paths, undefined, 'filtro paths no pull_request');
    assert.equal(pr?.['paths-ignore'], undefined, 'filtro paths-ignore no pull_request');
    if (pr?.branches) assert.ok(pr.branches.includes('main'), 'o gatilho precisa incluir a main');
    const nomes = Object.values(workflow.jobs).map((job) => job.name);
    assert.ok(nomes.includes(check), `falta o job com o nome "${check}"`);
    // Job pulado por "if" conta como aprovado: a decisão de pular fica num passo, que reprova o job se der erro.
    for (const job of Object.values(workflow.jobs)) assert.equal(job.if, undefined, 'condição "if" no job');
  });
}

test('todos os workflows são YAML válido', () => {
  // Workflow com YAML inválido não roda: o GitHub só mostra uma execução "failure" sem nenhum job.
  for (const arquivo of readdirSync(caminho('.github/workflows')).filter((a) => /\.ya?ml$/.test(a))) {
    const { errors } = parseDocument(readFileSync(caminho('.github/workflows', arquivo), 'utf8'));
    assert.deepEqual(errors.map((e) => e.message), [], arquivo);
  }
});
