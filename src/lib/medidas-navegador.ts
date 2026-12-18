/* Medidas da experiência de quem visita e erros de script: a parte que observa o navegador.
 * Só roda com a telemetria ligada (telemetria-navegador.ts). As contas ficam em medidas.ts. */
import { arredondarMedidas, calcularCls, calcularInp, type Falha, type Interacao, type Medidas, type MudancaDeLayout } from './medidas';

/** Limite de entradas guardadas por página: uma aba aberta por horas não acumula memória sem fim. */
const MAXIMO_DE_ENTRADAS = 1000;

/** Mede LCP, CLS, INP e TTFB e entrega o resultado uma única vez, quando a página sai da tela (troca de aba,
 *  fechamento ou navegação): antes disso o CLS e o INP ainda podem mudar. */
export function medirPagina(entregar: (medidas: Medidas) => void): void {
  if (typeof PerformanceObserver === 'undefined') return;
  const tipos = PerformanceObserver.supportedEntryTypes ?? [];
  // Página aberta em segundo plano não tem "primeira tela": o LCP pintado depois de ela ficar oculta não vale.
  let ocultaDesde = document.visibilityState === 'hidden' ? 0 : Infinity;
  let lcp: number | undefined;
  const mudancas: MudancaDeLayout[] = [];
  const interacoes: Interacao[] = [];
  const observadores: { observador: PerformanceObserver; tratar: (entrada: PerformanceEntry) => void }[] = [];

  const observar = (type: string, tratar: (entrada: PerformanceEntry) => void, opcoes: Record<string, unknown> = {}) => {
    if (!tipos.includes(type)) return;
    try {
      const observador = new PerformanceObserver((lista) => lista.getEntries().forEach(tratar));
      observador.observe({ type, buffered: true, ...opcoes });
      observadores.push({ observador, tratar });
    } catch {
      // Navegador que lista o tipo mas recusa as opções: fica sem essa medida.
    }
  };
  observar('largest-contentful-paint', (e) => { if (e.startTime < ocultaDesde) lcp = e.startTime; });
  observar('layout-shift', (e) => { if (mudancas.length < MAXIMO_DE_ENTRADAS) mudancas.push(e as unknown as MudancaDeLayout); });
  const interacao = (e: PerformanceEntry) => { if (interacoes.length < MAXIMO_DE_ENTRADAS) interacoes.push(e as unknown as Interacao); };
  // "event" só traz interações de 40 ms ou mais; "first-input" traz a primeira, por mais rápida que seja.
  observar('event', interacao, { durationThreshold: 40 });
  observar('first-input', interacao);

  let entregue = false;
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState !== 'hidden') return;
      // O navegador entrega as entradas com atraso: busca as que ainda estão na fila antes de fechar a conta.
      observadores.forEach(({ observador, tratar }) => observador.takeRecords().forEach(tratar));
      ocultaDesde = Math.min(ocultaDesde, performance.now());
      if (entregue) return;
      entregue = true;
      const navegacao = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      const total = (performance as Performance & { interactionCount?: number }).interactionCount;
      entregar(
        arredondarMedidas({
          lcp,
          cls: tipos.includes('layout-shift') ? calcularCls(mudancas) : undefined,
          inp: calcularInp(interacoes, total),
          ttfb: navegacao?.responseStart,
        }),
      );
    },
    { capture: true },
  );
}

/** Avisa de cada erro de script e de cada promessa rejeitada sem tratamento. Imagem ou vídeo que não carrega
 *  não passa por aqui: esses erros não chegam à janela. */
export function observarFalhas(entregar: (falha: Falha) => void): void {
  addEventListener('error', (e) => {
    if (e instanceof ErrorEvent) entregar({ tipo: 'error', nome: e.error instanceof Error ? e.error.name : undefined, arquivo: e.filename, linha: e.lineno });
  });
  addEventListener('unhandledrejection', (e) => {
    entregar({ tipo: 'promise', nome: e.reason instanceof Error ? e.reason.name : undefined });
  });
}
