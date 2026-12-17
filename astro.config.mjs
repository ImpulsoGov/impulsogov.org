// Configuração do Astro. Normalmente ninguém precisa mexer aqui.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { URL_DO_SITE } from './src/config.ts';

export default defineConfig({
  site: URL_DO_SITE,
  trailingSlash: 'ignore',
  scopedStyleStrategy: 'class',
  build: { format: 'directory', inlineStylesheets: 'always' }, // CSS dentro da página: abre mais rápido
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
      serialize: (item) => {
        const pt = item.links?.find((l) => l.lang === 'pt-BR');
        return pt ? { ...item, links: [...item.links, { lang: 'x-default', url: pt.url }] } : item;
      },
    }),
  ],
  image: {
    // Tamanhos gerados para telas comuns e retina (2x)
    breakpoints: [375, 640, 750, 828, 1080, 1280, 1600, 1920, 2560, 3456],
  },
});
