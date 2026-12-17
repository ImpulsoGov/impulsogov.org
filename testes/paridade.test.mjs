/* Português e inglês com a mesma estrutura: mesmas chaves e listas do mesmo tamanho em cada página.
 * Uma foto a mais no time em português sem o par em inglês, por exemplo, quebra o teste.
 * Texto igual nos dois idiomas vira aviso (pode ser nome próprio, pode ser tradução esquecida). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conteudos, textos } from './util.mjs';

/** Chaves cujo valor muda de formato entre idiomas sem problema (ex.: link vazio num idioma). */
const LIVRES = new Set(['link', 'href', 'descricao', 'linkedin']);
/** Campos que existem num idioma só, de propósito. */
const SO_NUM_IDIOMA = new Set([
  'apoie.doacao.pix.nota', // "Pix só funciona com conta brasileira": só faz sentido para quem lê em inglês
  'apoie.doacao.pix.nota_email',
]);

function diferencas(pt, en, trilha) {
  if (Array.isArray(pt) || Array.isArray(en)) {
    if (!Array.isArray(pt) || !Array.isArray(en)) return [`${trilha}: lista num idioma e não no outro`];
    const lista = pt.length !== en.length ? [`${trilha}: ${pt.length} itens em pt, ${en.length} em en`] : [];
    return [...lista, ...pt.slice(0, en.length).flatMap((v, i) => diferencas(v, en[i], `${trilha}[${i}]`))];
  }
  const objeto = (v) => v !== null && typeof v === 'object';
  if (objeto(pt) || objeto(en)) {
    if (!objeto(pt) || !objeto(en)) return [`${trilha}: formato diferente entre pt e en`];
    const chaves = new Set([...Object.keys(pt), ...Object.keys(en)]);
    return [...chaves].flatMap((k) => {
      const aqui = `${trilha}.${k}`;
      if (SO_NUM_IDIOMA.has(aqui)) return [];
      if (!(k in pt)) return [`${aqui}: só existe em en`];
      if (!(k in en)) return [`${aqui}: só existe em pt`];
      return LIVRES.has(k) ? [] : diferencas(pt[k], en[k], aqui);
    });
  }
  return [];
}

const arquivos = conteudos();
const pares = arquivos.filter((c) => c.idioma === 'pt').map((pt) => [pt, arquivos.find((c) => c.idioma === 'en' && c.pagina === pt.pagina)]);

test('pt e en têm as mesmas chaves e listas do mesmo tamanho', () => {
  const problemas = pares.flatMap(([pt, en]) => (en ? diferencas(pt.dados, en.dados, pt.pagina).map((d) => `${d.replace(`${pt.pagina}.`, `${pt.pagina}.yaml → `)}`) : []));
  assert.deepEqual(problemas, [], 'Estrutura diferente entre src/content/pt e src/content/en');
});

test('aviso: textos longos idênticos em pt e en (tradução esquecida?)', (t) => {
  for (const [pt, en] of pares) {
    if (!en) continue;
    const ingles = new Map(textos(en.dados).map((x) => [x.trilha, x.valor]));
    for (const { trilha, valor, chave } of textos(pt.dados)) {
      if (LIVRES.has(chave) || chave === 'arquivo' || chave === 'foto' || chave === 'codigo') continue;
      if (valor.length >= 40 && ingles.get(trilha) === valor) t.diagnostic(`AVISO ${pt.pagina}.yaml → ${trilha}: mesmo texto nos dois idiomas`);
    }
  }
});
