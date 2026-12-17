/* Limites de tamanho dos arquivos do site. Um lugar só: os testes e a documentação usam estes valores.
 * Por que limitar: cada arquivo fica para sempre no histórico do Git (o repositório só cresce)
 * e arquivos grandes deixam o site lento, principalmente no celular. */

export const MB = 1024 * 1024;

export const LIMITES = {
  imagem: { extensoes: ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.avif'], bytes: 5 * MB },
  video: { extensoes: ['.mp4', '.webm'], bytes: 8 * MB },
  pdf: { extensoes: ['.pdf'], bytes: 15 * MB },
};

/** Soma de todos os PDFs em public/documentos. Passou disso, é hora de levar os mais antigos para o bucket. */
export const LIMITE_TOTAL_DOCUMENTOS = 120 * MB;

export const COMO_RESOLVER = {
  imagem:
    'Reduza para 2x o tamanho em que a imagem aparece na tela (ex.: largura de 1600 px) e exporte em JPG ou WebP com qualidade 80. Logos e ícones: SVG exportado do Figma.',
  video:
    'Peça ao Claude para converter o vídeo (MP4 H.264 + WebM, sem som, largura máxima de 1600 px).',
  pdf:
    'Primeiro tente comprimir (ex.: "Reduzir tamanho" no Acrobat, ilovepdf.com, ou `gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook`). ' +
    'Se ainda passar do limite, o PDF não deve entrar no repositório: peça aos mantenedores para subir no bucket de documentos ' +
    '(veja "Arquivos grandes" em docs/manutencao.md) e use o link completo (https://...) no arquivo de conteúdo.',
  totalDocumentos:
    'O acervo de PDFs dentro do repositório está grande. Leve os documentos mais antigos para o bucket de documentos ' +
    '(veja "Arquivos grandes" em docs/manutencao.md), troque os links no YAML e acrescente um redirecionamento em vercel.json ' +
    'do endereço antigo (/documentos/...) para o novo, para não quebrar links já divulgados.',
};

export function tipoDoArquivo(nome) {
  const ext = nome.slice(nome.lastIndexOf('.')).toLowerCase();
  return Object.entries(LIMITES).find(([, l]) => l.extensoes.includes(ext))?.[0];
}

export const emMB = (bytes) => (bytes / MB).toFixed(1).replace('.', ',') + ' MB';
