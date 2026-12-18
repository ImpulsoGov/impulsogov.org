/* Encontra as imagens pelo nome usado nos arquivos de conteúdo.
 * Ex.: "comum/home-desafio" → src/assets/imagens/comum/home-desafio.(jpg|png|webp|svg)
 * Para trocar uma imagem: coloque o arquivo novo na pasta certa com o mesmo nome,
 * ou escreva o nome do arquivo novo no arquivo de conteúdo. */
import type { ImageMetadata } from 'astro';

const arquivos = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/imagens/**/*.{png,jpg,jpeg,webp,avif,svg}',
  { eager: true },
);


const porNome = new Map<string, ImageMetadata>();
for (const [caminho, modulo] of Object.entries(arquivos)) {
  const relativo = caminho.replace(/^\/src\/assets\/imagens\//, '');
  porNome.set(relativo, modulo.default);
  porNome.set(relativo.replace(/\.[a-z]+$/, ''), modulo.default);
}

export function imagem(nome: string): ImageMetadata {
  const achada = porNome.get(nome.replace(/^\//, ''));
  if (!achada) {
    throw new Error(`Imagem "${nome}" não encontrada em src/assets/imagens/. Confira o nome e a pasta (comum, pt ou en).`);
  }
  return achada;
}

export function existeImagem(nome: string): boolean {
  return porNome.has(nome.replace(/^\//, ''));
}
