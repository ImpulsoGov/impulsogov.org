/* Configurações gerais do site. */

/** Endereço final do site (usado no sitemap, nas tags de compartilhamento e no hreflang).
 *  Trocar o domínio é assunto do time de tecnologia: muda canonical, hreflang e sitemap de todas as páginas. */
export const URL_DO_SITE = 'https://www.impulsogov.org';

/** APARECER NO GOOGLE.
 *  O site em produção (www.impulsogov.org) é indexável.
 *  As prévias da Vercel (um link por PR) pedem para NÃO aparecer nas buscas, para o Google
 *  não indexar versões em revisão. A Vercel informa o ambiente pela variável VERCEL_ENV.
 *  Para forçar um valor (ex.: emergência), use a variável SITE_INDEXAVEL=true ou false.
 *  A página 404 nunca é indexada (veja src/layouts/Base.astro). */
export function siteIndexavel(env: Record<string, string | undefined>): boolean {
  if (env.SITE_INDEXAVEL === 'true') return true;
  if (env.SITE_INDEXAVEL === 'false') return false;
  if (env.VERCEL_ENV) return env.VERCEL_ENV === 'production';
  return true;
}

export const SITE_INDEXAVEL: boolean = siteIndexavel(typeof process !== 'undefined' ? process.env : {});
