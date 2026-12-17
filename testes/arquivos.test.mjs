/* Tamanho e nome dos arquivos de imagem, vídeo e PDF.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { caminho, listar, rel, tamanho } from './util.mjs';
import { LIMITES, LIMITE_TOTAL_DOCUMENTOS, COMO_RESOLVER, tipoDoArquivo, emMB } from './limites.mjs';

const midia = [...listar(caminho('src/assets')), ...listar(caminho('public'))].filter((a) => tipoDoArquivo(a));

for (const tipo of Object.keys(LIMITES)) {
  test(`${tipo}: cada arquivo até ${emMB(LIMITES[tipo].bytes)}`, () => {
    const grandes = midia
      .filter((a) => tipoDoArquivo(a) === tipo && tamanho(a) > LIMITES[tipo].bytes)
      .map((a) => `  ✗ ${rel(a)} tem ${emMB(tamanho(a))}`);
    assert.equal(
      grandes.length,
      0,
      `\n${grandes.join('\n')}\nLimite: ${emMB(LIMITES[tipo].bytes)} por arquivo.\nComo resolver: ${COMO_RESOLVER[tipo]}`,
    );
  });
}

test(`documentos: soma dos PDFs em public/documentos até ${emMB(LIMITE_TOTAL_DOCUMENTOS)}`, () => {
  const pdfs = listar(caminho('public/documentos'), (a) => a.toLowerCase().endsWith('.pdf'));
  const total = pdfs.reduce((s, a) => s + tamanho(a), 0);
  const maiores = pdfs
    .sort((a, b) => tamanho(b) - tamanho(a))
    .slice(0, 5)
    .map((a) => `  · ${rel(a)} (${emMB(tamanho(a))})`);
  assert.ok(
    total <= LIMITE_TOTAL_DOCUMENTOS,
    `\nOs PDFs somam ${emMB(total)} (limite ${emMB(LIMITE_TOTAL_DOCUMENTOS)}). Maiores:\n${maiores.join('\n')}\nComo resolver: ${COMO_RESOLVER.totalDocumentos}`,
  );
});

test('nomes de arquivo: minúsculas, sem acento e sem espaço', () => {
  const ruins = midia
    .map(rel)
    .filter((r) => !/^[a-z0-9/._-]+$/.test(r))
    .map((r) => `  ✗ ${r}`);
  assert.equal(
    ruins.length,
    0,
    `\n${ruins.join('\n')}\nRenomeie usando só letras minúsculas sem acento, números e hífen (ex.: foto-maria-luiza.jpg). Se for troca de um arquivo que já existe, use o mesmo nome do antigo.`,
  );
});

test('formatos: sem GIF, BMP, TIFF ou HEIC', () => {
  const proibidos = [...listar(caminho('src/assets')), ...listar(caminho('public'))]
    .filter((a) => /\.(gif|bmp|tiff?|heic)$/i.test(a))
    .map((a) => `  ✗ ${rel(a)}`);
  assert.equal(
    proibidos.length,
    0,
    `\n${proibidos.join('\n')}\nImagens: use JPG, PNG, WebP ou SVG. Animações: vídeo MP4 + WebM (peça ao Claude para converter).`,
  );
});

test('public/documentos só tem PDF', () => {
  const outros = listar(caminho('public/documentos'))
    .filter((a) => !a.toLowerCase().endsWith('.pdf'))
    .map((a) => `  ✗ ${rel(a)}`);
  assert.equal(outros.length, 0, `\n${outros.join('\n')}\nNa pasta de documentos só entram arquivos .pdf.`);
});

test('SVG sem script, eventos ou referências externas', () => {
  // SVG é servido do próprio domínio: aberto direto no navegador, um <script> dentro dele rodaria no site.
  const PERIGOSO = /<script|<iframe|<embed|<object|\ssrc\s*=\s*["']?(?:https?:)?\/\/|\son[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=\s*["']?(?:https?:)?\/\/|@import|url\(\s*["']?(?:https?:)?\/\//i;
  const ruins = [...listar(caminho('src/assets')), ...listar(caminho('public'))]
    .filter((a) => a.toLowerCase().endsWith('.svg'))
    .filter((a) => PERIGOSO.test(readFileSync(a, 'utf8')))
    .map((a) => `  ✗ ${rel(a)}`);
  assert.equal(
    ruins.length,
    0,
    `\n${ruins.join('\n')}\nEstes SVGs têm script, evento (onclick, onload...), link javascript: ou referência a outro site.\nComo resolver: exporte o SVG de novo do Figma (Export → SVG), sem interações.`,
  );
});
