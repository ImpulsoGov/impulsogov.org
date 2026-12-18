/* Leitura de PDF para os testes de segurança, sem biblioteca.
 * A partir do PDF 1.5, os objetos do arquivo (inclusive ações como /JavaScript e /Launch) podem ficar dentro de
 * "object streams" (/Type /ObjStm), comprimidos: procurar esses nomes só nos bytes do arquivo não os encontra. */
import { inflateSync } from 'node:zlib';

/** Texto do PDF para procurar nomes de objetos: os bytes do arquivo mais o conteúdo de cada object stream,
 *  descomprimido. Devolve também quantos object streams não puderam ser lidos (filtro desconhecido ou dano). */
export function textoDoPdf(buffer) {
  const bytes = buffer.toString('latin1');
  const partes = [bytes];
  let ilegiveis = 0;
  const marcador = /\/Type\s*\/ObjStm\b/g;
  for (let m = marcador.exec(bytes); m; m = marcador.exec(bytes)) {
    // O dicionário do objeto termina em ">>" e o conteúdo vem logo depois de "stream" e uma quebra de linha.
    const inicio = /stream\r?\n/g;
    inicio.lastIndex = m.index;
    const s = inicio.exec(bytes);
    const fim = s ? bytes.indexOf('endstream', inicio.lastIndex) : -1;
    if (!s || fim < 0 || s.index - m.index > 2000) { ilegiveis++; continue; }
    try {
      partes.push(inflateSync(buffer.subarray(inicio.lastIndex, fim)).toString('latin1'));
    } catch {
      ilegiveis++;
    }
  }
  return { texto: partes.join('\n'), ilegiveis };
}

/** PDF protegido por senha ou com restrições: o conteúdo fica cifrado e não dá para conferir. */
export const pdfCifrado = (buffer) => /\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(buffer.toString('latin1'));
