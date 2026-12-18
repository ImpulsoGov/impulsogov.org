/* Valores oficiais da ImpulsoGov que o conteúdo (src/content) não pode trocar sozinho.
 * Este arquivo fica em src/lib, que tem dono no CODEOWNERS: mudar algo aqui pede revisão dos mantenedores.
 * O build (src/content.config.ts) e os testes (testes/conteudo.test.mjs) conferem o conteúdo contra estes valores. */

/** Quem recebe as doações por Pix: chave e nome do recebedor que precisam estar no código "copia e cola". */
export const PIX_OFICIAL = { chave: '37096367000160', nome: 'IMPULSOGOV' } as const;

/** Número oficial do WhatsApp (só dígitos, com DDI). Links de WhatsApp precisam apontar para ele. */
export const WHATSAPP_OFICIAL = '5511930949506';

/** Domínio dos e-mails de contato (mailto:). */
export const DOMINIO_EMAIL = 'impulsogov.org';

/** Sites para onde o conteúdo pode apontar. Subdomínios de impulsogov.org são sempre aceitos.
 *  Para apontar para um site novo, acrescente aqui (revisão dos mantenedores). */
export const SITES_ACEITOS = [
  'www.linkedin.com',
  'www.youtube.com',
  'youtu.be',
  'www.instagram.com',
  'api.whatsapp.com',
  'wa.me',
  'impulsogov.inhire.app',
] as const;

/** Endereços dos sites aceitos que só redirecionam: o site é da lista, mas o destino final é qualquer outro. */
const REDIRECIONADOR = /^\/(redirect|redir|safety\/go|linkshim)(\/|$)/i;

/** Diz por que um endereço do conteúdo não é aceito (null = aceito).
 *  Roda em todos os textos do conteúdo, então só olha o que tem cara de endereço (https:, http:, mailto:, tel:
 *  ou começo com // ou \); o resto passa. O que vira link de verdade passa ainda por erroLink, mais rígida. */
export function erroDestino(valor: string): string | null {
  // O navegador ignora espaço e caractere de controle nas pontas, e tabulação e quebra de linha em qualquer lugar.
  // oxlint-disable-next-line no-control-regex -- os caracteres de controle são justamente o que esta linha tira
  const v = valor.replace(/[\t\n\r]/g, '').replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, '');
  // "//site.com" e "/\site.com" parecem caminho do próprio site, mas o navegador abre outro site.
  if (/^[/\\]{2}|^\\/.test(v)) return 'endereço que começa com // ou \\ abre outro site';
  if (/^mailto:/i.test(v)) {
    // Um endereço só e, depois do "?", só assunto e texto: vírgula, "%" (vírgula disfarçada), cc, bcc e to mandam cópia para fora.
    const corte = v.indexOf('?');
    const [usuario, dominio, ...resto] = (corte < 0 ? v.slice(7) : v.slice(7, corte)).toLowerCase().split('@');
    if (dominio !== DOMINIO_EMAIL || resto.length || !/^[a-z0-9._+-]+$/.test(usuario)) return `e-mail fora de @${DOMINIO_EMAIL}`;
    const extras = [...new URLSearchParams(corte < 0 ? '' : v.slice(corte + 1)).keys()].filter((k) => !['subject', 'body'].includes(k.toLowerCase()));
    return extras.length ? 'e-mail com cópia para outro endereço (depois do "?" só entram assunto e texto)' : null;
  }
  if (/^tel:/i.test(v)) {
    return v.replace(/\D/g, '') === WHATSAPP_OFICIAL ? null : 'telefone diferente do número oficial';
  }
  if (!/^https?:/i.test(v)) return null;
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    return 'endereço mal formado';
  }
  if (url.protocol !== 'https:') return 'endereço sem https';
  if (url.username || url.password) return 'endereço com usuário ou senha';
  const site = url.hostname.toLowerCase();
  const daCasa = site === DOMINIO_EMAIL || site.endsWith(`.${DOMINIO_EMAIL}`);
  if (!daCasa && !(SITES_ACEITOS as readonly string[]).includes(site)) return `site ${site} fora da lista de sites aceitos`;
  if (!daCasa && REDIRECIONADOR.test(url.pathname)) return `endereço de ${site} que redireciona para outro site`;
  if (site === 'api.whatsapp.com' || site === 'wa.me') {
    // wa.me leva o número no caminho e api.whatsapp.com no parâmetro "phone": cada um só vale no seu lugar e uma vez.
    const telefones = url.searchParams.getAll('phone');
    const numero =
      site === 'wa.me'
        ? (telefones.length === 0 && /^\/\+?(\d+)\/?$/.exec(url.pathname)?.[1]) || ''
        : telefones.length === 1 && /^\/send\/?$/.test(url.pathname) ? telefones[0].replace(/\D/g, '') : '';
    if (numero !== WHATSAPP_OFICIAL) return 'WhatsApp diferente do número oficial';
  }
  return null;
}

/** Diz por que um valor não serve como link (null = aceito). Para os campos que viram href: aceita só âncora (#secao),
 *  arquivo do próprio site (/documentos/a.pdf) e os endereços completos que erroDestino aceita.
 *  O resto é recusado: javascript: e data: executam código no clique, e sms: ou whatsapp: abrem outro contato. */
export function erroLink(valor: string): string | null {
  if (/^#\S*$/.test(valor) || /^\/(?![/\\])[^\s\\]*$/.test(valor)) return null;
  if (/^(https:\/\/|mailto:|tel:)/.test(valor)) return erroDestino(valor);
  return 'use pagina:, #secao, /documentos/arquivo.pdf, https:// ou mailto:';
}
