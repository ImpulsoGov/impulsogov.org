/* Medidas da experiência de quem visita (LCP, CLS, INP e TTFB) e erros de script: as contas, sem acesso ao
 * navegador, para rodar também nos testes. A parte que observa o navegador fica em medidas-navegador.ts.
 * Definições das medidas: https://web.dev/articles/vitals. Eventos documentados em docs/telemetria.md. */
import type { EventoTelemetria } from './telemetria.ts';

export interface MudancaDeLayout {
  value: number;
  startTime: number;
  hadRecentInput: boolean;
}

/** CLS: a maior soma de mudanças de layout dentro de uma "janela de sessão" (mudanças a menos de 1 s uma da
 *  outra, numa janela de até 5 s). Mudança logo depois de um toque ou clique não conta. */
export function calcularCls(mudancas: readonly MudancaDeLayout[]): number {
  let maior = 0;
  let soma = 0;
  let inicio = -Infinity;
  let anterior = -Infinity;
  for (const m of mudancas) {
    if (m.hadRecentInput) continue;
    if (m.startTime - anterior < 1000 && m.startTime - inicio < 5000) {
      soma += m.value;
    } else {
      soma = m.value;
      inicio = m.startTime;
    }
    anterior = m.startTime;
    maior = Math.max(maior, soma);
  }
  return maior;
}

export interface Interacao {
  /** o navegador dá o mesmo número aos eventos de um mesmo gesto (ex.: pointerdown, pointerup e click) */
  interactionId?: number;
  duration: number;
}

/** INP: a interação mais lenta da visita. A cada 50 interações, a pior é descartada (percentil 98).
 *  "total" é quantas interações a página teve; o navegador só entrega aqui a primeira e as lentas. */
export function calcularInp(eventos: readonly Interacao[], total?: number): number | undefined {
  const porInteracao = new Map<number, number>();
  for (const e of eventos) {
    if (!e.interactionId) continue;
    porInteracao.set(e.interactionId, Math.max(porInteracao.get(e.interactionId) ?? 0, e.duration));
  }
  if (!porInteracao.size) return undefined;
  const piores = [...porInteracao.values()].sort((a, b) => b - a);
  const descartar = Math.floor(Math.max(total ?? 0, piores.length) / 50);
  return piores[Math.min(piores.length - 1, descartar)];
}

export interface Medidas {
  /** maior elemento da primeira tela pintado (ms) */
  lcp?: number;
  /** mudança de layout acumulada (sem unidade) */
  cls?: number;
  /** resposta à interação mais lenta (ms) */
  inp?: number;
  /** primeiro byte da página (ms) */
  ttfb?: number;
}

const DEZ_MINUTOS = 600_000;
const tempo = (ms: number | undefined) => (typeof ms === 'number' && ms >= 0 && ms <= DEZ_MINUTOS ? Math.round(ms) : undefined);

/** Tempos em milissegundos inteiros e CLS com três casas. Valor que não é número, negativo ou absurdo
 *  (um navegador com relógio estranho) é descartado em vez de entrar na média. */
export function arredondarMedidas(m: Medidas): Medidas {
  const saida: Medidas = {};
  const lcp = tempo(m.lcp);
  const inp = tempo(m.inp);
  const ttfb = tempo(m.ttfb);
  if (lcp !== undefined) saida.lcp = lcp;
  if (inp !== undefined) saida.inp = inp;
  if (ttfb !== undefined) saida.ttfb = ttfb;
  if (typeof m.cls === 'number' && m.cls >= 0 && m.cls <= 100) saida.cls = Math.round(m.cls * 1000) / 1000;
  return saida;
}

export interface Falha {
  /** "error": erro num script; "promise": promessa rejeitada sem tratamento */
  tipo: 'error' | 'promise';
  /** nome da classe do erro (ex.: TypeError) */
  nome?: string;
  /** endereço do script onde o erro aconteceu */
  arquivo?: string;
  linha?: number;
}

/** Evento de um erro de script. Só sai erro de arquivo do próprio site: extensão do navegador, script injetado
 *  por rede ou antivírus e "Script error." de outra origem são descartados. A mensagem do erro nunca sai
 *  (ela pode conter um valor que estava na página): vão só a classe do erro, o arquivo e a linha. */
export function eventoDaFalha(falha: Falha, origem: string, pagina: string): EventoTelemetria | undefined {
  let arquivo = '';
  if (falha.tipo === 'error') {
    try {
      const u = new URL(falha.arquivo ?? '');
      if (u.origin !== origem) return undefined;
      arquivo = u.pathname.slice(0, 150);
    } catch {
      return undefined;
    }
  }
  const nome = /^[A-Za-z]{1,40}$/.test(falha.nome ?? '') ? (falha.nome as string) : 'Error';
  const linha = Number.isInteger(falha.linha) && (falha.linha as number) > 0 && (falha.linha as number) < 1_000_000 ? (falha.linha as number) : 0;
  return { nome: 'script_failed', propriedades: { page: pagina, kind: falha.tipo, error: nome, file: arquivo, line: linha } };
}
