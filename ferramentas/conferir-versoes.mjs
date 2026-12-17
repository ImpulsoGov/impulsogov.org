/* Confere se as versões de Node, pnpm, TruffleHog e das bibliotecas estão iguais em todos os arquivos.
   Roda no CI e com:  pnpm versions:check

   Fonte da verdade: .tool-versions (lido pelo mise e pelo CI).
   - Node: a Vercel só aceita a versão principal no package.json (engines.node = "24.x"),
     então aqui se confere a versão principal; o .tool-versions fixa a versão exata.
   - Bibliotecas: versão exata no package.json (sem ^ ou ~), para nada mudar sem PR. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const ler = (caminho) => readFileSync(raiz + caminho, 'utf8');

const ferramentas = Object.fromEntries(
  ler('.tool-versions').trim().split('\n').map((linha) => linha.trim().split(/\s+/)),
);
const pkg = JSON.parse(ler('package.json'));
const workflowSegredos = '.github/workflows/varredura-segredos.yml';
const versaoTrufflehogWorkflow = ler(workflowSegredos).match(/^\s+version:\s*["']?([^"'\s]+)["']?/m)?.[1] ?? null;
const principal = (v) => v?.match(/\d+/)?.[0] ?? null;

const erros = [];
const conferir = (onde, encontrado, esperado, fonte) => {
  if (encontrado !== esperado) erros.push(`  ${onde}: está "${encontrado}", deveria ser "${esperado}" (de ${fonte})`);
};

for (const nome of ['nodejs', 'pnpm', 'trufflehog']) {
  if (!ferramentas[nome]) erros.push(`  .tool-versions não tem a linha "${nome}"`);
}
conferir('package.json#engines.node (versão principal)', pkg.engines?.node, `${principal(ferramentas.nodejs)}.x`, '.tool-versions[nodejs]');
conferir('package.json#packageManager', pkg.packageManager?.match(/^pnpm@([^+\s]+)/)?.[1] ?? null, ferramentas.pnpm, '.tool-versions[pnpm]');
conferir('package.json#engines.pnpm', pkg.engines?.pnpm?.replace(/^>=/, ''), ferramentas.pnpm, '.tool-versions[pnpm]');
conferir(`${workflowSegredos}#with.version`, versaoTrufflehogWorkflow, ferramentas.trufflehog, '.tool-versions[trufflehog]');

for (const grupo of ['dependencies', 'devDependencies']) {
  for (const [lib, versao] of Object.entries(pkg[grupo] ?? {})) {
    if (!/^\d+\.\d+\.\d+([-+][\w.]+)?$/.test(versao)) {
      erros.push(`  package.json#${grupo}.${lib}: "${versao}" não é versão exata (tire ^ ou ~)`);
    }
  }
}

if (erros.length) {
  console.error('Versões fora de sincronia (assunto do time de tecnologia):');
  console.error(erros.join('\n'));
  process.exit(1);
}
console.log('Versões de .tool-versions, package.json e workflows estão iguais, e as bibliotecas estão com versão exata.');
