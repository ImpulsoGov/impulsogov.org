/* Travas de segurança do que entra por merge automático (conteúdo, imagens, PDFs e vídeos):
 * o Pix e os contatos são os oficiais, cada pasta só aceita o seu tipo de arquivo e PDF não traz conteúdo ativo.
 * Os valores oficiais ficam em src/lib/oficial.ts, que tem dono no CODEOWNERS.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { caminho, conteudos, listar, rel, textos } from './util.mjs';
import { pdfCifrado, textoDoPdf } from './pdf.mjs';
import { errosRecebedorPix } from '../src/lib/pix.ts';
import { erroDestino } from '../src/lib/oficial.ts';

const arquivos = conteudos();

test('Pix: o código paga para a ImpulsoGov (chave e nome do recebedor oficiais)', () => {
  for (const c of arquivos.filter((a) => a.pagina === 'apoie')) {
    const codigo = c.dados.doacao?.pix?.codigo?.trim();
    assert.ok(codigo, `Código Pix sumiu de ${rel(c.arquivo)}`);
    const erros = errosRecebedorPix(codigo);
    assert.equal(erros.length, 0, `${rel(c.arquivo)}:\n  ✗ ${erros.join('\n  ✗ ')}`);
  }
});

test('links e contatos do conteúdo apontam só para sites, e-mails e WhatsApp oficiais', () => {
  const ruins = arquivos
    .flatMap((c) => textos(c.dados).map((t) => ({ ...t, onde: `${rel(c.arquivo)} → ${t.trilha}` })))
    .map((t) => ({ ...t, erro: erroDestino(t.valor) }))
    .filter((t) => t.erro)
    .map((t) => `  ✗ ${t.onde}: ${t.erro} ("${t.valor.slice(0, 80)}")`);
  assert.equal(
    ruins.length,
    0,
    `\n${ruins.join('\n')}\nO conteúdo só aponta para os sites da lista em src/lib/oficial.ts, para e-mails @impulsogov.org e para o WhatsApp oficial.\nComo resolver: confira o endereço. Se for um site novo de verdade, peça aos mantenedores para incluí-lo na lista.`,
  );
});

const EXTENSOES_POR_PASTA = {
  'public/animacoes': ['.mp4', '.webm'],
  'public/documentos': ['.pdf'],
  'public/fontes': ['.woff2', '.txt'],
  'public/.well-known': ['.txt'],
  'src/assets': ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg'],
  'src/content': ['.yaml'],
};
/** Arquivos soltos na raiz de public/ (cada um é servido direto no domínio do site). */
const RAIZ_PUBLICA = ['apple-touch-icon.png', 'favicon.ico', 'favicon.svg', 'logo-impulsogov.png'];

