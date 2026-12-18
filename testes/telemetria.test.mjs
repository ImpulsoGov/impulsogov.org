/* Telemetria (Mixpanel): quando liga, o que fica no navegador e o que sai em cada evento.
 * Decisão de privacidade em docs/telemetria.md. Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho, listar, rel } from './util.mjs';
import {
  CONFIG_MIXPANEL,
  NOMES_EVENTOS,
  PROPRIEDADES_PERMITIDAS,
  eventosDoClique,
  filtrarPropriedades,
  limparUrl,
  tokenTelemetria,
  utms,
} from '../src/lib/telemetria.ts';

const ORIGEM = 'https://www.impulsogov.org';

test('só liga em produção na Vercel e com a variável PUBLIC_MIXPANEL_TOKEN', () => {
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: 'abc123', VERCEL_ENV: 'production' }), 'abc123');
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: ' abc123 ', VERCEL_ENV: 'production' }), 'abc123');
  // Prévia de PR, ambiente de desenvolvimento, build local e CI: nada.
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: 'abc123', VERCEL_ENV: 'preview' }), undefined);
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: 'abc123', VERCEL_ENV: 'development' }), undefined);
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: 'abc123' }), undefined);
  // Sem a variável (ou com valor estranho), o site funciona sem telemetria.
  assert.equal(tokenTelemetria({ VERCEL_ENV: 'production' }), undefined);
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: '', VERCEL_ENV: 'production' }), undefined);
  assert.equal(tokenTelemetria({ PUBLIC_MIXPANEL_TOKEN: '"><script>', VERCEL_ENV: 'production' }), undefined);
});

test('configuração do SDK: nada gravado no navegador, sem IP, sem captura automática', () => {
  assert.equal(CONFIG_MIXPANEL.disable_persistence, true, 'sem cookie e sem localStorage');
  assert.equal(CONFIG_MIXPANEL.disable_cookie, true);
  assert.equal(CONFIG_MIXPANEL.batch_requests, false, 'a fila de envio em lote grava no localStorage');
  assert.equal(CONFIG_MIXPANEL.opt_out_tracking_persistence_type, 'cookie', 'com localStorage o SDK testa o storage gravando uma chave');
  assert.equal(CONFIG_MIXPANEL.ip, false, 'sem IP');
  assert.equal(CONFIG_MIXPANEL.ignore_dnt, false, 'respeita o "não rastrear"');
  assert.equal(CONFIG_MIXPANEL.autocapture, false);
  assert.equal(CONFIG_MIXPANEL.track_pageview, false);
  assert.equal(CONFIG_MIXPANEL.record_sessions_percent, 0, 'sem gravação de sessão');
  assert.equal(CONFIG_MIXPANEL.record_heatmap_data, false, 'sem heatmap');
  assert.equal(CONFIG_MIXPANEL.flags, false);
  assert.equal(CONFIG_MIXPANEL.remote_settings_mode, 'disabled');
  assert.equal(CONFIG_MIXPANEL.track_marketing, false, 'sem gclid/fbclid; o UTM vai pela lista de permissão');
  assert.equal(CONFIG_MIXPANEL.skip_first_touch_marketing, true);
  assert.equal(CONFIG_MIXPANEL.save_referrer, false);
  assert.equal(CONFIG_MIXPANEL.store_google, false);
  assert.match(CONFIG_MIXPANEL.api_host, /^https:\/\/api(-js|-eu|-in)?\.mixpanel\.com$/);
});

test('URL enviada: sem query string nem fragmento, mantendo só utm_*', () => {
  assert.equal(limparUrl('https://www.impulsogov.org/apoie/'), 'https://www.impulsogov.org/apoie/');
  assert.equal(limparUrl('https://www.impulsogov.org/apoie/?email=pessoa%40exemplo.com#doacao'), 'https://www.impulsogov.org/apoie/');
  assert.equal(
    limparUrl('https://www.impulsogov.org/?nome=Maria&utm_source=newsletter&gclid=abc&utm_campaign=natal#topo'),
    'https://www.impulsogov.org/?utm_source=newsletter&utm_campaign=natal',
  );
  assert.equal(limparUrl('https://usuario:senha@www.impulsogov.org/x/'), 'https://www.impulsogov.org/x/');
  assert.equal(limparUrl('javascript:alert(1)'), '');
  assert.equal(limparUrl('não é url'), '');
  assert.deepEqual(utms('https://www.impulsogov.org/?utm_medium=email&cpf=123&utm_term='), { utm_medium: 'email' });
});

test('propriedades: só as da lista de permissão saem, e a URL vai limpa', () => {
  const urlLimpa = 'https://www.impulsogov.org/apoie/';
  const saida = filtrarPropriedades(
    {
      token: 't', distinct_id: '$device:x', $current_url: 'https://www.impulsogov.org/apoie/?email=a%40b.com',
      $referrer: 'https://busca.exemplo/?q=nome+da+pessoa', $initial_referrer: 'x', mp_keyword: 'nome da pessoa',
      gclid: 'abc', $email: 'a@b.com', utm_source: 'newsletter', page: 'apoie', language: 'pt',
    },
    urlLimpa,
  );
  assert.deepEqual(Object.keys(saida).sort(), ['$current_url', 'distinct_id', 'language', 'page', 'token', 'utm_source']);
  assert.equal(saida.$current_url, urlLimpa);
  for (const proibida of ['$referrer', '$initial_referrer', 'mp_keyword', 'gclid', '$email', '$ip', '$user_id', '$name']) {
    assert.ok(!PROPRIEDADES_PERMITIDAS.has(proibida), `${proibida} não pode estar na lista de permissão`);
  }
});

test('cliques: cada link gera o evento certo, sem dado pessoal', () => {
  const clique = (href, dados = {}, youtube = false) => eventosDoClique({ href, origem: ORIGEM, dados, youtube });
  assert.deepEqual(clique(`${ORIGEM}/apoie/`, { evento: 'cta_clicked', eventoRotulo: '  Seja um   apoiador ' }), [
    { nome: 'cta_clicked', propriedades: { label: 'Seja um apoiador', destination: '/apoie/' } },
  ]);
  assert.deepEqual(clique(`${ORIGEM}/apoie/?ref=x#doacao`, { evento: 'cta_clicked', eventoRotulo: 'Doe' })[0].propriedades.destination, '/apoie/');
  // E-mail e WhatsApp: só o canal, nunca o endereço nem o texto da mensagem.
  assert.deepEqual(clique('mailto:contato@impulsogov.org?subject=Oi'), [{ nome: 'contact_clicked', propriedades: { channel: 'email' } }]);
  assert.deepEqual(clique('https://api.whatsapp.com/send?phone=5500000000000&text=Ol%C3%A1'), [
    { nome: 'contact_clicked', propriedades: { channel: 'whatsapp' } },
  ]);
  assert.deepEqual(clique(`${ORIGEM}/#contato`, { evento: 'contact_clicked', eventoCanal: 'menu' }), [
    { nome: 'contact_clicked', propriedades: { channel: 'menu' } },
  ]);
  // PDF: o nome do arquivo (público). Botão que aponta para PDF conta como CTA e como download.
  assert.deepEqual(clique(`${ORIGEM}/documentos/relatorio-anual-2025-pt.pdf`), [
    { nome: 'document_downloaded', propriedades: { file: 'relatorio-anual-2025-pt.pdf' } },
  ]);
  assert.deepEqual(
    clique(`${ORIGEM}/documentos/a.pdf`, { evento: 'cta_clicked', eventoRotulo: 'Acessar' }).map((e) => e.nome),
    ['cta_clicked', 'document_downloaded'],
  );
  // Link externo: só o domínio.
  assert.deepEqual(clique('https://www.linkedin.com/company/x/?trk=abc'), [
    { nome: 'external_link_clicked', propriedades: { domain: 'www.linkedin.com' } },
  ]);
  // Vídeo do YouTube que abre na página: o ID do vídeo (público), não conta como link externo.
  assert.deepEqual(clique('https://www.youtube.com/watch?v=MqifuDyQZ4E', {}, true), [
    { nome: 'video_opened', propriedades: { video: 'MqifuDyQZ4E' } },
  ]);
  assert.deepEqual(clique(`${ORIGEM}/en/apoie/`, { evento: 'language_switched', eventoDe: 'pt', eventoPara: 'en' }), [
    { nome: 'language_switched', propriedades: { from: 'pt', to: 'en' } },
  ]);
  assert.deepEqual(clique('', { evento: 'pix_copied' }), [{ nome: 'pix_copied', propriedades: {} }]);
  // Link interno comum e evento desconhecido: nada.
  assert.deepEqual(clique(`${ORIGEM}/sobre-nos/`), []);
  assert.deepEqual(clique('', { evento: 'qualquer_coisa' }), []);
  assert.deepEqual(clique('javascript:void(0)'), []);
});

test('catálogo: nomes em snake_case no passado e todos documentados em docs/telemetria.md', () => {
  const doc = readFileSync(caminho('docs/telemetria.md'), 'utf8');
  for (const nome of NOMES_EVENTOS) {
    assert.match(nome, /^[a-z]+(_[a-z]+)*_(viewed|clicked|copied|downloaded|opened|switched|measured|failed)$/, `${nome}: snake_case, verbo no passado`);
    assert.ok(doc.includes(`\`${nome}\``), `${nome} não está documentado em docs/telemetria.md`);
  }
});

test('só o módulo de telemetria importa o SDK do Mixpanel', () => {
  const importam = listar(caminho('src'), (a) => /\.(ts|astro|mjs|js)$/.test(a))
    .filter((a) => /from\s+['"]mixpanel-browser|import\(\s*['"]mixpanel-browser/.test(readFileSync(a, 'utf8')))
    .map(rel);
  assert.deepEqual(importam, ['src/lib/telemetria-navegador.ts']);
});

test('nenhum código do site grava cookie, localStorage ou sessionStorage', () => {
  const ruins = listar(caminho('src'), (a) => /\.(ts|astro|mjs|js)$/.test(a))
    .filter((a) => /document\.cookie\s*=|localStorage|sessionStorage/.test(readFileSync(a, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')))
    .map(rel);
  assert.deepEqual(ruins, []);
});
