/* Configuração da Vercel (vercel.json): endereços com barra no fim, cabeçalhos de segurança e testes no build.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho, vercel } from './util.mjs';

const v = vercel();
const cabecalhos = (origem) => Object.fromEntries((v.headers.find((h) => h.source === origem && !h.has)?.headers ?? []).map((h) => [h.key, h.value]));

test('endereços: barra no fim ligada e redirecionamentos já apontam para o endereço final', () => {
  assert.equal(v.trailingSlash, true);
  const semBarra = v.redirects
    .map((r) => r.destination.split('#')[0])
    .filter((d) => d.startsWith('/') && !d.endsWith('/') && !/\.[a-z0-9]+$/i.test(d));
  assert.deepEqual(semBarra, [], 'Destino de página sem barra no fim causa um segundo redirecionamento.');
});

test('endereços antigos de página são escritos com barra no fim', () => {
  // Com a barra no fim ligada, a Vercel primeiro leva /about para /about/ e só então procura o redirecionamento.
  // Uma origem escrita sem a barra nunca casa, e o endereço antigo cai na página de erro.
  const semBarra = v.redirects
    .map((r) => r.source)
    .filter((o) => !o.endsWith('/') && !/\.[a-z0-9]+$/i.test(o) && !o.includes(':'));
  assert.deepEqual(semBarra, [], 'Escreva a origem com barra no fim (ex.: "/about/").');
});

test('redirecionamentos levam só a endereços do próprio site', () => {
  const externos = v.redirects.filter((r) => !r.destination.startsWith('/') || r.destination.startsWith('//')).map((r) => r.source);
  assert.deepEqual(externos, [], 'Redirecionamento para outro site pede revisão: pode ser usado para enganar quem clica num link do domínio.');
});

test('cabeçalhos de segurança em todas as respostas', () => {
  const todos = cabecalhos('/(.*)');
  assert.equal(todos['X-Content-Type-Options'], 'nosniff');
  assert.equal(todos['X-Frame-Options'], 'DENY');
  assert.ok(todos['Referrer-Policy']);
  assert.ok(todos['Permissions-Policy']);
});

test('SVG aberto direto no navegador não roda script', () => {
  const csp = cabecalhos('/(.*)\\.svg')['Content-Security-Policy'] ?? '';
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /sandbox/);
});

test('o build de produção roda os testes antes e depois de gerar o site', () => {
  assert.match(v.buildCommand, /pnpm test\b.*pnpm run build.*pnpm run test:site/);
});

test('security.txt existe e aponta para o canal privado', (t) => {
  const txt = readFileSync(caminho('public/.well-known/security.txt'), 'utf8');
  assert.match(txt, /^Contact: https:\/\/github\.com\/ImpulsoGov\/impulsogov\.org\/security\/advisories\/new$/m);
  const validade = new Date(/^Expires: (.+)$/m.exec(txt)[1]);
  assert.ok(!Number.isNaN(validade.getTime()), 'data de validade ilegível');
  // Validade vencida não bloqueia PR de conteúdo: vira aviso para os mantenedores renovarem.
  const dias = Math.round((validade - Date.now()) / 86400000);
  if (dias < 60) t.diagnostic(`AVISO public/.well-known/security.txt vence em ${dias} dias: atualize a linha Expires (assunto dos mantenedores)`);
});

test('endereço inexistente em /en/ mostra a página de erro em inglês, com status 404', () => {
  // A Vercel só usa sozinha a 404.html da raiz (português). A rota vem depois de "filesystem": páginas e
  // arquivos de /en/ que existem continuam sendo servidos, e só o endereço que não existe recebe a página
  // de erro em inglês. O status 404 diz ao Google que o endereço não existe (um rewrite responderia 200).
  assert.deepEqual(v.routes, [{ handle: 'filesystem' }, { src: '/en/.*', status: 404, dest: '/en/404/index.html' }],
    'Rota nova pede revisão: ela pode trocar o que um endereço do site mostra.');
  assert.equal(v.rewrites, undefined, 'Rewrite novo pede revisão: ele pode trocar o que um endereço do site mostra.');
});
