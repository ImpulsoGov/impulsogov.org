/* Pix "copia e cola" (BR Code, padrão EMV do Banco Central): validação e QR code.
 * O QR é gerado no build a partir do código, então os dois nunca ficam diferentes. */
import qrcode from 'qrcode-generator';
import { PIX_OFICIAL } from './oficial.ts';

type Campos = Map<string, string>;

/** Lê os campos no formato ID (2 dígitos) + tamanho (2 dígitos) + valor. Devolve null se o formato quebrar
 *  ou se um campo aparecer duas vezes: com campo repetido, cada aplicativo de banco pode ler um valor diferente. */
function lerCampos(texto: string): Campos | null {
  const campos: Campos = new Map();
  let i = 0;
  while (i < texto.length) {
    const id = texto.slice(i, i + 2);
    const tamanho = Number(texto.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(texto.slice(i + 2, i + 4)) || i + 4 + tamanho > texto.length || campos.has(id)) return null;
    campos.set(id, texto.slice(i + 4, i + 4 + tamanho));
    i += 4 + tamanho;
  }
  return campos;
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), em 4 dígitos hexadecimais maiúsculos. */
export function crcPix(texto: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const digitosVerificadores = (base: string, pesos: number[]) =>
  pesos.reduce((soma, peso, i) => soma + Number(base[i]) * peso, 0);

function cpfValido(cpf: string): boolean {
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (n: number) => ((digitosVerificadores(cpf, Array.from({ length: n }, (_, i) => n + 1 - i)) * 10) % 11) % 10;
  return dv(9) === Number(cpf[9]) && dv(10) === Number(cpf[10]);
}

function cnpjValido(cnpj: string): boolean {
  if (/^(\d)\1{13}$/.test(cnpj)) return false;
  const dv = (pesos: number[]) => {
    const resto = digitosVerificadores(cnpj, pesos) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return dv(p1) === Number(cnpj[12]) && dv([6, ...p1]) === Number(cnpj[13]);
}

function chaveValida(chave: string): boolean {
  if (/^\d{14}$/.test(chave)) return cnpjValido(chave);
  if (/^\d{11}$/.test(chave)) return cpfValido(chave);
  if (/^\+55\d{10,11}$/.test(chave)) return true; // telefone
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(chave)) return true; // e-mail
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chave); // chave aleatória
}

/** Lista os problemas do código Pix (vazia = código válido). Mensagens para quem não é técnico. */
export function errosPix(codigo: string): string[] {
  const erros: string[] = [];
  const campos = lerCampos(codigo);
  if (!campos) return ['o código está incompleto, foi colado pela metade ou tem um campo repetido: copie de novo do aplicativo do banco'];
  if (campos.get('00') !== '01') erros.push('não começa como um código Pix (deveria começar com 000201)');
  const conta = lerCampos(campos.get('26') ?? '');
  if (!conta || conta.get('00')?.toLowerCase() !== 'br.gov.bcb.pix') erros.push('não tem a identificação do Pix (br.gov.bcb.pix)');
  else if (!conta.get('01')) erros.push('não tem a chave Pix');
  else if (!chaveValida(conta.get('01')!)) erros.push(`a chave Pix "${conta.get('01')}" não é um CNPJ, CPF, telefone, e-mail ou chave aleatória válido`);
  if (campos.get('53') !== '986') erros.push('a moeda não é o real');
  if (campos.get('58') !== 'BR') erros.push('o país não é o Brasil');
  if (!campos.get('59')) erros.push('falta o nome de quem recebe');
  if (!campos.get('60')) erros.push('falta a cidade de quem recebe');
  const crc = campos.get('63');
  if (!crc || !codigo.endsWith(`6304${crc}`)) erros.push('falta o dígito verificador no fim do código');
  else if (crcPix(codigo.slice(0, -4)) !== crc.toUpperCase()) erros.push('o dígito verificador não confere: algum caractere foi alterado ou digitado errado');
  return erros;
}

/** Confere se o código paga para a ImpulsoGov (chave e nome do recebedor em src/lib/oficial.ts).
 *  Um código Pix de outra conta é válido para o banco: só esta conferência impede a troca. */
export function errosRecebedorPix(codigo: string): string[] {
  const campos = lerCampos(codigo);
  const conta = lerCampos(campos?.get('26') ?? '');
  const erros: string[] = [];
  if (conta?.get('01') !== PIX_OFICIAL.chave) erros.push('a chave Pix não é a da ImpulsoGov');
  if (campos?.get('59') !== PIX_OFICIAL.nome) erros.push('o nome de quem recebe não é o da ImpulsoGov');
  // A conta fica só no campo 26, com identificação (00), chave (01) e descrição (02). Outra conta (campos 02 a 51)
  // ou um endereço de cobrança (subcampo 25, Pix dinâmico) faria o banco pagar a quem a chave não mostra.
  const outraConta = [...(campos?.keys() ?? [])].some((id) => id >= '02' && id <= '51' && id !== '26');
  const subcampoEstranho = [...(conta?.keys() ?? [])].some((id) => !['00', '01', '02'].includes(id));
  if (outraConta || subcampoEstranho) erros.push('o código traz outra conta ou um endereço de cobrança além da chave da ImpulsoGov');
  return erros.map((e) => `${e}. Trocar a conta que recebe as doações pede revisão dos mantenedores (src/lib/oficial.ts)`);
}

/** QR code do código Pix, como SVG que ocupa 100% do espaço onde for colocado. */
export function qrPixSvg(codigo: string, descricao: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(codigo, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  let caminho = '';
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (qr.isDark(l, c)) caminho += `M${c} ${l}h1v1h-1z`;
  const rotulo = descricao.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="${rotulo}"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${caminho}"/></svg>`;
}
