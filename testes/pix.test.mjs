/* Validador do código Pix (src/lib/pix.ts): aceita códigos válidos e recusa os quebrados.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crcPix, errosPix, qrPixSvg } from '../src/lib/pix.ts';

// Monta um código Pix estático com CRC correto, a partir da chave e do nome.
const montar = (chave, nome = 'IMPULSOGOV') => {
  const campo = (id, v) => `${id}${String(v.length).padStart(2, '0')}${v}`;
  const corpo = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave)) + campo('52', '0000') +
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

test('recusa texto que não é Pix', () => {
  assert.ok(errosPix('https://impulsogov.org').length > 0);
  assert.ok(errosPix('').length > 0);
});

test('QR code: SVG quadrado, com descrição acessível e sem caracteres que quebrem o HTML', () => {
  const svg = qrPixSvg(VALIDO, 'QR code do Pix da "ImpulsoGov" <doação>');
  assert.match(svg, /^<svg [^>]*viewBox="0 0 (\d+) \1"/);
  assert.match(svg, /role="img" aria-label="QR code do Pix da &#34;ImpulsoGov&#34; &#60;doação&#62;"/);
});
