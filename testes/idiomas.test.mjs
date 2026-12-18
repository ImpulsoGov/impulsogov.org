/* Endereços das páginas e links do conteúdo (src/lib/idiomas.ts) e destinos oficiais (src/lib/oficial.ts).
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atributosLinkExterno, link, resolverLink, PAGINAS, IDIOMAS } from '../src/lib/idiomas.ts';
import { erroDestino, WHATSAPP_OFICIAL } from '../src/lib/oficial.ts';

test('link: português na raiz, inglês em /en/, sempre com barra no fim', () => {
  assert.equal(link('pt', 'home'), '/');
  assert.equal(link('en', 'home'), '/en/');
  assert.equal(link('pt', 'apoie', 'doacao'), '/apoie/#doacao');
  for (const idioma of IDIOMAS) for (const pagina of Object.keys(PAGINAS)) assert.match(link(idioma, pagina), /\/$/);
});

test('resolverLink: pagina:, âncora, endereço completo e pendente', () => {
  assert.equal(resolverLink('en', 'pagina:apoie#doacao'), link('en', 'apoie', 'doacao'));
  assert.equal(resolverLink('pt', '#contato'), '#contato');
  assert.equal(resolverLink('pt', 'mailto:contato@impulsogov.org'), 'mailto:contato@impulsogov.org');
  assert.equal(resolverLink('pt', '/documentos/estatuto-impulsogov.pdf'), '/documentos/estatuto-impulsogov.pdf');
  assert.equal(resolverLink('pt', ''), undefined);
  assert.equal(resolverLink('pt', null), undefined);
  assert.throws(() => resolverLink('pt', 'pagina:nao-existe'), /Página desconhecida/);
});

test('resolverLink recusa endereços que executam código', () => {
  for (const destino of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<script>', 'vbscript:x']) {
    assert.throws(() => resolverLink('pt', destino), /não permitido/, destino);
  }
});

test('resolverLink só aceita as formas conhecidas: o resto para o build', () => {
  for (const destino of [
    '//exemplo.com/../apoie/', '/\\exemplo.com/apoie/', '\\exemplo.com', '/\t/exemplo.com', 'sms:+5511999999999', 'whatsapp://send?phone=5511999999999',
    'HTTPS://www.linkedin.com/x', 'http://www.linkedin.com/x', 'https://exemplo.com/doe', 'apoie/', 'www.exemplo.com', 'mailto:contato@gmail.com',
  ]) {
    assert.throws(() => resolverLink('pt', destino), /não permitido/, JSON.stringify(destino));
  }
  for (const destino of ['#', '/apoie/#doacao', '/documentos/a.pdf?v=2', 'https://www.linkedin.com/company/impulsogov/', `tel:+${WHATSAPP_OFICIAL}`]) {
    assert.equal(resolverLink('pt', destino), destino);
  }
});

test('nova aba: só sites externos e PDFs, sempre com rel=noopener', () => {
  assert.deepEqual(atributosLinkExterno('https://www.linkedin.com/x'), { target: '_blank', rel: 'noopener' });
  assert.deepEqual(atributosLinkExterno('/documentos/a.pdf'), { target: '_blank', rel: 'noopener' });
  assert.deepEqual(atributosLinkExterno('/apoie/'), {});
  assert.deepEqual(atributosLinkExterno('mailto:contato@impulsogov.org'), {});
  assert.deepEqual(atributosLinkExterno(undefined), {});
});

test('destinos oficiais: aceita os sites da lista, o domínio da casa, o e-mail e o WhatsApp oficiais', () => {
  for (const ok of [
    'https://www.linkedin.com/in/alguem/', 'https://youtu.be/abc', 'https://portal.impulsogov.org/', 'https://impulsogov.org/x',
    'mailto:contato@impulsogov.org', 'mailto:Imprensa@impulsogov.org?subject=Oi', `https://api.whatsapp.com/send/?phone=${WHATSAPP_OFICIAL}&text=oi`,
    `https://wa.me/${WHATSAPP_OFICIAL}`, 'pagina:apoie', '#contato', '/documentos/a.pdf', 'Um texto qualquer com https://exemplo.com no meio',
  ]) {
    assert.equal(erroDestino(ok), null, ok);
  }
});

test('destinos oficiais: recusa site parecido, outro WhatsApp, e-mail de fora e http', () => {
  for (const ruim of [
    'https://www.linkedin.com.exemplo.com/x', 'https://impulsogov.org.exemplo.com/', 'https://xn--impulsogv-p8a.org/', 'https://exemplo.com/doe',
    'https://api.whatsapp.com/send/?phone=5511999999999', 'https://wa.me/5511999999999', 'https://api.whatsapp.com/send/',
    'mailto:contato@gmail.com', 'mailto:contato@impulsogov.org.exemplo.com', 'http://www.linkedin.com/x', 'https://usuario:senha@www.linkedin.com/',
    'tel:+5511999999999', 'https://storage.googleapis.com/outro-bucket/arquivo.pdf',
  ]) {
    assert.notEqual(erroDestino(ruim), null, ruim);
  }
});

test('destinos oficiais: recusa endereço que passa por interno ou oficial e leva para fora', () => {
  for (const ruim of [
    // parece caminho do site, mas o navegador abre outro site
    '//exemplo.com/../apoie/', '/\\exemplo.com/apoie/', '\\exemplo.com/apoie/', ' //exemplo.com', '/\t/exemplo.com', '/\n/exemplo.com',
    // e-mail da casa com cópia para fora
    'mailto:alguem@exemplo.com,contato@impulsogov.org', 'mailto:contato@impulsogov.org,alguem@exemplo.com', 'mailto:contato@impulsogov.org%2Calguem@exemplo.com',
    'mailto:contato@impulsogov.org?cc=alguem@exemplo.com', 'mailto:contato@impulsogov.org?subject=Oi&BCC=alguem@exemplo.com', 'mailto:contato@impulsogov.org?to=alguem@exemplo.com',
    // WhatsApp com o número oficial num lugar e outro número no lugar que vale
    `https://api.whatsapp.com/send/?phone=5511999999999&phone=${WHATSAPP_OFICIAL}`, `https://api.whatsapp.com/send/?phone=${WHATSAPP_OFICIAL}&phone=5511999999999`,
    `https://wa.me/5511999999999?phone=${WHATSAPP_OFICIAL}`, `https://wa.me/message/${WHATSAPP_OFICIAL}`, `https://api.whatsapp.com/outra/?phone=${WHATSAPP_OFICIAL}`,
    // site da lista usado só para redirecionar
    'https://www.youtube.com/redirect?q=https://exemplo.com', 'https://www.linkedin.com/redir/redirect?url=https://exemplo.com', 'https://www.linkedin.com/safety/go?url=https://exemplo.com',
  ]) {
    assert.notEqual(erroDestino(ruim), null, JSON.stringify(ruim));
  }
  for (const ok of [`https://wa.me/+${WHATSAPP_OFICIAL}/`, `https://api.whatsapp.com/send?phone=%2B${WHATSAPP_OFICIAL}`, 'mailto:contato@impulsogov.org?subject=Oi&body=Texto', 'https://www.youtube.com/watch?v=abc']) {
    assert.equal(erroDestino(ok), null, ok);
  }
});
