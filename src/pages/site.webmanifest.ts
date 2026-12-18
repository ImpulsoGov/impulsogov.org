/* Gera o /site.webmanifest: nome e ícones usados pelo Android ao salvar o site na tela inicial. */
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { imagem } from '../lib/imagens';

export const GET: APIRoute = async () => {
  const icones = await Promise.all(
    [192, 512].map(async (lado) => {
      const png = await getImage({ src: imagem('comum/icone-impulsogov'), format: 'png', width: lado });
      return { src: png.src, sizes: `${lado}x${lado}`, type: 'image/png' };
    }),
  );
  const manifesto = {
    name: 'ImpulsoGov',
    short_name: 'ImpulsoGov',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#114355',
    icons: icones,
  };
  return new Response(JSON.stringify(manifesto), { headers: { 'Content-Type': 'application/manifest+json' } });
};