test('cada pasta só tem o seu tipo de arquivo (nada de página ou script solto em pasta pública)', () => {
  const ruins = [];
  for (const [pasta, aceitas] of Object.entries(EXTENSOES_POR_PASTA)) {
    for (const a of listar(caminho(pasta))) {
      const ext = a.slice(a.lastIndexOf('.')).toLowerCase();
      if (!aceitas.includes(ext)) ruins.push(`  ✗ ${rel(a)} (em ${pasta} só entra ${aceitas.join(', ')})`);
    }
  }
  const pastasConhecidas = Object.keys(EXTENSOES_POR_PASTA).filter((p) => p.startsWith('public/'));
  for (const a of listar(caminho('public'))) {
    const r = rel(a);
    if (pastasConhecidas.some((p) => r.startsWith(p + '/'))) continue;
    if (!RAIZ_PUBLICA.includes(r.replace(/^public\//, ''))) ruins.push(`  ✗ ${r} (arquivo novo fora das pastas conhecidas de public/)`);
  }
  assert.equal(
    ruins.length,
    0,
    `\n${ruins.join('\n')}\nTudo que está em public/ vai ao ar no endereço do site. Um arquivo .html ou .js ali vira uma página do site sem passar por revisão.\nComo resolver: tire o arquivo. Se ele for mesmo necessário, é assunto dos mantenedores.`,
  );
});

/** PDFs anteriores a esta regra que têm conteúdo ativo e ainda precisam ser conferidos e exportados de novo. */
const PDFS_PENDENTES = new Set(['estatuto-impulsogov.pdf', 'relatorio-anual-2021-pt.pdf']);
/** PDFs anteriores a esta regra que são protegidos (cifrados): o teste não consegue ler o que há dentro deles. */
const PDFS_PROTEGIDOS = new Set([
  'demonstracao-financeira-auditada-2021.pdf',
  'demonstracao-financeira-auditada-2022.pdf',
  'demonstracao-financeira-auditada-2023.pdf',
  'demonstracao-financeira-auditada-2024.pdf',
  'demonstracao-financeira-auditada-2025.pdf',
]);

test('PDF: é um PDF de verdade e não traz script, anexo embutido nem comando', (t) => {
  const ruins = [];
  for (const a of listar(caminho('public/documentos'), (x) => x.toLowerCase().endsWith('.pdf'))) {
    const nome = a.split(/[\\/]/).pop();
    const arquivo = readFileSync(a);
    const bytes = arquivo.toString('latin1');
    if (!bytes.startsWith('%PDF-')) ruins.push(`  ✗ ${rel(a)}: não é um arquivo PDF`);
    // Num PDF protegido o conteúdo fica cifrado: não dá para dizer que ele não traz script.
    if (pdfCifrado(arquivo)) {
      if (PDFS_PROTEGIDOS.has(nome)) t.diagnostic(`AVISO ${rel(a)}: PDF protegido, o teste não lê o conteúdo (acervo antigo, exportar de novo sem proteção)`);
      else ruins.push(`  ✗ ${rel(a)}: PDF protegido (cifrado); o teste não consegue conferir o conteúdo`);
      continue;
    }
    // Os nomes são procurados também dentro dos objetos comprimidos (testes/pdf.mjs).
    const { texto, ilegiveis } = textoDoPdf(arquivo);
    if (ilegiveis) ruins.push(`  ✗ ${rel(a)}: ${ilegiveis} bloco(s) de objetos que o teste não conseguiu ler`);
    const ativos = ['JavaScript', 'Launch', 'EmbeddedFile'].filter((k) => new RegExp(`/${k}(?![A-Za-z])`).test(texto));
    if (ativos.length && !PDFS_PENDENTES.has(nome)) ruins.push(`  ✗ ${rel(a)}: contém ${ativos.join(', ')}`);
    if (ativos.length && PDFS_PENDENTES.has(nome)) t.diagnostic(`AVISO ${rel(a)}: contém ${ativos.join(', ')} (acervo antigo, exportar de novo)`);
    const autor = /\/Author\s*\((?:[^()\\]|\\.){2,}\)/.test(texto) || /<dc:creator>[\s\S]{0,200}?<rdf:li[^>]*>\s*[^<\s][^<]*</.test(texto);
    if (autor) t.diagnostic(`AVISO ${rel(a)}: o campo "autor" do PDF está preenchido (pode expor nome ou login de quem gerou o arquivo)`);
  }
  assert.equal(
    ruins.length,
    0,
    `\n${ruins.join('\n')}\nPDF com script, anexo embutido ou comando pode executar algo no computador de quem abre, e PDF protegido não deixa conferir isso.\nComo resolver: exporte o PDF de novo a partir do documento original ("Salvar como PDF" ou "Imprimir → Salvar como PDF"), sem formulários, anexos nem proteção por senha.`,
  );
});

test('PDF: script guardado num bloco de objetos comprimido é encontrado', () => {
  // PDF mínimo com a ação /JavaScript dentro de um object stream: nos bytes do arquivo o nome não aparece.
  const objetos = Buffer.from('2 0 << /S /JavaScript /JS (app.alert(1)) >>', 'latin1');
  const comprimido = deflateSync(objetos);
  const pdf = Buffer.concat([
    Buffer.from(`%PDF-1.5\n1 0 obj\n<< /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /Length ${comprimido.length} >>\nstream\n`, 'latin1'),
    comprimido,
    Buffer.from('\nendstream\nendobj\n%%EOF\n', 'latin1'),
  ]);
  assert.doesNotMatch(pdf.toString('latin1'), /\/JavaScript/);
  assert.deepEqual(textoDoPdf(pdf).ilegiveis, 0);
  assert.match(textoDoPdf(pdf).texto, /\/JavaScript/);
  // Bloco danificado conta como ilegível, não passa em silêncio.
  const danificado = Buffer.from(pdf);
  danificado.fill(0, pdf.indexOf('stream\n') + 7, pdf.indexOf('stream\n') + 12);
  assert.equal(textoDoPdf(danificado).ilegiveis, 1);
  assert.equal(pdfCifrado(Buffer.from('trailer\n<< /Root 1 0 R /Encrypt 9 0 R >>', 'latin1')), true);
  assert.equal(pdfCifrado(pdf), false);
});
