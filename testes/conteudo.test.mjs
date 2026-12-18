/* Arquivos de conteúdo (src/content): imagens e documentos citados existem, PDFs não ficam órfãos,
 * links bem formados e os dois idiomas com as mesmas páginas.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { caminho, conteudos, listar, rel, textos, vercel } from './util.mjs';
import { errosPix } from '../src/lib/pix.ts';

const arquivos = conteudos();
const todos = arquivos.flatMap((c) => textos(c.dados).map((t) => ({ ...t, onde: `${rel(c.arquivo)} → ${t.trilha}` })));

const EXTENSOES_IMAGEM = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'svg'];
const existeImagem = (nome) => {
  const base = caminho('src/assets/imagens', nome.replace(/^\//, ''));
  return existsSync(base) || EXTENSOES_IMAGEM.some((e) => existsSync(`${base}.${e}`));
};

test('pt e en têm os mesmos arquivos de conteúdo', () => {
  const pt = arquivos.filter((c) => c.idioma === 'pt').map((c) => c.pagina).sort();
  const en = arquivos.filter((c) => c.idioma === 'en').map((c) => c.pagina).sort();
  assert.deepEqual(en, pt, 'Toda página precisa existir nos dois idiomas (src/content/pt e src/content/en).');
});

test('toda imagem citada existe em src/assets/imagens', () => {
  const citadas = todos.filter(
    (t) => t.chave === 'arquivo' || t.chave === 'imagem_compartilhamento' || (t.chave === 'foto' && !t.valor.includes(' ')),
  );
  assert.ok(citadas.length > 50, 'esperava encontrar as imagens citadas nos arquivos de conteúdo');
  const faltando = citadas.filter((t) => !existeImagem(t.valor)).map((t) => `  ✗ "${t.valor}" em ${t.onde}`);
  assert.equal(
    faltando.length,
    0,
    `\n${faltando.join('\n')}\nConfira o nome (sem extensão) e a pasta (comum, pt ou en) dentro de src/assets/imagens.`,
  );
});

const linksDeDocumento = todos.filter((t) => t.chave === 'link' && t.valor.startsWith('/documentos/'));

test('todo link /documentos/... aponta para um PDF que existe em public/documentos', () => {
  const faltando = linksDeDocumento
    .filter((t) => !existsSync(caminho('public', decodeURIComponent(t.valor))))
    .map((t) => `  ✗ ${t.valor} em ${t.onde}`);
  assert.equal(faltando.length, 0, `\n${faltando.join('\n')}\nColoque o PDF em public/documentos/ com esse nome, ou corrija o link.`);
});

test('nenhum PDF fica esquecido em public/documentos (todo PDF é citado no conteúdo ou num redirecionamento)', () => {
  const citados = new Set([
    ...linksDeDocumento.map((t) => decodeURIComponent(t.valor)),
    ...(vercel().redirects ?? []).map((r) => r.destination),
  ]);
  const orfaos = listar(caminho('public/documentos'), (a) => a.endsWith('.pdf'))
    .map((a) => '/' + rel(a).replace(/^public\//, ''))
    .filter((p) => !citados.has(p))
    .map((p) => `  ✗ ${p}`);
  assert.equal(
    orfaos.length,
    0,
    `\n${orfaos.join('\n')}\nEsses PDFs não aparecem em nenhuma página. Coloque o link no arquivo de conteúdo ou não envie o PDF (ele só pesa o repositório).`,
  );
});

test('links externos usam https e documentos externos (bucket) terminam em .pdf', () => {
  const ruins = todos
    .filter((t) => (t.chave === 'link' || t.chave === 'video_link') && t.valor)
    .filter((t) => {
      const v = t.valor.trim();
      if (v.startsWith('http://')) return true;
      if (v.startsWith('https://') && /storage\.googleapis\.com|documentos\./.test(v)) return !/\.pdf($|\?)/i.test(v);
      return !/^(https:\/\/|\/|#|pagina:|mailto:|tel:)/.test(v);
    })
    .map((t) => `  ✗ "${t.valor}" em ${t.onde}`);
  assert.equal(
    ruins.length,
    0,
    `\n${ruins.join('\n')}\nLinks aceitos: https://..., /documentos/arquivo.pdf, pagina:nome, #secao ou mailto:. Nunca http:// (sem o "s").`,
  );
});

test('vercel.json: redirecionamentos sem endereço repetido e apontando para PDFs que existem', () => {
  const redirects = vercel().redirects ?? [];
  const origens = redirects.map((r) => r.source);
  const repetidas = origens.filter((o, i) => origens.indexOf(o) !== i);
  assert.deepEqual(repetidas, [], `Endereços repetidos em vercel.json: ${repetidas.join(', ')}`);
  const quebrados = redirects
    .filter((r) => r.destination.startsWith('/documentos/') && !existsSync(caminho('public', r.destination)))
    .map((r) => `  ✗ ${r.source} → ${r.destination}`);
  assert.equal(quebrados.length, 0, `\n${quebrados.join('\n')}`);
});

test('Pix: código cadastrado, válido e igual nos dois idiomas', () => {
  for (const c of arquivos.filter((a) => a.pagina === 'apoie')) {
    const codigo = c.dados.doacao?.pix?.codigo;
    assert.ok(codigo, `Código Pix sumiu de ${rel(c.arquivo)}`);
    const erros = errosPix(codigo.trim());
    assert.equal(erros.length, 0, `Código Pix inválido em ${rel(c.arquivo)}:\n  ✗ ${erros.join('\n  ✗ ')}`);
  }
  const [pt, en] = ['pt', 'en'].map((i) => arquivos.find((a) => a.pagina === 'apoie' && a.idioma === i).dados.doacao.pix.codigo);
  assert.equal(en, pt, 'O código Pix precisa ser o mesmo em português e inglês');
});

test('nenhum texto fica vazio (só links e descrições de imagem decorativa podem ficar vazios)', () => {
  const PODEM_FICAR_VAZIOS = new Set(['link', 'descricao']);
  const vazios = todos
    .filter((t) => t.valor.trim() === '' && !PODEM_FICAR_VAZIOS.has(t.chave))
    .map((t) => `  ✗ ${t.onde}`);
  assert.equal(
    vazios.length,
    0,
    `\n${vazios.join('\n')}\nTexto vazio vira um buraco na página (só links vazios aparecem em amarelo). Mantenha o texto anterior ou preencha.`,
  );
});

test('imagem citada sem extensão corresponde a um arquivo só', () => {
  const citadas = todos.filter((t) => (t.chave === 'arquivo' || t.chave === 'foto') && !/\.[a-z]+$/i.test(t.valor) && !t.valor.includes(' '));
  const duplicadas = [...new Set(citadas.map((t) => t.valor.replace(/^\//, '')))]
    .map((nome) => ({ nome, achados: EXTENSOES_IMAGEM.filter((e) => existsSync(`${caminho('src/assets/imagens', nome)}.${e}`)) }))
    .filter((d) => d.achados.length > 1)
    .map((d) => `  ✗ src/assets/imagens/${d.nome}.{${d.achados.join(',')}}`);
  assert.equal(
    duplicadas.length,
    0,
    `\n${duplicadas.join('\n')}\nHá dois arquivos com o mesmo nome e extensões diferentes: o site pode continuar mostrando o antigo. Apague o arquivo antigo (git rm).`,
  );
});

test('nenhum texto ou link usa javascript:, data: ou vbscript:', () => {
  // Qualquer campo pode virar link (ex.: linkedin de uma pessoa); esses endereços executam código no clique.
  const ruins = todos
    .filter((t) => typeof t.valor === 'string' && /^\s*(javascript|data|vbscript):/i.test(t.valor))
    .map((t) => `  ✗ ${t.onde}`);
  assert.equal(ruins.length, 0, `\n${ruins.join('\n')}\nUse um endereço https://, mailto: ou pagina:.`);
});
