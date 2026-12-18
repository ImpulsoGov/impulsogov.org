/* Idiomas do site e endereços das páginas. */
import { erroLink } from './oficial.ts';

export type Idioma = 'pt' | 'en';
export const IDIOMAS: Idioma[] = ['pt', 'en'];

/** Páginas do site. A chave é o nome do arquivo de conteúdo (src/content/<idioma>/<chave>.yaml)
 *  e o valor é o endereço da página (o mesmo nos dois idiomas; em inglês ganha /en na frente). */
export const PAGINAS = {
  home: '',
  'portal-impulso': 'portal-impulso',
  'saude-mental': 'saude-mental',
  'sobre-nos': 'sobre-nos',
  apoie: 'apoie',
  transparencia: 'transparencia',
} as const;
export type Pagina = keyof typeof PAGINAS;

/** Monta o endereço de uma página num idioma. Ex.: link('en', 'apoie', 'doacao') → /en/apoie/#doacao */
export function link(idioma: Idioma, pagina: Pagina, ancora?: string): string {
  const caminho = PAGINAS[pagina];
  const base = idioma === 'pt' ? '/' : '/en/';
  const url = caminho ? `${base}${caminho}/` : base;
  return ancora ? `${url}#${ancora}` : url;
}

/** Atributos para abrir em nova aba links de outros sites e PDFs. Links internos e mailto: abrem na mesma aba.
 *  Uso: <a href={h} {...atributosLinkExterno(h)}> */
export function atributosLinkExterno(href?: string | null): { target?: '_blank'; rel?: 'noopener' } {
  return href && (/^https?:\/\//.test(href) || /\.pdf($|[?#])/i.test(href)) ? { target: '_blank', rel: 'noopener' } : {};
}

export const CODIGO_HTML: Record<Idioma, string> = { pt: 'pt-BR', en: 'en' };
export const CODIGO_OG: Record<Idioma, string> = { pt: 'pt_BR', en: 'en_US' };

/** Resolve links escritos nos arquivos de conteúdo.
 *  Aceita: "pagina:apoie", "pagina:apoie#doacao", "#ancora", "/documentos/a.pdf", "https://..." ou "mailto:...".
 *  Vazio ou ausente = link pendente (aparece em amarelo). */
export function resolverLink(idioma: Idioma, destino?: string | null): string | undefined {
  if (!destino) return undefined;
  if (destino.startsWith('pagina:')) {
    const [pagina, ancora] = destino.slice(7).split('#');
    if (!(pagina in PAGINAS)) throw new Error(`Página desconhecida no link "${destino}". Use uma destas: ${Object.keys(PAGINAS).join(', ')}`);
    return link(idioma, pagina as Pagina, ancora);
  }
  // Fora "pagina:", só vira link o que erroLink aceita (src/lib/oficial.ts): o resto para o build.
  const erro = erroLink(destino);
  if (erro) throw new Error(`Link não permitido: "${destino}" (${erro}).`);
  return destino;
}
