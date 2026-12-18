/* Confere se todos os links e arquivos internos do site gerado existem.
   Uso (depois de "pnpm run build"):  node ferramentas/conferir-links.mjs
   Links externos (https://...) só são listados no final. Para acessá-los de verdade (usa a internet):
     node ferramentas/conferir-links.mjs --externos
   É o que o workflow semanal .github/workflows/links-externos.yml faz. */
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE = 'https://www.impulsogov.org';
const ACESSAR_EXTERNOS = process.argv.includes('--externos');
/** Sites que recusam robôs mesmo com o endereço certo: ficam fora da conferência. */
const NAO_ACESSAR = /^https:\/\/(www\.)?(linkedin\.com|instagram\.com|api\.whatsapp\.com|wa\.me)\//;
// Uma passada só: decodificar em etapas transformaria "&amp;quot;" em aspas.
const ENTIDADES = { '&quot;': '"', '&#39;': "'", '&#38;': '&', '&amp;': '&' };
const decodificar = (s) => s.replace(/&(?:quot|#39|#38|amp);/g, (e) => ENTIDADES[e]);
const semAspas = (s) => s.replace(/^["']|["']$/g, '');
const semDominio = (s) => (s.startsWith(SITE + '/') ? s.slice(SITE.length) : s);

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
    ...[...html.matchAll(/\s(?:href|src|poster|data-[a-z-]*(?:poster|src)[a-z-]*)="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)].map((m) => m[1]),
    ...[...html.matchAll(/<meta (?:name|property)="(?:og:image|twitter:image)" content="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((p) => p.trim().split(/\s+/)[0])),
  ];
  for (const bruto of refs) {
    // Endereço completo do próprio site é conferido como arquivo interno.
    const ref = semDominio(semAspas(decodificar(bruto)));
    if (/^(mailto:|tel:|data:|%23)/.test(ref)) continue;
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
const externosQuebrados = [];
if (ACESSAR_EXTERNOS) {
  const acessar = async (url) => {
    for (const method of ['HEAD', 'GET']) {
      try {
        const r = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'conferir-links (site institucional)' } });
        if (r.ok) return null;
        if (method === 'GET') return `respondeu ${r.status}`;
      } catch (erro) {
        if (method === 'GET') return `não respondeu (${erro.cause?.code ?? erro.name})`;
      }
    }
  };
  for (const url of [...externos].sort()) {
    if (NAO_ACESSAR.test(url)) continue;
    const erro = await acessar(url);
    if (erro) externosQuebrados.push(`${url}: ${erro}`);
  }
  console.log(`Links externos quebrados: ${externosQuebrados.length}`);
  externosQuebrados.forEach((q) => console.log('  ✗ ' + q));
} else {
  console.log(`Links externos (não testados): ${externos.size}`);
  [...externos].sort().forEach((e) => console.log('  · ' + e));
}
process.exit(quebrados.length + ancorasQuebradas.length + externosQuebrados.length > 0 ? 1 : 0);
