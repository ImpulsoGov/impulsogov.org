/* Testes do site gerado (pasta dist/). Rode depois do build:
 *   pnpm run build && pnpm run test:site
 * Confere o que o Google, quem usa leitor de tela e quem compartilha o link vão ver. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { caminho, listar, rel, vercel } from '../testes/util.mjs';
import { siteIndexavel } from '../src/config.ts';
import { tokenTelemetria } from '../src/lib/telemetria.ts';
import { PAGINAS } from '../src/lib/idiomas.ts';

const DIST = caminho('dist');
if (!existsSync(DIST)) {
  throw new Error('Pasta dist/ não existe. Rode "pnpm run build" antes de "pnpm run test:site".');
}

const paginas = listar(DIST, (a) => a.endsWith('.html')).map((arquivo) => {
  const endereco = '/' + rel(arquivo).replace(/^dist\//, '').replace(/index\.html$/, '').replace(/\.html$/, '');
  return { arquivo, endereco, html: readFileSync(arquivo, 'utf8'), e404: /404/.test(endereco) };
});
const normais = paginas.filter((p) => !p.e404);
const meta = (html, nome) =>
  new RegExp(`<meta (?:name|property)="${nome}" content="([^"]*)"`).exec(html)?.[1];

test('site gerado tem todas as páginas de PAGINAS nos dois idiomas e as duas 404', () => {
  assert.equal(normais.length, Object.keys(PAGINAS).length * 2, `Páginas encontradas: ${normais.map((p) => p.endereco).join(', ')}`);
  assert.equal(paginas.filter((p) => p.e404).length, 2);
});

test('indexação: páginas sem "noindex" (produção) e 404 sempre com "noindex"', () => {
  // O build do CI e o de produção rodam sem VERCEL_ENV=preview, então o esperado é indexável.
  const esperado = siteIndexavel(process.env);
  for (const p of normais) {
    const temNoindex = /<meta name="robots" content="noindex/.test(p.html);
    assert.equal(temNoindex, !esperado, `${p.endereco}: noindex ${temNoindex ? 'presente' : 'ausente'}`);
  }
  for (const p of paginas.filter((p) => p.e404)) {
    assert.match(p.html, /<meta name="robots" content="noindex/, `${p.endereco} deveria ter noindex`);
  }
});

test('cada página tem idioma, título, descrição e imagem de compartilhamento', (t) => {
  for (const p of normais) {
    const lang = /<html lang="([^"]+)"/.exec(p.html)?.[1];
    assert.equal(lang, p.endereco.startsWith('/en/') ? 'en' : 'pt-BR', `${p.endereco}: idioma`);
    const titulo = /<title>([^<]+)<\/title>/.exec(p.html)?.[1]?.trim();
    assert.ok(titulo, `${p.endereco}: sem <title>`);
    // Tamanho é recomendação de SEO: vira aviso no relatório, não bloqueia o PR.
    if (titulo.length > 70) t.diagnostic(`AVISO ${p.endereco}: título com ${titulo.length} caracteres; o Google costuma cortar depois de ~60–70`);
    const descricao = meta(p.html, 'description');
    assert.ok(descricao, `${p.endereco}: sem descrição para o Google`);
    if (descricao.length < 50 || descricao.length > 170)
      t.diagnostic(`AVISO ${p.endereco}: descrição com ${descricao.length} caracteres; o ideal para o Google é entre 50 e 160`);
    for (const og of ['og:title', 'og:description', 'og:image', 'og:url']) {
      assert.ok(meta(p.html, og), `${p.endereco}: sem ${og} (compartilhamento no WhatsApp/LinkedIn)`);
    }
  }
});

test('página inicial de cada idioma tem dados estruturados da organização (schema.org)', () => {
  for (const endereco of ['/', '/en/']) {
    const p = normais.find((x) => x.endereco === endereco);
    const bloco = /<script type="application\/ld\+json">([^<]*)<\/script>/.exec(p.html)?.[1];
    assert.ok(bloco, `${endereco}: sem dados estruturados`);
    const grafo = JSON.parse(bloco)['@graph'] ?? [];
    const dados = grafo.find((n) => n['@type'] === 'NGO');
    assert.ok(dados, `${endereco}: sem a organização (NGO)`);
    assert.ok(grafo.some((n) => n['@type'] === 'WebSite'), `${endereco}: sem o bloco WebSite`);
    assert.equal(dados.url, 'https://www.impulsogov.org/');
    assert.match(dados.logo, /^https:\/\/www\.impulsogov\.org\/.+\.png$/, `${endereco}: logo precisa de endereço completo em PNG`);
    assert.ok(existsSync(caminho('dist' + new URL(dados.logo).pathname)), `${endereco}: arquivo do logo não foi gerado`);
    assert.ok(dados.sameAs.length > 0 && dados.sameAs.every((u) => u.startsWith('https://')), `${endereco}: redes sociais`);
  }
});

test('títulos de página não se repetem dentro do mesmo idioma', () => {
  for (const idioma of ['pt', 'en']) {
    const titulos = normais
      .filter((p) => p.endereco.startsWith('/en/') === (idioma === 'en'))
      .map((p) => /<title>([^<]+)<\/title>/.exec(p.html)?.[1]);
    const repetidos = titulos.filter((t, i) => titulos.indexOf(t) !== i);
    assert.deepEqual(repetidos, [], `Títulos repetidos em ${idioma}`);
  }
});

test('canonical e versões de idioma (hreflang) apontam para www.impulsogov.org', () => {
  for (const p of normais) {
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(p.html)?.[1];
    assert.equal(canonical, `https://www.impulsogov.org${p.endereco}`, `${p.endereco}: canonical`);
    for (const lang of ['pt-BR', 'en', 'x-default']) {
      assert.match(p.html, new RegExp(`hreflang="${lang}" href="https://www\\.impulsogov\\.org/`), `${p.endereco}: falta hreflang ${lang}`);
    }
  }
});

test('acessibilidade básica: toda imagem tem alt, um só <h1>, link para pular ao conteúdo', () => {
  for (const p of normais) {
    const semAlt = [...p.html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((t) => !/\salt(=|\s|>)/.test(t));
    assert.equal(semAlt.length, 0, `${p.endereco}: imagens sem alt:\n${semAlt.slice(0, 3).join('\n')}`);
    const h1 = (p.html.match(/<h1\b/g) ?? []).length;
    assert.equal(h1, 1, `${p.endereco}: ${h1} títulos <h1> (deve haver exatamente 1)`);
    assert.match(p.html, /href="#conteudo"|href="#main"|href="#principal"/, `${p.endereco}: sem link "pular para o conteúdo"`);
  }
});

test('sem recursos de terceiros (fontes, scripts, rastreadores)', () => {
  // Decisão de LGPD: nada é carregado de outro domínio. O SDK do Mixpanel vai empacotado no build (/_astro/) e só
  // envia eventos anônimos (docs/telemetria.md). Script ou fonte externa muda isso e exige política de privacidade.
  for (const p of paginas) {
    const externos = [...p.html.matchAll(/<(?:script|link|iframe)[^>]+(?:src|href)="(https?:\/\/[^"]+)"/g)]
      .map((m) => m[1])
      .filter((u) => !URL.canParse(u) || new URL(u).origin !== 'https://www.impulsogov.org');
    assert.deepEqual(externos, [], `${p.endereco}: recursos externos carregados`);
  }
});

test('telemetria (Mixpanel): só em produção com a variável; sem cookie nem storage no HTML', () => {
  // Fora da produção (prévia, build local, CI) nenhuma página leva o token nem o script.
  const token = tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: process.env.PUBLIC_MIXPANEL_TOKEN, VERCEL_ENV: process.env.VERCEL_ENV });
  for (const p of paginas) {
    const marcas = p.html.match(/data-telemetria\b/g) ?? [];
    if (!token) {
      assert.equal(marcas.length, 0, `${p.endereco}: telemetria presente fora da produção`);
    } else {
      assert.equal(marcas.length, 1, `${p.endereco}: telemetria ausente na produção`);
      assert.ok(p.html.includes(`data-token="${token}"`), `${p.endereco}: token diferente do configurado`);
    }
    assert.doesNotMatch(p.html, /document\.cookie|localStorage|sessionStorage/, `${p.endereco}: script da página mexe em cookie ou storage`);
  }
});

test('sitemap lista todas as páginas (sem as 404) e o robots.txt aponta para ele', () => {
  const sitemap = readFileSync(caminho('dist/sitemap-0.xml'), 'utf8');
  for (const p of normais) {
    assert.ok(sitemap.includes(`<loc>https://www.impulsogov.org${p.endereco}</loc>`), `${p.endereco} fora do sitemap`);
  }
  assert.doesNotMatch(sitemap, /404/);
  const robots = readFileSync(caminho('dist/robots.txt'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/www\.impulsogov\.org\/sitemap-index\.xml/);
  assert.doesNotMatch(robots, /Disallow: \/\s*$/m, 'robots.txt bloqueando o site inteiro');
});

test('redirecionamentos do site antigo levam a páginas e arquivos que existem', () => {
  for (const r of vercel().redirects ?? []) {
    const destino = r.destination.split('#')[0];
    const alvo = caminho('dist', destino);
    const ok = existsSync(alvo) || existsSync(caminho('dist', destino, 'index.html'));
    assert.ok(ok, `${r.source} → ${r.destination}: destino não existe no site gerado`);
  }
});

test('página pesa pouco: HTML até 400 KB', () => {
  for (const p of paginas) {
    const kb = Buffer.byteLength(p.html) / 1024;
    assert.ok(kb <= 400, `${p.endereco}: HTML com ${kb.toFixed(0)} KB`);
  }
});

test('Content-Security-Policy em todas as páginas: script só do próprio site ou com hash', () => {
  for (const p of paginas) {
    const csp = /<meta http-equiv="content-security-policy" content="([^"]+)"/.exec(p.html)?.[1];
    assert.ok(csp, `${p.endereco}: falta a Content-Security-Policy`);
    const diretiva = (nome) => csp.split(';').map((d) => d.trim()).find((d) => d.split(' ')[0] === nome) ?? '';
    const script = diretiva('script-src');
    assert.match(script, /'sha256-/, `${p.endereco}: script-src sem hashes`);
    assert.doesNotMatch(script, /'unsafe-inline'|'unsafe-eval'|\*|https?:/, `${p.endereco}: script-src liberado demais (${script})`);
    assert.doesNotMatch(diretiva('style-src'), /'unsafe-inline'/, `${p.endereco}: <style> deveria depender de hash`);
    assert.match(diretiva('default-src'), /^default-src 'self'$/);
    assert.match(diretiva('object-src'), /'none'/);
    // Cada hash de script precisa bater com um <script> da página: se o HTML for alterado depois do build, o script para.
    const hashes = new Set([...script.matchAll(/'sha256-([^']+)'/g)].map((m) => m[1]));
    for (const [, corpo] of p.html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)) {
      // O navegador troca CRLF por LF antes de calcular o hash (pré-processamento do HTML); o teste faz igual.
      const hash = createHash('sha256').update(corpo.replace(/\r\n?/g, '\n')).digest('base64');
      assert.ok(hashes.has(hash), `${p.endereco}: script inline sem hash na CSP (${corpo.slice(0, 60)}…)`);
    }
  }
});
