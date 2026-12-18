/* Validador do código Pix (src/lib/pix.ts): aceita códigos válidos e recusa os quebrados.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crcPix, errosPix, errosRecebedorPix, qrPixSvg } from '../src/lib/pix.ts';
import { PIX_OFICIAL } from '../src/lib/oficial.ts';

const campo = (id, v) => `${id}${String(v.length).padStart(2, '0')}${v}`;
const pix = (chave) => campo('00', 'br.gov.bcb.pix') + campo('01', chave);
// Monta um código Pix estático com CRC correto, a partir da chave e do nome.
// "conta" é o conteúdo do campo 26 e "extra" são campos a mais, logo depois dele (para os testes de troca de conta).
const montar = (chave, nome = 'IMPULSOGOV', { conta = pix(chave), extra = '' } = {}) => {
  const corpo = campo('00', '01') + campo('26', conta) + extra + campo('52', '0000') +
    campo('53', '986') + campo('58', 'BR') + campo('59', nome) + campo('60', 'SAO PAULO') + campo('62', campo('05', 'DOACAOSITE')) + '6304';
  return corpo + crcPix(corpo);
};
const VALIDO = montar('37096367000160');

test('aceita códigos válidos (CNPJ, CPF, telefone, e-mail, chave aleatória)', () => {
  for (const chave of ['37096367000160', '52998224725', '+5511912345678', 'contato@impulsogov.org', '123e4567-e89b-12d3-a456-426614174000']) {
    assert.deepEqual(errosPix(montar(chave)), [], chave);
  }
});

test('o CRC calculado reproduz um código emitido pelo banco', () => {
  // Código Pix da ImpulsoGov em 12/2026, gerado pelo banco (CRC FF5B).
  assert.equal(VALIDO, '00020126360014br.gov.bcb.pix0114370963670001605204000053039865802BR5910IMPULSOGOV6009SAO PAULO62140510DOACAOSITE6304FF5B');
});

test('recusa código com um caractere trocado (dígito verificador)', () => {
  const trocado = VALIDO.replace('IMPULSOGOV', 'IMPULSOGOU');
  assert.match(errosPix(trocado).join(), /dígito verificador não confere/);
});

test('recusa código cortado pela metade', () => {
  assert.match(errosPix(VALIDO.slice(0, 40)).join(), /incompleto|dígito verificador/);
});

test('recusa chave Pix inválida (CNPJ e CPF com dígito errado)', () => {
  assert.match(errosPix(montar('37096367000161')).join(), /chave Pix/);
  assert.match(errosPix(montar('52998224724')).join(), /chave Pix/);
});

test('recebedor: aceita o código oficial e recusa outra chave ou outro nome', () => {
  assert.deepEqual(errosRecebedorPix(montar(PIX_OFICIAL.chave, PIX_OFICIAL.nome)), []);
  assert.match(errosRecebedorPix(montar('52998224725')).join(), /chave Pix não é a da ImpulsoGov/);
  assert.match(errosRecebedorPix(montar(PIX_OFICIAL.chave, 'OUTRO NOME')).join(), /nome de quem recebe/);
});

test('recebedor: recusa código com a chave oficial e mais uma conta escondida', () => {
  const OUTRA = '52998224725';
  const oficial = pix(PIX_OFICIAL.chave);
  const trocados = {
    'chave repetida, a outra primeiro': { conta: campo('00', 'br.gov.bcb.pix') + campo('01', OUTRA) + campo('01', PIX_OFICIAL.chave) },
    'chave repetida, a outra por último': { conta: oficial + campo('01', OUTRA) },
    'campo 26 repetido, o outro primeiro': { conta: pix(OUTRA), extra: campo('26', oficial) },
    'campo 26 repetido, o outro por último': { extra: campo('26', pix(OUTRA)) },
    'segunda conta no campo 27': { extra: campo('27', pix(OUTRA)) },
    'conta de outra rede no campo 04': { extra: campo('04', '5200000000000000') },
    'endereço de cobrança (Pix dinâmico)': { conta: oficial + campo('25', 'exemplo.com/pix/v2/abc') },
  };
  for (const [caso, opcoes] of Object.entries(trocados)) {
    const codigo = montar(PIX_OFICIAL.chave, PIX_OFICIAL.nome, opcoes);
    assert.notDeepEqual(errosRecebedorPix(codigo), [], caso);
  }
  // A descrição (subcampo 02) faz parte do Pix comum e continua aceita.
  assert.deepEqual(errosRecebedorPix(montar(PIX_OFICIAL.chave, PIX_OFICIAL.nome, { conta: oficial + campo('02', 'Doacao') })), []);
});

test('recusa código com campo repetido', () => {
  assert.match(errosPix(montar('37096367000160', 'IMPULSOGOV', { extra: campo('26', pix('52998224725')) })).join(), /campo repetido/);
});

test('recusa texto que não é Pix', () => {
  assert.ok(errosPix('https://impulsogov.org').length > 0);
  assert.ok(errosPix('').length > 0);
});

test('QR code: SVG quadrado, com descrição acessível e sem caracteres que quebrem o HTML', () => {
  const svg = qrPixSvg(VALIDO, 'QR code do Pix da "ImpulsoGov" <doação>');
  assert.match(svg, /^<svg [^>]*viewBox="0 0 (\d+) \1"/);
  assert.match(svg, /role="img" aria-label="QR code do Pix da &#34;ImpulsoGov&#34; &#60;doação&#62;"/);
});
