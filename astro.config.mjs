// Configuração do Astro. Normalmente ninguém precisa mexer aqui.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { URL_DO_SITE } from './src/config.ts';
import { CSP } from './src/csp.ts';

export default defineConfig({
  site: URL_DO_SITE,
  trailingSlash: 'ignore',
  scopedStyleStrategy: 'class',
  build: { format: 'directory', inlineStylesheets: 'always' }, // CSS dentro da página: abre mais rápido
  // Baixa a próxima página quando o mouse para sobre o link (ou o dedo toca): a navegação pelo menu fica quase instantânea
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // Content-Security-Policy: o Astro calcula o hash de cada script e <style> gerado e põe a política
  // num <meta> de cada página. Script que não foi gerado pelo build (injetado, ou alterado depois) não roda.
  // As regras ficam em src/csp.ts (testes/csp.test.mjs confere o site gerado).
  security: { csp: CSP },
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', en: 'en' } },
      filter: (pagina) => !pagina.includes('/404'),
      // Acrescenta o "x-default" (versão em português) às alternativas de idioma de cada página
      // e a data da publicação (lastmod), que o Google usa para decidir quando voltar a ler a página
      serialize: (item) => {
        const pt = item.links?.find((l) => l.lang === 'pt-BR');
        const comData = { ...item, lastmod: new Date().toISOString() };
        return pt ? { ...comData, links: [...item.links, { lang: 'x-default', url: pt.url }] } : comData;
      },
    }),
  ],
  image: {
    // Tamanhos gerados para telas comuns e retina (2x)
    breakpoints: [375, 640, 750, 828, 1080, 1280, 1600, 1920, 2560, 3456],
  },
});
