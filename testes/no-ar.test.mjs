/* Conferência do site no ar (ferramentas/conferir-no-ar.mjs): o que é conferido e como uma resposta é avaliada.
 * Roda sem acessar a internet:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho, vercel } from './util.mjs';
import { PAGINAS, link } from '../src/lib/idiomas.ts';
import { avaliar, conferencias, erroDeIndexacao } from '../ferramentas/conferir-no-ar.mjs';

const BASE = 'https://www.impulsogov.org';
const lista = conferencias(vercel());
const de = (endereco) => lista.find((c) => c.endereco === endereco);
const SEGUROS = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'x', 'permissions-policy': 'x', 'strict-transport-security': 'max-age=1' };

test('site no ar: confere todas as páginas nos dois idiomas, com os cabeçalhos de segurança', () => {
  for (const idioma of ['pt', 'en']) {
    for (const pagina of Object.keys(PAGINAS)) {
      const c = de(link(idioma, pagina));
      assert.ok(c, `falta conferir ${link(idioma, pagina)}`);
      assert.equal(c.status, 200);
      assert.equal(c.seguranca, true);
    }
  }
});

test('site no ar: confere cada redirecionamento de endereço fixo do vercel.json e as duas páginas de erro', () => {
  const fixos = vercel().redirects.filter((r) => !/[:(*]/.test(r.source));
  assert.ok(fixos.length > 0);
  for (const r of fixos) {
    assert.deepEqual({ status: de(r.source)?.status, destino: de(r.source)?.destino }, { status: r.permanent ? 308 : 307, destino: r.destination }, r.source);
  }
  assert.equal(de('/endereco-que-nao-existe/').status, 404);
  assert.ok(de('/en/address-that-does-not-exist/').contem.includes('<html lang="en"'));
});

test('site no ar: resposta certa passa; status, destino, cabeçalho ou conteúdo errado é apontado', () => {
  const pagina = de('/apoie/');
  const certa = { status: 200, cabecalhos: { 'content-type': 'text/html; charset=utf-8', ...SEGUROS }, corpo: '<html lang="pt-BR"><meta http-equiv="content-security-policy" content="x">' };
  assert.deepEqual(avaliar(pagina, certa, BASE), []);
  assert.match(avaliar(pagina, { ...certa, status: 500 }, BASE).join(), /status 500/);
  assert.match(avaliar(pagina, { ...certa, cabecalhos: { 'content-type': 'text/html' } }, BASE).join(), /sem os cabeçalhos de segurança: x-content-type-options/);
  assert.match(avaliar(pagina, { ...certa, corpo: '<html lang="en">' }, BASE).join(), /não tem <html lang="pt-BR"/);

  const antigo = de('/about/');
  assert.deepEqual(avaliar(antigo, { status: 308, cabecalhos: { location: '/sobre-nos/' }, corpo: '' }, BASE), []);
  assert.match(avaliar(antigo, { status: 308, cabecalhos: { location: '/' }, corpo: '' }, BASE).join(), /redireciona para \/, esperado \/sobre-nos\//);
  assert.match(avaliar(antigo, { status: 308, cabecalhos: { location: 'https://outro.exemplo/sobre-nos/' }, corpo: '' }, BASE).join(), /outro site/);
  assert.match(avaliar(antigo, { status: 404, cabecalhos: {}, corpo: '' }, BASE).join(), /status 404.*sem Location/);
});

test('site no ar: o domínio oficial não pode pedir noindex; os outros endereços precisam pedir', () => {
  const sem = { cabecalhos: {}, corpo: '<html>' };
  const comCabecalho = { cabecalhos: { 'x-robots-tag': 'noindex' }, corpo: '<html>' };
  const comMeta = { cabecalhos: {}, corpo: '<meta name="robots" content="noindex, nofollow">' };
  assert.equal(erroDeIndexacao('https://www.impulsogov.org', sem), null);
  assert.match(erroDeIndexacao('https://www.impulsogov.org', comCabecalho), /não indexar/);
  assert.match(erroDeIndexacao('https://www.impulsogov.org', comMeta), /não indexar/);
  assert.equal(erroDeIndexacao('https://impulsogov-org.vercel.app', comCabecalho), null);
  assert.match(erroDeIndexacao('https://impulsogov-org.vercel.app', sem), /sem "noindex"/);
});

test('o workflow do site no ar passa o endereço por variável de ambiente, nunca dentro do comando', () => {
  const yml = readFileSync(caminho('.github/workflows/site-no-ar.yml'), 'utf8');
  const comandos = [...yml.matchAll(/^\s+run: (\|\n(?:\s{10,}.*\n?)+|.*)$/gm)].map((m) => m[1]).join('\n');
  assert.ok(comandos.includes('conferir-no-ar.mjs "$URL_SITE"'));
  assert.doesNotMatch(comandos, /\$\{\{/, 'expressão ${{ }} dentro de run: vira parte do comando');
  // Quem é avisado na issue de alerta fica nas configurações do repositório, não no arquivo.
  assert.match(yml, /AVISAR: \$\{\{ vars\.TIME_DOS_ALERTAS \}\}/);
  assert.ok(comandos.includes('Aviso para $AVISAR.'));
});
