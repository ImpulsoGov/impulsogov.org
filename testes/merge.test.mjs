/* Regras do merge automático (ferramentas/avaliar-merge.mjs): o que entra sozinho e o que espera revisão.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho } from './util.mjs';
import { avaliar, erroArquivo, mexeEmLayout, PERMITIDOS } from '../ferramentas/avaliar-merge.mjs';

const AUTORAS = ['autora'];
const commit = (extra = {}) => ({ sha: 'a1b2c3d4e5', autor: 'autora', quem: 'autora', verificado: true, ...extra });
const pr = (extra = {}) => ({
  autor: 'autora', rascunho: false, deFork: false, base: 'main',
  commits: [commit()], envios: ['autora'], arquivos: ['src/content/pt/home.yaml'], ...extra,
});

test('entra sozinho: PR da autora só com conteúdo, imagem, PDF e vídeo', () => {
  assert.equal(avaliar(pr(), AUTORAS), '');
  assert.equal(avaliar(pr({ arquivos: ['src/assets/imagens/comum/foto.jpg', 'public/documentos/relatorio-anual-2026-pt.pdf', 'public/animacoes/pt/home.mp4', 'public/animacoes/pt/home.webm'] }), AUTORAS), '');
});

test('entra sozinho: commit do Claude Code na web (assinatura verificada) e "Update branch" do GitHub', () => {
  assert.equal(avaliar(pr({ commits: [commit({ autor: 'claude', quem: 'claude', verificado: true })] }), AUTORAS), '');
  assert.equal(avaliar(pr({ commits: [commit({ quem: 'web-flow' })] }), AUTORAS), '');
});

test('espera revisão: autora fora da lista, rascunho, fork, base diferente da main', () => {
  assert.match(avaliar(pr({ autor: 'outra' }), AUTORAS), /fora da lista/);
  assert.match(avaliar(pr({ rascunho: true }), AUTORAS), /rascunho/);
  assert.match(avaliar(pr({ deFork: true }), AUTORAS), /fork/);
  assert.match(avaliar(pr({ base: 'outra-branch' }), AUTORAS), /main/);
});

test('espera revisão: commit sem assinatura verificada, mesmo da própria autora', () => {
  assert.match(avaliar(pr({ commits: [commit(), commit({ verificado: false })] }), AUTORAS), /commit a1b2c3d sem assinatura verificada/);
});

test('espera revisão: commit ou envio de outra pessoa na branch da autora', () => {
  assert.match(avaliar(pr({ commits: [commit(), commit({ autor: 'intruso' })] }), AUTORAS), /commit a1b2c3d de intruso/);
  assert.match(avaliar(pr({ commits: [commit({ quem: 'intruso' })] }), AUTORAS), /enviado por intruso/);
  assert.match(avaliar(pr({ commits: [commit({ autor: 'claude', quem: 'claude', verificado: false })] }), AUTORAS), /sem assinatura/);
  assert.match(avaliar(pr({ commits: [commit({ autor: null })] }), AUTORAS), /autor desconhecido/);
  assert.match(avaliar(pr({ envios: ['autora', 'intruso'] }), AUTORAS), /envio de intruso/);
});

test('espera revisão: componentes, estilos, código, configuração, CI e testes', () => {
  for (const arquivo of [
    'src/components/paginas/Apoie.astro', 'src/styles/identidade.css', 'src/lib/oficial.ts', 'src/pages/index.astro',
    'src/content.config.ts', 'vercel.json', 'package.json', '.github/workflows/ci.yml', '.github/CODEOWNERS',
    'testes/seguranca.test.mjs', 'ferramentas/avaliar-merge.mjs', 'CLAUDE.md', 'public/robots.txt', 'public/pagina.html',
  ]) {
    assert.match(avaliar(pr({ arquivos: ['src/content/pt/home.yaml', arquivo] }), AUTORAS), /revisão técnica/, arquivo);
  }
});

test('espera revisão: tipo de arquivo errado dentro de uma pasta permitida', () => {
  for (const arquivo of [
    'public/animacoes/doe.htm', 'public/animacoes/pt/pagina.html', 'public/animacoes/x.js', 'public/animacoes/x.svg',
    'public/documentos/relatorio.html', 'public/documentos/relatorio.pdf.html', 'src/assets/imagens/x.html',
    'src/content/pt/home.ts', 'src/content/x.astro', 'src/assets/sem-extensao', 'public/animacoes/.htaccess',
  ]) {
    assert.match(erroArquivo(arquivo), /tipo de arquivo não aceito/, arquivo);
  }
  assert.match(erroArquivo('src/content/../lib/pix.ts'), /caminho estranho/);
  assert.equal(erroArquivo('public/documentos/RELATORIO.pdf'), null);
});

test('espera revisão: extensão em maiúsculas (no CODEOWNERS o arquivo teria dono)', () => {
  assert.match(erroArquivo('public/documentos/relatorio.PDF'), /extensão precisa estar em minúsculas \(\.pdf\)/);
  assert.match(erroArquivo('src/assets/imagens/comum/foto.JPG'), /minúsculas/);
  assert.match(erroArquivo('public/documentos/pagina.HTML'), /tipo de arquivo não aceito/);
});

test('renomear um arquivo técnico para dentro de uma pasta permitida não passa', () => {
  // A lista de arquivos traz o nome novo e o anterior.
  assert.match(avaliar(pr({ arquivos: ['src/content/pt/x.yaml', 'src/lib/pix.ts'] }), AUTORAS), /revisão técnica/);
});

test('PR vazio não é aprovado', () => {
  assert.match(avaliar(pr({ arquivos: [] }), AUTORAS), /sem arquivos/);
  assert.match(avaliar(pr({ commits: [] }), AUTORAS), /sem commits/);
});

test('os padrões sem dono do CODEOWNERS são exatamente as pastas e extensões do merge automático', () => {
  const semDono = readFileSync(caminho('.github/CODEOWNERS'), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && l.split(/\s+/).length === 1)
    .sort();
  // Um padrão por pasta e extensão: pasta inteira sem dono liberaria qualquer tipo de arquivo (ex.: .html em public/).
  const esperado = Object.entries(PERMITIDOS)
    .flatMap(([pasta, extensoes]) => extensoes.map((ext) => `/${pasta}**/*${ext}`))
    .sort();
  assert.deepEqual(semDono, esperado);
});

test('o workflow de merge não roda código do PR', () => {
  const yml = readFileSync(caminho('.github/workflows/merge-automatico.yml'), 'utf8').replace(/^\s*#.*$/gm, '');
  assert.doesNotMatch(yml, /pull_request_target|pull_request:/, 'gatilho que roda com o conteúdo do PR');
  assert.match(yml, /ref: main/, 'o checkout precisa ser sempre da main');
  assert.doesNotMatch(yml, /pnpm install|npm install|npm ci/, 'não instala dependências (rodaria código de terceiros com token de escrita)');
});

test('rótulo "layout": PR que mexe em componentes ou estilos, mesmo junto com conteúdo', () => {
  assert.equal(mexeEmLayout(['src/components/comum/Cabecalho.astro']), true);
  assert.equal(mexeEmLayout(['src/content/pt/home.yaml', 'src/styles/identidade.css']), true);
  assert.equal(mexeEmLayout(['src/assets/imagens/comum/logos/cbl.png', 'src/components/paginas/Home.astro']), true);
  assert.equal(mexeEmLayout(['src/content/pt/home.yaml', 'src/assets/imagens/comum/foto.jpg']), false);
  assert.equal(mexeEmLayout(['src/layouts/Base.astro', 'src/lib/oficial.ts']), false);
});
