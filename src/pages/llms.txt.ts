/* Gera o /llms.txt: resumo do site em Markdown para assistentes de IA (proposta em https://llmstxt.org).
   Os textos são o título e a descrição (seo) de cada página nos arquivos de conteúdo: nada é escrito aqui.
   Página nova em PAGINAS (src/lib/idiomas.ts) precisa entrar em COLECAO. */
import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';
import { URL_DO_SITE } from '../config';
import { IDIOMAS, PAGINAS, link, type Idioma, type Pagina } from '../lib/idiomas';

/** Coleção de conteúdo (src/content.config.ts) de cada página. */
const COLECAO = {
  home: 'home',
  'portal-impulso': 'portal',
  'saude-mental': 'saude-mental',
  'sobre-nos': 'sobre-nos',
  apoie: 'apoie',
  transparencia: 'transparencia',
} as const satisfies Record<Pagina, string>;

const seo = async (idioma: Idioma, pagina: Pagina) => (await getEntry(COLECAO[pagina], `${idioma}/${pagina}`))!.data.seo;
/* Uma linha só e sem colchetes: quebra de linha ou colchete no texto desmontaria o link em Markdown. */
const limpo = (texto: string) => texto.replace(/\s+/g, ' ').replace(/[[\]]/g, '').trim();

export const GET: APIRoute = async () => {
  const comum = (await getEntry('comum', 'pt/comum'))!.data;
  const secoes = await Promise.all(
    IDIOMAS.map(async (idioma) => {
      const nomeDoIdioma = (await getEntry('comum', `${idioma}/comum`))!.data.idioma.este;
      const paginas = await Promise.all(
        (Object.keys(PAGINAS) as Pagina[]).map(async (pagina) => {
          const { titulo, descricao } = await seo(idioma, pagina);
          return `- [${limpo(titulo)}](${new URL(link(idioma, pagina), URL_DO_SITE).href}): ${limpo(descricao)}`;
        }),
      );
      return `## ${limpo(nomeDoIdioma)}\n\n${paginas.join('\n')}`;
    }),
  );
  const resumo = limpo((await seo('pt', 'home')).descricao);
  const texto = `# ${limpo(comum.nome_do_site)}\n\n> ${resumo}\n\n${secoes.join('\n\n')}\n`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
