/* Manda um alerta dos workflows para o Sentry, onde o time acompanha os alertas.
 *
 * Quem chama: .github/workflows/site-no-ar.yml e .github/workflows/publicacao.yml, depois de abrir a issue.
 *   node ferramentas/avisar-sentry.mjs <origem> "<título>" [arquivo com o texto do alerta]
 * O endereço de envio (DSN) vem do secret SENTRY_DSN. Sem ele, o script não envia nada e termina sem erro.
 * Falha no envio vira aviso na execução e nunca reprova o workflow: a issue do GitHub já foi aberta.
 *
 * Sem biblioteca: o alerta é um pedido HTTP só. As funções puras têm testes em testes/sentry.test.mjs. */
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Tamanho máximo do texto do alerta que segue para o Sentry. */
export const MAXIMO_DO_TEXTO = 8000;

/** Separa o DSN (https://<chave>@<servidor>/<projeto>) em chave e endereço de envio. null = DSN fora do formato. */
export function lerDsn(dsn) {
  const partes = /^https:\/\/([0-9a-f]{32})@([a-z0-9.-]+)\/(\d+)$/i.exec(String(dsn ?? '').trim());
  if (!partes) return null;
  const [, chave, servidor, projeto] = partes;
  return { chave, endereco: `https://${servidor}/api/${projeto}/envelope/` };
}

/** Corpo do pedido (formato "envelope" do Sentry): três linhas de JSON.
 *  origem: de qual alerta se trata (ex.: site-no-ar). Vira a "impressão digital": todas as ocorrências da mesma
 *  origem caem no mesmo problema no Sentry, em vez de um problema novo a cada execução. */
export function montarEnvelope({ origem, titulo, texto = '', execucao = '', repositorio = '', commit = '', id, agora }) {
  const evento = {
    event_id: id,
    timestamp: agora.getTime() / 1000,
    platform: 'other',
    level: 'error',
    logger: 'github-actions',
    environment: 'production',
    message: titulo,
    fingerprint: [origem],
    tags: { origem, repositorio },
    extra: { texto: String(texto).slice(0, MAXIMO_DO_TEXTO), execucao, commit },
  };
  return [{ event_id: id, sent_at: agora.toISOString() }, { type: 'event' }, evento].map((linha) => JSON.stringify(linha)).join('\n') + '\n';
}

/** Aviso amarelo na execução do GitHub Actions. Nunca inclui o DSN. */
const avisar = (texto) => console.log(`::warning title=Sentry::${texto}`);

async function principal() {
  const [origem, titulo, arquivo] = process.argv.slice(2);
  if (!origem || !titulo) throw new Error('uso: node ferramentas/avisar-sentry.mjs <origem> "<título>" [arquivo]');
  if (!process.env.SENTRY_DSN) return console.log('Sem o secret SENTRY_DSN: o alerta não foi enviado ao Sentry.');
  const dsn = lerDsn(process.env.SENTRY_DSN);
  if (!dsn) return avisar('o secret SENTRY_DSN não está no formato https://<chave>@<servidor>/<projeto>; o alerta não foi enviado.');
  const servidor = process.env.GITHUB_SERVER_URL ?? 'https://github.com';
  const repositorio = process.env.GITHUB_REPOSITORY ?? '';
  const corpo = montarEnvelope({
    origem,
    titulo,
    texto: arquivo && existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : '',
    execucao: process.env.GITHUB_RUN_ID ? `${servidor}/${repositorio}/actions/runs/${process.env.GITHUB_RUN_ID}` : '',
    repositorio,
    commit: process.env.GITHUB_SHA ?? '',
    id: randomUUID().replaceAll('-', ''),
    agora: new Date(),
  });
  try {
    const resposta = await fetch(dsn.endereco, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${dsn.chave}, sentry_client=alerta-do-repositorio/1.0`,
      },
      body: corpo,
      signal: AbortSignal.timeout(15000),
    });
    if (resposta.ok) console.log(`Alerta "${titulo}" enviado ao Sentry.`);
    else avisar(`o Sentry respondeu ${resposta.status}; o alerta "${titulo}" não foi registrado lá.`);
  } catch (erro) {
    avisar(`não foi possível falar com o Sentry (${erro.name}); o alerta "${titulo}" não foi registrado lá.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await principal();
