/* Marcações de texto (src/lib/texto.ts). O resultado de formatar() entra no HTML sem escape (set:html),
 * então estes testes garantem que nenhum texto do conteúdo vira tag ou script.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatar, textoSimples } from '../src/lib/texto.ts';

test('negrito, cor e texto vazio', () => {
  assert.equal(formatar('um **dois** três'), 'um <b>dois</b> três');
  assert.equal(formatar('[azul]oi[/azul] e [azul-claro]tchau[/azul-claro]'), '<span class="destaque-azul">oi</span> e <span class="destaque-azul-claro">tchau</span>');
  assert.equal(formatar(''), '');
  assert.equal(formatar(null), '');
  assert.equal(formatar('linha\n'), 'linha');
});

test('HTML do conteúdo nunca vira tag', () => {
  const perigosos = [
    '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '**<b onclick="x">**', '[azul]<svg onload=x>[/azul]',
    '"><script>', "'onmouseover='x", '&lt;script&gt;', '[azul" onclick="x]a[/azul" onclick="x]', '</b><iframe src="//x">',
  ];
  for (const texto of perigosos) {
    const html = formatar(texto);
    const tags = [...html.matchAll(/<[^>]*>/g)].map((m) => m[0]);
    for (const tag of tags) assert.match(tag, /^<\/?b>$|^<span class="destaque-(azul|verde|laranja|azul-claro)">$|^<\/span>$/, `${texto} → ${html}`);
    assert.doesNotMatch(html, /"[^<>]*\son\w+=/, `${texto} → ${html}`);
  }
  assert.equal(formatar('a < b & c > "d"'), 'a &lt; b &amp; c &gt; &quot;d&quot;');
});

test('cor desconhecida e marcação sem fechar ficam como texto', () => {
  assert.equal(formatar('[rosa]x[/rosa]'), '[rosa]x[/rosa]');
  assert.equal(formatar('[azul]x[/verde]'), '[azul]x[/verde]');
  assert.equal(formatar('**sem fim'), '**sem fim');
});

test('textoSimples tira as marcações e as quebras de linha', () => {
  assert.equal(textoSimples('um **dois**\n[verde]três[/verde]'), 'um dois três');
  assert.equal(textoSimples(undefined), '');
});
