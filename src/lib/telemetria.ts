/* Telemetria (Mixpanel): regras e catálogo de eventos. Sem acesso ao navegador, para rodar também nos testes.
 * A parte que roda no navegador fica em telemetria-navegador.ts, o único arquivo que importa o SDK.
 * Decisão de privacidade e catálogo documentados em docs/telemetria.md. */

// ── Catálogo de eventos ─────────────────────────────────────────────────
// Nomes em snake_case, verbo no passado (ação concluída). Nenhum dado pessoal nas propriedades:
// só endereço da página (sem query string), idioma, textos e destinos públicos do próprio site,
// tempos de carregamento e, nos erros de script, a classe do erro, o arquivo e a linha (nunca a mensagem).
export type EventoTelemetria =
  | { nome: 'page_viewed'; propriedades: { page: string; language: string } }
  | { nome: 'cta_clicked'; propriedades: { label: string; destination: string } }
  | { nome: 'contact_clicked'; propriedades: { channel: CanalContato } }
  | { nome: 'pix_copied'; propriedades: Record<string, never> }
  | { nome: 'document_downloaded'; propriedades: { file: string } }
  | { nome: 'external_link_clicked'; propriedades: { domain: string } }
  | { nome: 'video_opened'; propriedades: { video: string } }
  | { nome: 'language_switched'; propriedades: { from: string; to: string } }
  | { nome: 'web_vitals_measured'; propriedades: { page: string; language: string; lcp?: number; cls?: number; inp?: number; ttfb?: number } }
  | { nome: 'script_failed'; propriedades: { page: string; kind: 'error' | 'promise'; error: string; file: string; line: number } };

export type NomeEvento = EventoTelemetria['nome'];
export type CanalContato = 'email' | 'whatsapp' | 'menu';

export const NOMES_EVENTOS: readonly NomeEvento[] = [
  'page_viewed',
  'cta_clicked',
  'contact_clicked',
  'pix_copied',
  'document_downloaded',
  'external_link_clicked',
  'video_opened',
  'language_switched',
  'web_vitals_measured',
  'script_failed',
];

/** Eventos que um componente pode pedir pelo atributo data-evento (os outros o código deduz do link). */
const EVENTOS_POR_ATRIBUTO = ['cta_clicked', 'contact_clicked', 'pix_copied', 'language_switched'] as const;

// ── Quando a telemetria liga ────────────────────────────────────────────
/** Devolve o token do Mixpanel só no build de produção da Vercel e só se a variável existir.
 *  Prévias de PR, builds locais e o CI não enviam nada. O token não é segredo (vai para o navegador),
 *  mas fica fora do código: vem de PUBLIC_MIXPANEL_TOKEN, configurada na Vercel. */
export function tokenTelemetria(env: Record<string, string | undefined>): string | undefined {
  const token = env.PUBLIC_MIXPANEL_TOKEN?.trim();
  if (!token || env.VERCEL_ENV !== 'production') return undefined;
  // Token do Mixpanel é hexadecimal; qualquer outra coisa (aspas, espaço, HTML) é erro de configuração.
  return /^[A-Za-z0-9]{1,64}$/.test(token) ? token : undefined;
}

// ── Configuração do SDK ─────────────────────────────────────────────────
/** Servidor de coleta do Mixpanel (região dos EUA, padrão do SDK). Se o projeto mudar para a região
 *  da UE ou da Índia, troque aqui e na Content-Security-Policy (connect-src) do vercel.json. */
export const API_MIXPANEL = 'https://api-js.mixpanel.com';

/** Configuração do mixpanel.init: nada gravado no navegador (sem cookie, localStorage nem sessionStorage),
 *  sem IP, sem captura automática, sem gravação de sessão e respeitando o "não rastrear" do navegador. */
export const CONFIG_MIXPANEL = {
  api_host: API_MIXPANEL,
  // Persistência desligada: identificador e propriedades ficam só na memória da página.
  disable_persistence: true,
  disable_cookie: true,
  persistence: 'cookie',
  // A fila de envio em lote grava no localStorage mesmo com a persistência desligada: cada evento sai na hora.
  batch_requests: false,
  // sendBeacon: o evento chega mesmo quando o clique leva para outra página ou outro site.
  api_transport: 'sendBeacon',
  // Com "localStorage", o SDK testa o localStorage (grava e apaga uma chave) ao iniciar; com "cookie" ele só lê.
  opt_out_tracking_persistence_type: 'cookie',
  ip: false,
  ignore_dnt: false,
  autocapture: false,
  track_pageview: false,
  record_sessions_percent: 0,
  record_heatmap_data: false,
  flags: false,
  remote_settings_mode: 'disabled',
  // UTM, referência e palavra-chave de busca: o SDK guardaria como propriedade "da pessoa". O UTM vai
  // em cada evento por PROPRIEDADES_PERMITIDAS e a URL limpa (sem query string) em $current_url.
  track_marketing: false,
  skip_first_touch_marketing: true,
  store_google: false,
  stop_utm_persistence: true,
  save_referrer: false,
} as const;

// ── Limpeza da URL e das propriedades ───────────────────────────────────
export const PARAMETROS_UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'] as const;

/** Tira query string e fragmento da URL, mantendo só os parâmetros utm_*. Endereço inválido vira "". */
export function limparUrl(url: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return '';
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
  const limpa = new URL(u.origin + u.pathname);
  for (const p of PARAMETROS_UTM) {
    const valor = u.searchParams.get(p);
    if (valor) limpa.searchParams.set(p, valor.slice(0, 100));
  }
  return limpa.href;
}

