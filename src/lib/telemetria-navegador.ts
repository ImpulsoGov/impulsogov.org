/* Telemetria no navegador: o único arquivo que importa o SDK do Mixpanel.
 * Só roda quando o componente Telemetria.astro está na página (produção, com PUBLIC_MIXPANEL_TOKEN).
 * O SDK é baixado depois que a página termina de carregar, sem atrasar a abertura. Até lá, os eventos
 * ficam numa fila em memória. Regras e catálogo em telemetria.ts; documentação em docs/telemetria.md. */
import { CONFIG_MIXPANEL, eventosDoClique, filtrarPropriedades, limparUrl, utms, type EventoTelemetria } from './telemetria';
import { eventoDaFalha } from './medidas';
import { medirPagina, observarFalhas } from './medidas-navegador';

type Mixpanel = (typeof import('mixpanel-browser/dist/mixpanel-core.cjs.js'))['default'];

interface Contexto {
  token: string;
  /** chave da página (PAGINAS) ou "404" */
  pagina: string;
  idioma: string;
}

/** "Não rastrear" (Do Not Track) ou Global Privacy Control ligados: o SDK nem é baixado. */
function pediuParaNaoRastrear(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const w = window as Window & { doNotTrack?: string };
  return n.globalPrivacyControl === true || [n.doNotTrack, w.doNotTrack, n.msDoNotTrack].some((v) => v === '1' || v === 'yes');
}

export function iniciarTelemetria({ token, pagina, idioma }: Contexto): void {
  if (pediuParaNaoRastrear()) return;

  // URL enviada: sem query string nem fragmento (só utm_*). Na 404, o endereço digitado não sai.
  const prefixo404 = idioma === 'en' ? '/en/404/' : '/404/';
  const urlLimpa = limparUrl(pagina === '404' ? location.origin + prefixo404 + location.search : location.href);
  const campanha = utms(location.href);

  const fila: EventoTelemetria[] = [];
  let mixpanel: Mixpanel | undefined;

  const enviar = (e: EventoTelemetria) => {
    if (!mixpanel) {
      if (fila.length < 50) fila.push(e);
      return;
    }
    mixpanel.track(e.nome, { ...campanha, ...e.propriedades });
  };

  enviar({ nome: 'page_viewed', propriedades: { page: pagina, language: idioma } });

  // Um só listener para a página inteira: cada componente só marca o elemento com data-evento.
  document.addEventListener(
    'click',
    (evento) => {
      const alvo = evento.target instanceof Element ? evento.target : null;
      const elemento = alvo?.closest<HTMLElement>('a[href], [data-evento]');
      if (!elemento) return;
      const href = elemento instanceof HTMLAnchorElement ? elemento.href : '';
      const eventos = eventosDoClique({
        href,
        origem: location.origin,
        // Só os atributos data-evento*: o resto do dataset (ex.: o código Pix) não entra na telemetria.
        dados: Object.fromEntries(Object.entries(elemento.dataset).filter(([chave]) => chave.startsWith('evento'))),
        youtube: elemento.hasAttribute('data-youtube'),
      });
      eventos.forEach(enviar);
    },
    { capture: true, passive: true },
  );

  medirPagina((medidas) => {
    // Navegador sem nenhuma das medidas não gera evento vazio.
    if (Object.keys(medidas).length) enviar({ nome: 'web_vitals_measured', propriedades: { page: pagina, language: idioma, ...medidas } });
  });

  // Um script em laço de erro não vira centenas de eventos: no máximo três por página aberta.
  let falhasEnviadas = 0;
  observarFalhas((falha) => {
    const evento = eventoDaFalha(falha, location.origin, pagina);
    if (evento && falhasEnviadas++ < 3) enviar(evento);
  });

  const carregar = async () => {
    try {
      const modulo = await import('mixpanel-browser/dist/mixpanel-core.cjs.js');
      // Módulo CommonJS: dependendo do empacotador, o objeto vem em default ou no próprio módulo.
      const mp = (modulo.default ?? modulo) as Mixpanel;
      mp.init(token, {
        ...CONFIG_MIXPANEL,
        hooks: {
          // Último filtro antes do envio: só propriedades da lista de permissão e a URL limpa.
          on_track: (nome: string, propriedades: Record<string, unknown>) => [nome, filtrarPropriedades(propriedades, urlLimpa)],
        },
      });
      mixpanel = mp;
      fila.splice(0).forEach(enviar);
    } catch {
      // Falha ao baixar o SDK (bloqueador, rede): o site segue igual, sem telemetria.
    }
  };

  const depoisDoCarregamento = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => void carregar(), { timeout: 5000 });
    else setTimeout(() => void carregar(), 1500);
  };
  if (document.readyState === 'complete') depoisDoCarregamento();
  else addEventListener('load', depoisDoCarregamento, { once: true });
}
