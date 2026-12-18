/* Confere o site que está no ar: páginas, página de erro, redirecionamentos, cabeçalhos de segurança e
   arquivos que o Google e as ferramentas leem. Os testes do repositório olham o site gerado (dist/);
   cabeçalhos, redirecionamentos e status só existem depois de publicado, e é isso que este script acessa.

   Uso:  node ferramentas/conferir-no-ar.mjs https://impulsogov-org.vercel.app
   Quem chama: .github/workflows/site-no-ar.yml (a cada 30 minutos e sob demanda).
   Sai com erro se alguma conferência falhar; a lista do que falhou vai para a saída. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { IDIOMAS, PAGINAS, CODIGO_HTML, link } from '../src/lib/idiomas.ts';
import { URL_DO_SITE } from '../src/config.ts';

const SEGURANCA = ['x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy', 'strict-transport-security'];
const TENTATIVAS = 3;
const ESPERA_MS = 10_000;

/** Lista do que conferir, montada a partir das páginas do site e do vercel.json.
 *  Cada item: endereço, status esperado e, quando couber, destino do redirecionamento, tipo e trechos do corpo. */
export function conferencias(vercel) {
  const lista = [];
  for (const idioma of IDIOMAS) {
    for (const pagina of Object.keys(PAGINAS)) {
      lista.push({ endereco: link(idioma, pagina), status: 200, tipo: 'text/html', seguranca: true, contem: [`<html lang="${CODIGO_HTML[idioma]}"`, 'http-equiv="content-security-policy"'] });
    }
  }
  // Sem a barra no fim, a Vercel leva ao endereço com a barra.
  lista.push({ endereco: '/apoie', status: 308, destino: '/apoie/' });

  // Endereço que não existe: status 404 e a página de erro no idioma certo.
  lista.push({ endereco: '/endereco-que-nao-existe/', status: 404, tipo: 'text/html', seguranca: true, contem: ['<html lang="pt-BR"', 'noindex'] });
  const erroEmIngles = (vercel.routes ?? []).some((r) => r.status === 404 && r.dest === '/en/404/index.html');
  lista.push({ endereco: '/en/address-that-does-not-exist/', status: erroEmIngles ? 404 : 200, tipo: 'text/html', seguranca: true, contem: ['<html lang="en"', 'noindex'] });

  // Redirecionamentos de endereço fixo (os que têm ":parametro" dependem do que vem no endereço).
  for (const r of vercel.redirects ?? []) {
    if (/[:(*]/.test(r.source)) continue;
    lista.push({ endereco: r.source, status: r.permanent ? 308 : 307, destino: r.destination });
  }

  lista.push({ endereco: '/robots.txt', status: 200, tipo: 'text/plain', contem: ['Sitemap: '] });
  lista.push({ endereco: '/sitemap-index.xml', status: 200, contem: ['<sitemapindex'] });
  lista.push({ endereco: '/llms.txt', status: 200, tipo: 'text/plain' });
  lista.push({ endereco: '/.well-known/security.txt', status: 200, tipo: 'text/plain', contem: ['Contact: '] });
  lista.push({ endereco: '/favicon.svg', status: 200, cabecalhos: { 'content-security-policy': /sandbox/ } });
  const pdf = (vercel.redirects ?? []).map((r) => r.destination).find((d) => d.endsWith('.pdf'));
  if (pdf) lista.push({ endereco: pdf, status: 200, tipo: 'application/pdf' });
  return lista;
}

/** Compara uma resposta com o esperado. Devolve a lista de problemas (vazia = tudo certo).
 *  resposta: { status, cabecalhos: { nome em minúsculas: valor }, corpo } */
export function avaliar(conferencia, resposta, base) {
  const erros = [];
  const { status, cabecalhos, corpo } = resposta;
  if (status !== conferencia.status) erros.push(`status ${status}, esperado ${conferencia.status}`);
  if (conferencia.destino) {
    const local = cabecalhos.location ? new URL(cabecalhos.location, base) : null;
    const chegou = local ? local.pathname + local.hash : '(sem Location)';
    if (chegou !== conferencia.destino) erros.push(`redireciona para ${chegou}, esperado ${conferencia.destino}`);
    if (local && local.origin !== new URL(base).origin) erros.push(`redireciona para outro site (${local.origin})`);
  }
  if (conferencia.tipo && !(cabecalhos['content-type'] ?? '').startsWith(conferencia.tipo)) {
    erros.push(`tipo "${cabecalhos['content-type'] ?? ''}", esperado ${conferencia.tipo}`);
  }
  if (conferencia.seguranca) {
    const faltam = SEGURANCA.filter((c) => !cabecalhos[c]);
    if (faltam.length) erros.push(`sem os cabeçalhos de segurança: ${faltam.join(', ')}`);
  }
  for (const [nome, regra] of Object.entries(conferencia.cabecalhos ?? {})) {
    if (!regra.test(cabecalhos[nome] ?? '')) erros.push(`cabeçalho ${nome} é "${cabecalhos[nome] ?? ''}"`);
  }
  for (const trecho of conferencia.contem ?? []) {
    if (!(corpo ?? '').includes(trecho)) erros.push(`a resposta não tem ${trecho}`);
  }
  return erros;
}

/** Indexação: o domínio oficial não pode pedir "noindex"; qualquer outro endereço (prévia, vercel.app) precisa pedir. */
export function erroDeIndexacao(base, resposta) {
  const pede = /noindex/i.test(resposta.cabecalhos['x-robots-tag'] ?? '') || /<meta name="robots" content="noindex/.test(resposta.corpo ?? '');
  const oficial = new URL(base).host === new URL(URL_DO_SITE).host;
  if (oficial && pede) return 'o domínio oficial está pedindo ao Google para não indexar (noindex)';
  if (!oficial && !pede) return 'endereço fora do domínio oficial sem "noindex": o Google pode indexar uma cópia do site';
  return null;
}

async function acessar(url) {
  let ultimoErro;
  for (let i = 1; i <= TENTATIVAS; i++) {
    try {
      const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'conferir-no-ar (github.com/ImpulsoGov/impulsogov.org)' } });
      // Erro do servidor pode ser passageiro: tenta de novo antes de avisar.
      if (r.status >= 500 && i < TENTATIVAS) throw new Error(`status ${r.status}`);
      const texto = /^(text\/|application\/(xml|json))/.test(r.headers.get('content-type') ?? '');
      return { status: r.status, cabecalhos: Object.fromEntries(r.headers), corpo: texto ? await r.text() : '' };
    } catch (erro) {
      ultimoErro = erro;
      if (i < TENTATIVAS) await new Promise((ok) => setTimeout(ok, ESPERA_MS));
    }
  }
  throw ultimoErro;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv[2];
  if (!base || !/^https:\/\/[a-z0-9.-]+\/?$/.test(base)) {
    console.error('Uso: node ferramentas/conferir-no-ar.mjs https://endereco-do-site');
    process.exit(2);
  }
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const falhas = [];
  const lista = conferencias(vercel);
  for (const c of lista) {
    try {
      const resposta = await acessar(new URL(c.endereco, base));
      const erros = avaliar(c, resposta, base);
      if (c.endereco === '/') {
        const indexacao = erroDeIndexacao(base, resposta);
        if (indexacao) erros.push(indexacao);
      }
      if (erros.length) falhas.push(`${c.endereco}: ${erros.join('; ')}`);
    } catch (erro) {
      falhas.push(`${c.endereco}: não respondeu (${erro.cause?.code ?? erro.name ?? erro.message})`);
    }
  }
  if (falhas.length) {
    console.log(`Conferência do site no ar (${base}): ${falhas.length} de ${lista.length} falharam`);
    for (const f of falhas) console.log(`  ✗ ${f}`);
    process.exit(1);
  }
  console.log(`Conferência do site no ar (${base}): ${lista.length} de ${lista.length} certas.`);
}
