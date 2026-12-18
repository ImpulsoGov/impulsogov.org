/* Confere os valores (não só a presença) do que o Google e as redes sociais leem:
 * hreflang de cada página aponta para a versão certa em cada idioma, og:url é o canonical,
 * og:image é um arquivo que existe e o sitemap traz exatamente as páginas com suas alternativas.
 * Rode depois do build:  pnpm run test:site */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { caminho, listar, rel } from '../testes/util.mjs';
import { PAGINAS, IDIOMAS, CODIGO_OG, link } from '../src/lib/idiomas.ts';

const SITE = 'https://www.impulsogov.org';
const enderecos = IDIOMAS.flatMap((idioma) =>
  Object.keys(PAGINAS).map((pagina) => ({ idioma, pagina, endereco: link(idioma, pagina) })));
const html = (endereco) => readFileSync(caminho('dist', endereco, 'index.html'), 'utf8');
const atributo = (texto, regex) => regex.exec(texto)?.[1];
const meta = (texto, nome) => atributo(texto, new RegExp(`<meta (?:name|property)="${nome}" content="([^"]*)"`));

test('o site gerado tem exatamente as páginas de PAGINAS nos dois idiomas', () => {
  const geradas = listar(caminho('dist'), (a) => a.endsWith('index.html'))
    .map((a) => '/' + rel(a).replace(/^dist\//, '').replace(/index\.html$/, ''))
    .filter((e) => !e.includes('404'))
    .sort();
  assert.deepEqual(geradas, enderecos.map((e) => e.endereco).sort(), 'Página nova ou removida? Atualize PAGINAS em src/lib/idiomas.ts.');
});

test('hreflang de cada página aponta para a mesma página no outro idioma', () => {
  for (const { pagina, endereco } of enderecos) {
    const h = html(endereco);
    const alternativa = (lang) => atributo(h, new RegExp(`<link rel="alternate" hreflang="${lang}" href="([^"]+)"`));
    assert.equal(alternativa('pt-BR'), SITE + link('pt', pagina), `${endereco}: hreflang pt-BR`);
    assert.equal(alternativa('en'), SITE + link('en', pagina), `${endereco}: hreflang en`);
    assert.equal(alternativa('x-default'), SITE + link('pt', pagina), `${endereco}: hreflang x-default`);
  }
});

test('Open Graph: og:url igual ao canonical, idioma certo e imagem que existe', () => {
  for (const { idioma, endereco } of enderecos) {
    const h = html(endereco);
    const canonical = atributo(h, /<link rel="canonical" href="([^"]+)"/);
    assert.equal(meta(h, 'og:url'), canonical, `${endereco}: og:url diferente do canonical`);
    assert.equal(meta(h, 'og:locale'), CODIGO_OG[idioma], `${endereco}: og:locale`);
    const imagem = meta(h, 'og:image');
    assert.ok(imagem?.startsWith(SITE + '/'), `${endereco}: og:image precisa de endereço completo em ${SITE}`);
    const arquivo = caminho('dist', decodeURIComponent(new URL(imagem).pathname));
    assert.ok(existsSync(arquivo), `${endereco}: og:image aponta para arquivo que não foi gerado (${imagem})`);
  }
});

test('sitemap traz cada página uma vez, com as versões nos dois idiomas e o x-default', () => {
  const sitemap = readFileSync(caminho('dist/sitemap-0.xml'), 'utf8');
  const blocos = [...sitemap.matchAll(/<url>(.*?)<\/url>/gs)].map((m) => m[1]);
  const locs = blocos.map((b) => atributo(b, /<loc>([^<]+)<\/loc>/)).sort();
  assert.deepEqual(locs, enderecos.map((e) => SITE + e.endereco).sort(), 'sitemap com páginas a mais ou a menos');
  for (const { pagina, endereco } of enderecos) {
    const bloco = blocos.find((b) => b.includes(`<loc>${SITE}${endereco}</loc>`));
    for (const [lang, idioma] of [['pt-BR', 'pt'], ['en', 'en'], ['x-default', 'pt']]) {
      assert.ok(bloco.includes(`hreflang="${lang}" href="${SITE}${link(idioma, pagina)}"`), `${endereco}: sitemap sem alternativa ${lang}`);
    }
  }
});

test('sitemap não informa data de alteração (lastmod) que o build não conhece', () => {
  // A hora do build em todas as páginas diria ao Google que o site inteiro muda a cada publicação.
  assert.doesNotMatch(readFileSync(caminho('dist/sitemap-0.xml'), 'utf8'), /<lastmod>/);
});
