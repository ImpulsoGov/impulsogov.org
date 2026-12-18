/* Content-Security-Policy do site: de onde cada tipo de recurso pode vir.
 *
 * O Astro acrescenta sozinho o script-src e o style-src (ou style-src-elem) com o hash de cada script e
 * <style> que o build gera. Um script que não veio do build (colado num texto, injetado por extensão
 * maliciosa, alterado no caminho) não roda.
 *
 * A política vai num <meta> em cada página. Por isso frame-ancestors (proibir o site dentro de um iframe)
 * fica no cabeçalho X-Frame-Options do vercel.json: navegador ignora frame-ancestors em <meta>.
 *
 * Para liberar um site novo (ex.: um vídeo de outra plataforma), acrescente a origem na diretiva certa.
 * Assunto dos mantenedores: este arquivo tem dono no CODEOWNERS. */
import { createHash } from 'node:crypto';
import { SCRIPT_ESCALA } from './lib/escala';

/** Hash de um script inline que o Astro não calcula sozinho (os marcados com is:inline). */
const hash = (codigo: string) => `sha256-${createHash('sha256').update(codigo).digest('base64')}` as const;

/** Origens de fora que o site usa de propósito. */
export const ORIGENS_EXTERNAS = {
  /** Vídeos do YouTube na versão "sem cookies" (src/components/comum/VideoYoutube.astro). */
  videos: ['https://www.youtube-nocookie.com'],
  /** Envio de dados (fetch, sendBeacon): analytics. Trocar a região do Mixpanel muda esta origem. */
  envio: ['https://api-js.mixpanel.com'] as string[], // Mixpanel, servidor dos EUA (src/lib/telemetria.ts, docs/telemetria.md)
};

export const CSP = {
  algorithm: 'SHA-256' as const,
  directives: [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "img-src 'self' data:",
    "media-src 'self'",
    "font-src 'self'",
    "manifest-src 'self'",
    `frame-src ${ORIGENS_EXTERNAS.videos.join(' ')}`,
    ["connect-src 'self'", ...ORIGENS_EXTERNAS.envio].join(' '),
    'upgrade-insecure-requests',
  ] as const,
  scriptDirective: {
    // Script de escala do <head> (src/lib/escala.ts): é is:inline, então o hash vai à mão.
    hashes: [hash(SCRIPT_ESCALA)],
  },
  styleDirective: {
    // Atributos style="..." (posições e tamanhos calculados no build, ex.: linha do tempo de Sobre nós)
    // vão para style-src-attr. Liberar atributo de estilo não permite rodar script;
    // os elementos <style> continuam presos aos hashes em style-src-elem.
    resources: [{ resource: "'unsafe-inline'", kind: 'attribute' as const }],
  },
};
