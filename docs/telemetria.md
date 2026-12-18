# Telemetria (Mixpanel)

O site em produção conta visitas e cliques, mede a velocidade das páginas e registra erros de script com o [Mixpanel](https://mixpanel.com), sem guardar nada no navegador de quem visita e sem dado pessoal. Este guia explica como funciona, a decisão de privacidade, os eventos e como configurar.

## Como funciona

| Arquivo | Papel |
|---|---|
| `src/lib/telemetria.ts` | Regras sem navegador: quando liga, configuração do SDK, limpeza da URL, lista de propriedades permitidas e catálogo tipado de eventos. Coberto por `testes/telemetria.test.mjs`. |
| `src/lib/telemetria-navegador.ts` | Parte que roda no navegador. **Único arquivo que importa o SDK** (`mixpanel-browser`); o teste reprova import em qualquer outro lugar. |
| `src/lib/medidas.ts` | Contas das medidas de velocidade (LCP, CLS, INP, TTFB) e o evento de erro de script, sem navegador. Coberto por `testes/medidas.test.mjs`. |
| `src/lib/medidas-navegador.ts` | Observa o navegador para as medidas e os erros. Só é chamado por `telemetria-navegador.ts`. |
| `src/components/comum/Telemetria.astro` | Leva o token e o script para a página. Só entra no HTML quando a telemetria está ligada. |
| `src/layouts/Base.astro` | Decide, no build, se a página leva o componente. |

- **Só em produção:** a página só recebe a telemetria quando o build roda na Vercel em produção (`VERCEL_ENV=production`) **e** a variável `PUBLIC_MIXPANEL_TOKEN` existe. Prévias de PR, builds locais e o CI não enviam nada, e o HTML deles não tem token nem script (`testes-site/site.test.mjs` confere).
- **Sem atrasar a página:** o SDK é a versão "core" do `mixpanel-browser` (sem gravação de sessão), empacotada pelo build em `/_astro/` e baixada só depois que a página termina de carregar, quando o navegador fica ocioso. São cerca de 45 KB comprimidos (gzip), num arquivo à parte, com cache longo. Até o SDK chegar, os eventos esperam numa fila em memória.
- **Nada de terceiros no HTML:** nenhum `<script src>` aponta para fora do site; o teste "sem recursos de terceiros" continua valendo. O SDK core nunca baixa módulos extras da CDN do Mixpanel.
- **Um listener só:** um único `click` na página inteira. Os componentes marcam o elemento com `data-evento` (e `data-evento-*` para as propriedades); e-mail, WhatsApp, PDF, link externo e vídeo são deduzidos do próprio link.
- **Envio:** cada evento sai na hora por `navigator.sendBeacon`, que chega mesmo quando o clique leva para outra página.
- **Velocidade das páginas:** o navegador de quem visita mede o LCP (quando o maior elemento da primeira tela aparece), o CLS (quanto a página "pula" enquanto carrega), o INP (demora para responder a um clique ou toque) e o TTFB (tempo até o primeiro byte). O resultado sai num evento só, quando a página sai da tela (troca de aba, fechamento ou navegação). São as mesmas medidas do Lighthouse, mas de visitas reais, em vez de uma máquina de teste.
- **Erros de script:** erro num script do próprio site, ou promessa rejeitada sem tratamento, vira um evento, com no máximo três por página aberta.
- **"Não rastrear":** com Do Not Track ou Global Privacy Control ligados no navegador, o SDK nem é baixado. O SDK também respeita o Do Not Track (`ignore_dnt: false`).

O build sempre gera o arquivo do SDK em `/_astro/`, com ou sem a variável. Sem a telemetria ligada, nenhuma página aponta para ele.

## Decisão de privacidade

O site é aberto a qualquer pessoa e não tem banner de consentimento. Por isso a telemetria **não guarda nada no navegador** e **não envia dado pessoal**:

- **Sem cookie, localStorage ou sessionStorage.** Persistência desligada (`disable_persistence`), envio sem fila em lote (`batch_requests: false`, porque a fila grava no localStorage) e opt-out lido do cookie (`opt_out_tracking_persistence_type: 'cookie'`, porque o modo localStorage testa o storage gravando uma chave). Ao iniciar, o SDK só **apaga** eventuais dados antigos do Mixpanel; não grava nada. Conferido num navegador real, com todas as escritas em cookie e storage registradas.
- **Sem IP** (`ip: false`): o Mixpanel não guarda o IP nem calcula a localização.
- **Sem identificar a pessoa:** sem `identify`, sem `people.*`, sem super properties. O identificador do SDK é gerado a cada página aberta e some quando ela fecha.
- **Sem captura automática:** autocapture, page view automático, gravação de sessão, heatmaps, feature flags e configurações remotas desligados.
- **URL limpa:** a URL enviada (`$current_url`) vai sem query string e sem fragmento; só os parâmetros `utm_*` ficam. Na página 404, vai o endereço da 404, nunca o que a pessoa digitou.
- **Lista de permissão:** um filtro (`on_track`) descarta, logo antes do envio, toda propriedade fora de `PROPRIEDADES_PERMITIDAS`. Saem: sistema, navegador, tamanho da tela, URL limpa, domínio de origem (`$referring_domain`), `utm_*` e as propriedades do catálogo. Não saem: referência completa, palavra de busca, IDs de clique de anúncio (`gclid`, `fbclid`...).
- **Eventos sem dado pessoal:** e-mail e WhatsApp viram só o canal; link externo vira só o domínio; PDF vira o nome do arquivo, que é público.
- **Medidas e erros sem conteúdo da página:** as medidas de velocidade são só números. Do erro de script saem a classe do erro (ex.: `TypeError`), o arquivo do site e a linha; **a mensagem e a pilha do erro nunca saem**, porque podem trazer um valor que estava na página. Erro vindo de extensão do navegador ou de outro site é descartado.

**Consequência aceita:** o Mixpanel não distingue visitantes. Cada página aberta conta como uma "pessoa" nova; não há contagem de visitantes únicos nem de quem volta. Os relatórios devem usar **total de eventos**, não usuários únicos.

Qualquer mudança que grave algo no navegador, envie o IP ou identifique a pessoa muda essa decisão e exige banner de consentimento e política de privacidade.

## Catálogo de eventos

Nomes em `snake_case`, verbo no passado. Todo evento leva também os `utm_*` da URL, quando houver. O catálogo tipado está em `src/lib/telemetria.ts` (`EventoTelemetria`); o teste reprova evento que não esteja nesta tabela.

| Evento | Propriedades | Quando |
|---|---|---|
| `page_viewed` | `page` (chave da página em `PAGINAS` ou `404`), `language` (`pt` ou `en`) | Toda página aberta. |
| `cta_clicked` | `label` (texto do botão), `destination` (caminho interno, `mailto` ou domínio externo) | Clique em qualquer botão do site (componente `Botao`): "Apoie", "Seja um apoiador", "Doe agora" etc. |
| `contact_clicked` | `channel`: `email`, `whatsapp` ou `menu` | Link de e-mail, link de WhatsApp ou item "Contato" do menu. |
| `pix_copied` | (nenhuma) | Clique em "Copiar código Pix" (Apoie). |
| `document_downloaded` | `file` (nome do PDF) | Clique em link para PDF. |
| `external_link_clicked` | `domain` | Clique em link para outro site (exceto vídeo, e-mail e WhatsApp). |
| `video_opened` | `video` (ID do vídeo no YouTube) | Clique na capa de um vídeo que abre na página. |
| `language_switched` | `from`, `to` | Troca de idioma pelo seletor do cabeçalho. |
| `web_vitals_measured` | `page`, `language`, `lcp`, `inp` e `ttfb` (milissegundos), `cls` (sem unidade). Medida que o navegador não oferece fica de fora; `inp` só existe se a pessoa clicou, tocou ou digitou. | Uma vez por página aberta, quando ela sai da tela. |
| `script_failed` | `page`, `kind` (`error` ou `promise`), `error` (classe do erro), `file` (caminho do script no site; vazio em `promise`), `line` | Erro num script do site ou promessa rejeitada sem tratamento. No máximo três por página aberta. |

**Como ler as medidas:** o Google considera boa a página com LCP até 2.500 ms, INP até 200 ms e CLS até 0,1, olhando o percentil 75 das visitas (não a média). Quem fecha a página antes de o SDK chegar (primeiros segundos) não entra na conta, e o Safari não mede o CLS. Os valores seguem as definições de [web.dev/vitals](https://web.dev/articles/vitals), calculados em `src/lib/medidas.ts`, sem a biblioteca `web-vitals`: casos raros que ela trata (página restaurada do cache de voltar/avançar, página pré-carregada) não são tratados aqui.

Um mesmo clique pode gerar dois eventos: botão que aponta para PDF gera `cta_clicked` e `document_downloaded`; botão de WhatsApp gera `cta_clicked` e `contact_clicked`.

### Como adicionar um evento

1. Acrescente o evento ao tipo `EventoTelemetria` e a `NOMES_EVENTOS` em `src/lib/telemetria.ts`, e as propriedades novas a `PROPRIEDADES_DOS_EVENTOS` (sem isso o filtro as descarta).
2. Se for um clique, marque o elemento com `data-evento="<nome>"` e trate o nome em `eventosDoClique` (com teste em `testes/telemetria.test.mjs`).
3. Documente na tabela acima. Nenhuma propriedade pode levar dado pessoal nem texto digitado pela pessoa.

## Configuração na Vercel

1. No Mixpanel, abra o projeto **impulsogov.org** → Settings → Overview e copie o **Project Token**. Use só o token: o site não precisa nem deve receber API secret, service account ou qualquer outra credencial.
2. Na Vercel, no projeto do site: Settings → Environment Variables → Add:
   - **Name:** `PUBLIC_MIXPANEL_TOKEN`
   - **Value:** o token do passo 1
   - **Environments:** só **Production**.
3. Faça um novo deploy de produção (a variável entra no build; o deploy que já está no ar não muda).
4. Confira: abra o site em produção, veja no código-fonte da página o `data-telemetria` e, no Mixpanel, os eventos chegando em Events (alguns segundos). No DevTools → Application, Cookies, Local Storage e Session Storage do site continuam vazios.

O token não é segredo (ele vai para o navegador de quem visita), mas fica fora do repositório para que prévias, forks e builds locais não enviem nada ao projeto de produção. Para desligar a telemetria, apague a variável e faça um novo deploy.

**Região do projeto:** o site envia para `https://api-js.mixpanel.com` (região dos EUA, padrão do Mixpanel). Se o projeto for da região da UE ou da Índia, troque `API_MIXPANEL` em `src/lib/telemetria.ts` (`https://api-eu.mixpanel.com` ou `https://api-in.mixpanel.com`) e a origem em `ORIGENS_EXTERNAS.envio` (`src/csp.ts`).

**Content-Security-Policy:** `src/csp.ts` já libera `connect-src https://api-js.mixpanel.com` (o `sendBeacon` segue o `connect-src`). O script vem do próprio site (`script-src 'self'`).
