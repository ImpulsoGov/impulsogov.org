/* Alerta dos workflows no Sentry (ferramentas/avisar-sentry.mjs): leitura do DSN, corpo do pedido e uso nos workflows.
 * Roda sem acessar a internet:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { caminho } from './util.mjs';
import { lerDsn, montarEnvelope, MAXIMO_DO_TEXTO } from '../ferramentas/avisar-sentry.mjs';

// Chave de mentira, montada aqui para a varredura de segredos não a confundir com uma de verdade.
const CHAVE = 'ab12'.repeat(8);
const DSN = `https://${CHAVE}@o123.ingest.us.sentry.io/456`;

test('sentry: o DSN vira chave e endereço de envio; fora do formato não vale', () => {
  assert.deepEqual(lerDsn(DSN), { chave: CHAVE, endereco: 'https://o123.ingest.us.sentry.io/api/456/envelope/' });
  assert.deepEqual(lerDsn(`  ${DSN}\n`), lerDsn(DSN));
  for (const errado of ['', undefined, 'texto', `http://${CHAVE}@o123.ingest.sentry.io/456`, 'https://o123.ingest.sentry.io/456', `https://${CHAVE}@o123.ingest.sentry.io/`, `https://${CHAVE}@o123.ingest.sentry.io/456/x`, `https://${CHAVE}@servidor.exemplo/caminho?x=1/456`]) {
    assert.equal(lerDsn(errado), null, String(errado));
  }
});

test('sentry: o corpo do pedido tem três linhas de JSON e agrupa os alertas pela origem', () => {
  const agora = new Date('2026-01-02T03:04:05.000Z');
  const linhas = montarEnvelope({ origem: 'site-no-ar', titulo: 'Site no ar: conferência falhou', texto: 'x'.repeat(MAXIMO_DO_TEXTO + 50), execucao: 'https://github.com/org/site/actions/runs/1', repositorio: 'org/site', commit: 'abc', id: 'f'.repeat(32), agora }).trimEnd().split('\n').map((linha) => JSON.parse(linha));
  assert.equal(linhas.length, 3);
  assert.deepEqual(linhas[0], { event_id: 'f'.repeat(32), sent_at: '2026-01-02T03:04:05.000Z' });
  assert.deepEqual(linhas[1], { type: 'event' });
  const evento = linhas[2];
  assert.equal(evento.message, 'Site no ar: conferência falhou');
  assert.equal(evento.level, 'error');
  assert.equal(evento.timestamp, agora.getTime() / 1000);
  assert.deepEqual(evento.fingerprint, ['site-no-ar']);
  assert.deepEqual(evento.tags, { origem: 'site-no-ar', repositorio: 'org/site' });
  assert.equal(evento.extra.texto.length, MAXIMO_DO_TEXTO);
  assert.equal(evento.extra.execucao, 'https://github.com/org/site/actions/runs/1');
  // A chave de envio vai só no cabeçalho do pedido, nunca dentro do alerta.
  assert.doesNotMatch(JSON.stringify(linhas), /dsn|sentry_key/);
});

test('sentry: sem o secret, o script não envia nada e termina sem erro', () => {
  const saida = execFileSync(process.execPath, [caminho('ferramentas/avisar-sentry.mjs'), 'site-no-ar', 'Título'], { encoding: 'utf8', env: { ...process.env, SENTRY_DSN: '' } });
  assert.match(saida, /Sem o secret SENTRY_DSN/);
  const invalido = execFileSync(process.execPath, [caminho('ferramentas/avisar-sentry.mjs'), 'site-no-ar', 'Título'], { encoding: 'utf8', env: { ...process.env, SENTRY_DSN: 'valor-fora-do-formato' } });
  assert.match(invalido, /::warning title=Sentry::/);
  assert.doesNotMatch(invalido, /valor-fora-do-formato/, 'o valor do secret não pode aparecer na saída');
});

test('os workflows de alerta passam o DSN por secret e só avisam o Sentry quando há falha', () => {
  for (const [arquivo, condicao, comando] of [
    ['site-no-ar.yml', "if: always() && steps.conferencia.outcome == 'failure'", 'node ferramentas/avisar-sentry.mjs site-no-ar "Site no ar: conferência falhou" relatorio.txt'],
    ['publicacao.yml', "if: always() && steps.decisao.outputs.acao == 'abrir'", 'node ferramentas/avisar-sentry.mjs publicacao "Publicação do site falhou" corpo.md'],
  ]) {
    const yml = readFileSync(caminho('.github/workflows', arquivo), 'utf8');
    const passo = yml.slice(yml.indexOf('- name: Avisar no Sentry'));
    assert.ok(passo.startsWith('- name: Avisar no Sentry'), `${arquivo}: falta o passo "Avisar no Sentry"`);
    assert.ok(passo.includes(condicao), `${arquivo}: condição do passo`);
    assert.ok(passo.includes('SENTRY_DSN: ${{ secrets.SENTRY_DSN }}'), `${arquivo}: o DSN vem do secret`);
    // O comando é conferido depois de ler o YAML: um ": " fora de aspas quebra o arquivo, e o texto ainda bateria.
    const passos = Object.values(parse(yml).jobs).flatMap((job) => job.steps ?? []);
    assert.equal(passos.find((p) => p.name === 'Avisar no Sentry')?.run?.trim(), comando, `${arquivo}: comando do passo`);
    // O secret só aparece no passo do Sentry, e nunca dentro de um comando.
    assert.equal(yml.split('secrets.SENTRY_DSN').length, 2, `${arquivo}: o secret aparece uma vez só`);
  }
});
