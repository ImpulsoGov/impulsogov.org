/* Confere se todos os links e arquivos internos do site gerado existem.
   Uso (depois de "pnpm run build"):  node ferramentas/conferir-links.mjs
   Links externos (https://...) não são acessados: só são listados no final. */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

function listarHtml(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listarHtml(join(pasta, e.name)) : e.name.endsWith('.html') ? [join(pasta, e.name)] : []);
}

function existe(caminho) {
  const limpo = decodeURIComponent(caminho.split('#')[0].split('?')[0]);
  const alvo = join(DIST, limpo);
  if (existsSync(alvo) && statSync(alvo).isFile()) return true;
  if (!extname(limpo) && existsSync(join(alvo, 'index.html'))) return true;
  return false;
}

const quebrados = [];
const externos = new Set();
const ancorasQuebradas = [];
const paginas = listarHtml(DIST);

for (const arquivo of paginas) {
  const html = readFileSync(arquivo, 'utf8');
  const pagina = '/' + arquivo.slice(DIST.length).replaceAll('\\', '/').replace(/index\.html$/, '');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const refs = [
    ...[...html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((p) => p.trim().split(/\s+/)[0])),
  ];
  for (const ref of refs) {
    if (/^(mailto:|tel:|data:)/.test(ref)) continue;
    if (/^https?:\/\//.test(ref)) { externos.add(ref); continue; }
    if (ref.startsWith('#')) {
      if (ref.length > 1 && !ids.has(ref.slice(1))) ancorasQuebradas.push(`${pagina} → ${ref}`);
      continue;
    }
    const absoluto = ref.startsWith('/') ? ref : pagina + ref;
    if (!existe(absoluto)) quebrados.push(`${pagina} → ${ref}`);
    const [caminho, ancora] = absoluto.split('#');
    if (ancora && existe(caminho)) {
      const destino = existsSync(join(DIST, caminho, 'index.html')) ? join(DIST, caminho, 'index.html') : join(DIST, caminho);
      if (destino.endsWith('.html') && !readFileSync(destino, 'utf8').includes(`id="${ancora}"`)) ancorasQuebradas.push(`${pagina} → ${ref}`);
    }
  }
}

console.log(`Páginas conferidas: ${paginas.length}`);
console.log(`Links/arquivos internos quebrados: ${quebrados.length}`);
quebrados.forEach((q) => console.log('  ✗ ' + q));
console.log(`Âncoras (#seção) que não existem: ${ancorasQuebradas.length}`);
ancorasQuebradas.forEach((q) => console.log('  ✗ ' + q));
console.log(`Links externos (não testados): ${externos.size}`);
[...externos].sort().forEach((e) => console.log('  · ' + e));
process.exit(quebrados.length + ancorasQuebradas.length > 0 ? 1 : 0);