/** Parâmetros utm_* de uma URL, para ir em cada evento. */
export function utms(url: string): Record<string, string> {
  try {
    const u = new URL(url);
    return Object.fromEntries(
      PARAMETROS_UTM.flatMap((p) => {
        const v = u.searchParams.get(p);
        return v ? [[p, v.slice(0, 100)]] : [];
      }),
    );
  } catch {
    return {};
  }
}

/** Propriedades automáticas do SDK que podem sair. Todo o resto é descartado (lista de permissão,
 *  não de bloqueio: uma propriedade nova numa versão futura do SDK não sai sem revisão). */
const PROPRIEDADES_DO_SDK = [
  'token', 'time', 'distinct_id', '$device_id', '$insert_id',
  '$os', '$browser', '$browser_version', '$device', '$screen_height', '$screen_width',
  'mp_lib', '$lib_version', '$current_url', '$referring_domain',
] as const;
/** Propriedades dos eventos do catálogo. */
const PROPRIEDADES_DOS_EVENTOS = [
  'page', 'language', 'label', 'destination', 'channel', 'file', 'domain', 'video', 'from', 'to',
  'lcp', 'cls', 'inp', 'ttfb', 'kind', 'error', 'line',
] as const;
export const PROPRIEDADES_PERMITIDAS: ReadonlySet<string> = new Set([
  ...PROPRIEDADES_DO_SDK,
  ...PROPRIEDADES_DOS_EVENTOS,
  ...PARAMETROS_UTM,
]);

/** Filtra as propriedades de um evento logo antes do envio (hook on_track do SDK):
 *  descarta o que não está na lista e troca $current_url pela URL limpa. */
export function filtrarPropriedades(propriedades: Record<string, unknown>, urlLimpa: string): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of Object.entries(propriedades)) {
    if (PROPRIEDADES_PERMITIDAS.has(chave)) saida[chave] = valor;
  }
  saida.$current_url = urlLimpa;
  return saida;
}

// ── Eventos de clique ───────────────────────────────────────────────────
export interface Clique {
  /** href absoluto do link (vazio se for botão) */
  href: string;
  /** origem do site (ex.: https://www.impulsogov.org) */
  origem: string;
  /** atributos data-evento-* do elemento clicado (sem o prefixo, em camelCase como no dataset) */
  dados: Record<string, string | undefined>;
  /** link de vídeo do YouTube que abre na página (data-youtube) */
  youtube?: boolean;
}

const limitar = (texto: string | undefined, max = 100) => (texto ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Destino de um link para o evento: caminho interno (sem query) ou só o domínio externo. */
function destino(href: string, origem: string): string {
  try {
    const u = new URL(href);
    if (u.protocol === 'mailto:') return 'mailto';
    if (u.origin === origem) return u.pathname + (u.hash && !u.search ? u.hash : '');
    return u.hostname;
  } catch {
    return '';
  }
}

/** Eventos de um clique. O atributo data-evento diz o evento explícito (CTA, Pix, contato, idioma);
 *  pelo endereço do link o código deduz e-mail, WhatsApp, PDF, link externo e vídeo. */
export function eventosDoClique({ href, origem, dados, youtube }: Clique): EventoTelemetria[] {
  const eventos: EventoTelemetria[] = [];
  const explicito = (EVENTOS_POR_ATRIBUTO as readonly string[]).includes(dados.evento ?? '') ? dados.evento : undefined;
  if (explicito === 'cta_clicked') {
    eventos.push({ nome: 'cta_clicked', propriedades: { label: limitar(dados.eventoRotulo), destination: destino(href, origem) } });
  } else if (explicito === 'pix_copied') {
    eventos.push({ nome: 'pix_copied', propriedades: {} });
  } else if (explicito === 'language_switched') {
    eventos.push({ nome: 'language_switched', propriedades: { from: limitar(dados.eventoDe, 5), to: limitar(dados.eventoPara, 5) } });
  } else if (explicito === 'contact_clicked' && dados.eventoCanal === 'menu') {
    eventos.push({ nome: 'contact_clicked', propriedades: { channel: 'menu' } });
  }
  if (!href) return eventos;

  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return eventos;
  }
  if (u.protocol === 'mailto:') {
    eventos.push({ nome: 'contact_clicked', propriedades: { channel: 'email' } });
  } else if (u.hostname === 'wa.me' || u.hostname === 'api.whatsapp.com') {
    eventos.push({ nome: 'contact_clicked', propriedades: { channel: 'whatsapp' } });
  } else if (u.protocol === 'https:' || u.protocol === 'http:') {
    if (/\.pdf$/i.test(u.pathname)) {
      eventos.push({ nome: 'document_downloaded', propriedades: { file: limitar(decodeURIComponent(u.pathname.split('/').pop() ?? ''), 150) } });
    }
    if (youtube) {
      const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : (u.searchParams.get('v') ?? u.pathname.split('/').pop() ?? '');
      if (/^[\w-]{6,20}$/.test(id)) eventos.push({ nome: 'video_opened', propriedades: { video: id } });
    } else if (u.origin !== origem) {
      eventos.push({ nome: 'external_link_clicked', propriedades: { domain: u.hostname } });
    }
  }
  return eventos;
}
