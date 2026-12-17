/* Valores oficiais da ImpulsoGov que o conteúdo (src/content) não pode trocar sozinho.
 * Este arquivo fica em src/lib, que tem dono no CODEOWNERS: mudar algo aqui pede revisão do time de tecnologia.
 * O build (src/content.config.ts) e os testes (testes/conteudo.test.mjs) conferem o conteúdo contra estes valores. */

/** Quem recebe as doações por Pix: chave e nome do recebedor que precisam estar no código "copia e cola". */
export const PIX_OFICIAL = { chave: '37096367000160', nome: 'IMPULSOGOV' } as const;

/** Número oficial do WhatsApp (só dígitos, com DDI). Links de WhatsApp precisam apontar para ele. */
export const WHATSAPP_OFICIAL = '5511930949506';

/** Domínio dos e-mails de contato (mailto:). */
export const DOMINIO_EMAIL = 'impulsogov.org';

/** Sites para onde o conteúdo pode apontar. Subdomínios de impulsogov.org são sempre aceitos.
 *  Para apontar para um site novo, acrescente aqui (revisão do time de tecnologia). */
export const SITES_ACEITOS = [
  'www.linkedin.com',
  'www.youtube.com',
  'youtu.be',
  'www.instagram.com',
  'api.whatsapp.com',
  'wa.me',
  'impulsogov.inhire.app',
] as const;

/** Diz por que um endereço do conteúdo não é aceito (null = aceito).
 *  Só olha endereços completos (https:, http:, mailto:, tel:); links internos passam. */
export function erroDestino(valor: string): string | null {
  const v = valor.trim();
  if (/^mailto:/i.test(v)) {
    const email = v.slice(7).split('?')[0].toLowerCase();
    return email.endsWith(`@${DOMINIO_EMAIL}`) ? null : `e-mail fora de @${DOMINIO_EMAIL}`;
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
  if (site === 'api.whatsapp.com' || site === 'wa.me') {
    const numero = (url.searchParams.get('phone') ?? url.pathname).replace(/\D/g, '');
    if (numero !== WHATSAPP_OFICIAL) return 'WhatsApp diferente do número oficial';
  }
  return null;
}
