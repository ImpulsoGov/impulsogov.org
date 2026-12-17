/* Gera o arquivo /robots.txt (instruções para o Google e outros buscadores).
   Enquanto o site não for lançado, quem impede a busca é a marcação "noindex"
   de cada página (veja SITE_INDEXAVEL em src/config.ts). Aqui o acesso fica liberado
   para que o Google consiga ler essa marcação. */
import type { APIRoute } from 'astro';
import { URL_DO_SITE } from '../config';

export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', URL_DO_SITE).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
