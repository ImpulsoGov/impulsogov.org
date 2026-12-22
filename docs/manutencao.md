# Manutenção

Guia para os mantenedores do repositório: dependências, proteção da `main`, merge automático, publicação, rollback e arquivos grandes. Para rodar o projeto, veja o [README](../README.md).

## Dependências

- **Versões exatas** no `package.json`, com `saveExact` no `pnpm-workspace.yaml`.
- **Travas de instalação** (`pnpm-workspace.yaml`): quarentena de 1 dia para versão nova (`minimumReleaseAge`), só pacotes do registry (`blockExoticSubdeps`), `trustPolicy: no-downgrade` e `engineStrict` (a instalação falha se o Node não for o do `engines`, do site ou de qualquer biblioteca). Para liberar uma exceção, use `minimumReleaseAgeExclude` ou `trustPolicyExclude`, com o motivo; não afrouxe a regra.
- **Atualizações:** chegam pelo Dependabot, agrupadas, com 7 dias de espera para versão nova. O TypeScript 7 está ignorado até o `@astrojs/check` aceitar essa versão (comentário no `dependabot.yml`).
- **Troca de versão de Node, pnpm ou TruffleHog:** mude `.tool-versions`, `package.json` (`engines`, `packageManager`) e os workflows juntos. O `pnpm versions:check` reprova se divergirem.
- **Exceção do Node:** o `engines.node` fica `24.x`, porque a Vercel só aceita a versão principal ali.
- **Limites de tamanho** (`testes/limites.mjs`): imagem 5 MB, vídeo 8 MB, PDF 15 MB por arquivo e 120 MB somando todos os PDFs.
- **Segurança dos PDFs** (`testes/seguranca.test.mjs`, `testes/pdf.mjs`): PDF com script, anexo embutido ou comando reprova. O teste lê também os objetos comprimidos do arquivo. PDF protegido (com senha ou restrição de edição) reprova, porque o conteúdo fica cifrado e o teste não consegue conferir. As exceções do acervo antigo estão nas listas `PDFS_PENDENTES` e `PDFS_PROTEGIDOS`: cada arquivo sai da lista quando for exportado de novo.

## Acesso e aprovação

- **Repositório público**, com secret scanning, push protection e alertas do Dependabot ligados.
- **PR só de colaboradores:** a opção fica em Settings → General → Pull requests. Quem é de fora sugere por issue.
- **Proteção da `main`** (ruleset "Proteção da main"):
  - só entra por PR, com 1 aprovação de code owner (`.github/CODEOWNERS`);
  - os checks "Testes e build", "TruffleHog", "Testes de navegador" e "Revisão de dependências" precisam estar verdes;
  - workflow de check obrigatório roda em todo PR, sem filtro `paths` no gatilho: check obrigatório que não roda deixa o PR esperando para sempre. Os dois últimos decidem num passo se o PR mexe no que eles conferem e, se não mexe, passam sem rodar (`testes/checks.test.mjs` confere);
  - commits na `main` precisam de assinatura verificada (o squash feito pelo GitHub já sai assinado);
  - força e exclusão da branch são bloqueadas.
- **Não desligue a proteção da `main`** para passar um PR. Toda mudança em `.github/`, `vercel.json`, `ferramentas/` e `src/lib/` deve ter revisão de outra pessoa. Se for inevitável, restaure a configuração exata logo depois e registre no PR.
- **Valores oficiais** (`src/lib/oficial.ts`): chave e nome do recebedor do Pix, número do WhatsApp, domínio dos e-mails e lista de sites para onde o conteúdo pode apontar. O build e os testes reprovam conteúdo que fuja deles. Mudar a conta do Pix ou apontar para um site novo é uma mudança neste arquivo, com revisão.
- **Quem edita o conteúdo** entra como colaborador externo, com permissão Write só neste repositório: `gh api -X PUT repos/ImpulsoGov/impulsogov.org/collaborators/<usuario> -f permission=push`.
- **Fluxo do Claude para conteúdo:** `CLAUDE.md` (edição de conteúdo), `.claude/rules/layout.md` (desenho das páginas), `.claude/tecnologia.md` (mudanças técnicas, lido só para quem tem permissão de manutenção no repositório, Maintain ou Admin), `.claude/commands/` e as permissões em `.claude/settings.json`. Nesse fluxo ficam bloqueados:
  - push na `main`, force push, rebase, merge e aprovação de PR;
  - `npm` e `npx` (o projeto usa só o pnpm).

  Esses bloqueios de comando valem para qualquer pessoa que abra o Claude na pasta do repositório, também para o time de tecnologia.

  Adicionar, atualizar ou remover biblioteca (`pnpm add`, `pnpm update`, `pnpm remove`) não é bloqueado: o Claude Code pede a confirmação da pessoa antes de cada comando (lista `ask`). Só o time de tecnologia pede isso ao Claude, porque `package.json` e `pnpm-lock.yaml` são arquivos técnicos. As travas de instalação do `pnpm-workspace.yaml` continuam valendo.

  **Quem é do time de tecnologia:** o Claude não pergunta nem confia no que a pessoa diz. Ele consulta o GitHub: a conta conectada tem permissão de manutenção neste repositório (Maintain ou Admin)? O comando é `gh api repos/ImpulsoGov/impulsogov.org --jq .permissions.maintain`. Para dar ou tirar esse papel, mude a permissão da pessoa no repositório; nenhum arquivo muda.

  O script `.claude/hooks/papel.sh` faz essa consulta sozinho, chamado pelos ganchos (`hooks`) de `.claude/settings.json`:
  - **no começo da sessão**, escreve o resultado para o Claude ler;
  - **antes de o Claude editar um arquivo técnico** (a lista é a da seção "Arquivos fora do fluxo de conteúdo" do `CLAUDE.md`) **ou rodar `pnpm add`, `pnpm update` ou `pnpm remove`**, consulta de novo. Sem a permissão, a ação é barrada e o Claude recebe o motivo. Com a permissão, segue o caminho normal (a confirmação da lista `ask` continua aparecendo).

  Sem resposta do GitHub (sem login no `gh`, sem rede), vale o fluxo de conteúdo. O script usa só o shell e o `gh`, porque quem edita o conteúdo não tem Node instalado. Os testes ficam em `testes/papel.test.mjs` e conferem também que a lista do script é igual à do `CLAUDE.md`.

  Limite: a trava enxerga as ferramentas de edição do Claude e os comandos de biblioteca. Ela não reconhece um comando de shell qualquer que escreva num arquivo técnico; esses comandos não estão na lista `allow`, então o Claude Code pede a confirmação da pessoa. A barreira de verdade é o GitHub: todo PR com arquivo técnico espera a aprovação do time (CODEOWNERS e proteção da `main`), seja quem for que o abriu.

## Merge automático

`.github/workflows/merge-automatico.yml` e `ferramentas/avaliar-merge.mjs`. Um PR entra sozinho, depois dos checks, quando:

- quem abriu o PR, o autor de cada commit e quem enviou cada push estão na lista de merge automático;
- todo commit tem assinatura verificada pelo GitHub (sem ela, o autor de um commit pode ser qualquer nome);
- o PR não é rascunho e vem de uma branch deste repositório, não de fork;
- só mexe em `src/content/` (YAML), `src/assets/` (imagens), `public/documentos/` (PDF) ou `public/animacoes/` (MP4 e WebM).

Detalhes:

- **Lista de merge automático:** variável do repositório `AUTORAS_MERGE_AUTOMATICO` (Settings → Secrets and variables → Actions → Variables), com logins separados por espaço. Vazia, o workflow falha e nenhum PR entra sozinho.
- **Componentes e estilos** (`src/components/`, `src/styles/`) **não** entram sozinhos: têm código que roda no build e no navegador.
- **Rótulo "layout":** o mesmo workflow põe o rótulo `layout` em todo PR aberto que mexe em `src/components/` ou `src/styles/`, de qualquer pessoa e com qualquer nome de branch, e tira o rótulo se o PR deixar de mexer nesses arquivos. Na lista de PRs, ele separa as mudanças de desenho das de conteúdo. O rótulo é só um aviso: quem barra o merge é o `CODEOWNERS`.
- **Quando roda:** depois de cada execução do CI e da varredura de segredos, a cada 15 minutos e sob demanda. Não usa `pull_request_target`, que o GitHub bloqueia em repositórios públicos por padrão.
- **Testes:** as regras estão em `testes/merge.test.mjs`. No `CODEOWNERS`, só os tipos de arquivo aceitos em cada pasta liberada ficam sem dono (um padrão por extensão, em minúsculas); qualquer outro arquivo nessas pastas espera os mantenedores. O teste reprova se as duas listas divergirem.
- **CI na `main`:** merge feito pela Action não dispara o CI de push. Por isso o CI também roda todo dia na `main`, e o build da Vercel roda os mesmos testes antes de publicar.
- **Assinatura de commits:** o passo a passo para configurar está em "Assinatura de commits", no `CLAUDE.md`. Commits do Claude Code na web e do botão "Update branch" já saem assinados.

## Publicação (Vercel)

- **Projeto:** ligado a este repositório. Cada PR ganha uma prévia aberta, sem login, com `noindex`; cada merge na `main` publica em produção.
- **Build:** framework Astro, saída `dist` (`vercel.json`). O comando roda os testes rápidos, gera o site e roda os testes do site gerado: se um teste falhar, a Vercel não publica e a versão anterior continua no ar. O `vercel.json` também guarda os redirecionamentos dos endereços do site antigo e os cabeçalhos de segurança.
- **Alerta de publicação que falhou** (`.github/workflows/publicacao.yml`, `ferramentas/avaliar-publicacao.mjs`): a Vercel deixa o resultado de cada publicação num status do commit. Quando a publicação do commit da ponta da `main` falha, o workflow abre a issue "Publicação do site falhou", com o commit, o link do registro do build na Vercel e a menção a quem estiver na variável do repositório `TIME_DOS_ALERTAS` (Settings → Secrets and variables → Actions → Variables, no formato `@organizacao/time`). Sem a variável, a issue abre sem menção. Outra falha com a issue aberta entra como comentário; quando a `main` volta a ser publicada, a issue fecha sozinha. Cobre os merges automáticos de conteúdo, que não disparam o CI na `main`. O gatilho roda a cada aviso de qualquer commit, também os das prévias: essas execuções aparecem como "skipped" no Actions.
- **Domínio:** `src/config.ts` (`URL_DO_SITE`). Ele é usado no sitemap, no canonical, no hreflang e nos links de compartilhamento.
- **Telemetria (Mixpanel):** variável `PUBLIC_MIXPANEL_TOKEN`, só no ambiente Production. Sem ela, o site funciona igual e não envia nada. Passo a passo e decisão de privacidade em [telemetria](telemetria.md).
- **Página de erro em inglês:** a Vercel só usa sozinha a `404.html` da raiz, que é em português. A rota de `/en/` no `vercel.json` (`routes`) entrega `/en/404/` com status 404 nos endereços `/en/...` que não são página do site. A expressão da rota lista as páginas (`PAGINAS`): página nova precisa entrar nela, e `testes/vercel.test.mjs` reprova se faltar. A rota não usa `handle: filesystem`: com ele, a Vercel deixa de aplicar os cabeçalhos de segurança (`headers`) às páginas que existem. Como a rota encerra a resposta, ela repete os cabeçalhos de segurança.
- **Content-Security-Policy:** fica em `src/csp.ts` e vai num `<meta>` de cada página. O Astro calcula o hash de cada script e `<style>` do build, e um script que não veio do build não roda. Para usar um site externo novo (vídeo, analytics), acrescente a origem em `ORIGENS_EXTERNAS`. Script com `is:inline` precisa do hash à mão em `scriptDirective.hashes` (exemplo: `src/lib/escala.ts`). O `testes-site` confere se cada script inline tem hash. O Astro põe o `<meta>` no fim do `<head>`; o que vem antes dele (título, descrição, JSON-LD) não é protegido pela política, mas é texto escapado pelo Astro. `frame-ancestors` não funciona em `<meta>`: o `X-Frame-Options: DENY` do `vercel.json` cobre isso. A CSP não vale no `pnpm run dev`; confira com `pnpm run build && pnpm run preview`.
- **Indexação:** só a produção é indexável; prévias (`VERCEL_ENV=preview`) e a 404 pedem para não indexar (`siteIndexavel`, coberta por teste). A variável `SITE_INDEXAVEL=true|false` força o valor, se precisar.

## Site no ar

`.github/workflows/site-no-ar.yml` e `ferramentas/conferir-no-ar.mjs` acessam o site publicado a cada 30 minutos (e sob demanda, em Actions → Site no ar → Run workflow). Os testes do repositório olham o site gerado (`dist/`); cabeçalhos, redirecionamentos e status só existem depois de publicado.

- **O que confere:** todas as páginas nos dois idiomas (status 200, idioma, Content-Security-Policy e cabeçalhos de segurança), as duas páginas de erro (status e idioma), cada redirecionamento de endereço fixo do `vercel.json`, `robots.txt`, sitemap, `llms.txt`, `security.txt`, um PDF e a regra de indexação (o domínio oficial sem `noindex`; qualquer outro endereço com).
- **Quando falha:** abre a issue "Site no ar: conferência falhou" com a lista do que falhou e a menção a quem estiver na variável do repositório `TIME_DOS_ALERTAS` (Settings → Secrets and variables → Actions → Variables, no formato `@organizacao/time`), que é avisado uma vez, na criação da issue. Sem a variável, a issue abre sem menção. Enquanto o problema continua, a mesma issue é atualizada; quando a conferência volta a passar, a issue é fechada sozinha. Erro passageiro do servidor é tentado três vezes antes de contar como falha.
- **Endereço conferido:** variável do repositório `URL_SITE_NO_AR` (Settings → Secrets and variables → Actions → Variables). Sem ela, vale o endereço da Vercel. **Depois da troca do domínio, crie a variável com `https://www.impulsogov.org`.**
- **Limites:** o agendador do GitHub pode atrasar alguns minutos e desliga workflows agendados depois de 60 dias sem nenhum commit no repositório (o GitHub avisa por e-mail antes; basta reativar em Actions). A conferência diz se o site responde certo, não mede velocidade.

## Alertas no Sentry

Os alertas "Site no ar: conferência falhou" e "Publicação do site falhou" também vão para o Sentry, além da issue: passo "Avisar no Sentry" dos dois workflows, que chama `ferramentas/avisar-sentry.mjs`.

- **Como ligar:** crie o secret do repositório `SENTRY_DSN` (Settings → Secrets and variables → Actions → Secrets) com o DSN do projeto no Sentry. Sem o secret, nada é enviado.
- **O que vai:** o título do alerta, o texto do alerta (a lista do que falhou), o link da execução e o commit. O envio sai do GitHub Actions, não do navegador: nenhum dado de quem visita o site.
- **Agrupamento:** cada alerta tem uma origem fixa (`site-no-ar` ou `publicacao`), e as ocorrências da mesma origem caem no mesmo problema no Sentry. Enquanto o site segue com falha, cada conferência soma uma ocorrência a esse problema. Quando tudo volta ao normal, a issue do GitHub fecha sozinha; no Sentry, o problema é resolvido à mão ou pela resolução automática do projeto.
- **Se o envio falhar,** a execução mostra um aviso e segue: a issue do GitHub continua sendo o registro do alerta.
- **O DSN** é só um endereço de envio, não dá acesso de leitura ao Sentry. Fica em secret para ninguém de fora mandar alerta falso. O token de autenticação do Sentry não é usado aqui.
- **O site não carrega o Sentry.** Pôr o Sentry no navegador de quem visita mudaria a decisão de privacidade descrita em [telemetria](telemetria.md).
- **Testes:** `testes/sentry.test.mjs`.

## Voltar atrás uma publicação

1. **Na Vercel (imediato):** no projeto, aba Deployments, escolha a última publicação boa e use "Instant Rollback" (ou "Promote to Production"). O site volta na hora, mas a `main` continua com a mudança: a próxima publicação traz o problema de volta se o passo 2 não for feito.
2. **No GitHub (definitivo):** abra o PR que causou o problema e use o botão "Revert", ou rode `git revert <commit>` numa branch nova e abra um PR. Ele passa pelos mesmos testes e publica ao entrar na `main`.

Quem notar o problema e não tiver acesso avisa os mantenedores. O fluxo do Claude para conteúdo não reverte nem faz merge.

## Arquivos grandes

Tudo o que está em `public/` vai para o repositório e fica no histórico do Git para sempre. Por isso:

- **PDF acima de 15 MB** (depois de tentar comprimir) não entra no repositório: suba no bucket de documentos públicos e use o link completo (`https://...`) no YAML.
- **Soma dos PDFs acima de 120 MB:**
  1. levar os mais antigos para o bucket;
  2. trocar os links no YAML;
  3. acrescentar no `vercel.json` um redirecionamento de `/documentos/<arquivo>.pdf` para o novo endereço, porque há links antigos divulgados.

## Lint, Lighthouse, testes de navegador e título do PR

- **Lint** (`pnpm lint`, oxlint): erros de código nos scripts dos componentes, em `src/lib/`, `ferramentas/` e nos testes. Roda no check "Testes e build" e bloqueia o PR. As regras ficam em `.oxlintrc.json`.
- **Lighthouse** (`.github/workflows/lighthouse.yml`): mede o site gerado (`dist/`) no modo celular, em desempenho, acessibilidade, boas práticas e SEO.
  - Roda em PR que mexe no código do site (componentes, layouts, estilos, páginas, `src/lib/`, dependências), toda quarta na `main` e sob demanda. PR que só mexe em conteúdo não espera por ele.
  - As páginas e as metas ficam em `.lighthouserc.json` (`testes/lighthouse.test.mjs` confere a lista de páginas). Nota abaixo da meta (mediana das três medições) reprova o check: desempenho abaixo de 90, ou acessibilidade, boas práticas ou SEO abaixo de 100. O check não é obrigatório no ruleset, porque não roda em PR de conteúdo; em PR de código, vermelho aqui é motivo para não fazer o merge.
  - Cada página é medida três vezes e vale a mediana: a primeira medição da execução sai mais lenta que as seguintes, e com uma medição só a primeira página da lista ficava com nota de desempenho abaixo da real.
  - As notas aparecem no resumo da execução; os relatórios completos ficam no artefato `lighthouse`.
  - A medição é feita num servidor do GitHub, não na Vercel: a nota de desempenho serve para comparar um PR com a `main`, não como a nota da produção.
- **Testes de navegador** (`.github/workflows/navegador.yml`, `testes-navegador/`, `playwright.config.mjs`): o Playwright abre o site gerado (`dist/`) no Chromium, numa tela de computador (1440px) e numa de celular.
  - O que confere: acessibilidade com o axe (WCAG 2.2 A e AA e boas práticas) em todas as páginas nos dois idiomas, também com o menu aberto; página sem erro de script, sem bloqueio da Content-Security-Policy, sem pedido a outro site antes de um clique e sem rolagem lateral; menu do celular, submenus, troca de idioma, link "pular para o conteúdo", escala da página entre 1200px e 1728px, botão do Pix, pausa das animações, carrossel de depoimentos e vídeo do YouTube.
  - É check obrigatório. Os testes rodam em PR que mexe no código do site, toda quarta na `main` e sob demanda; nos outros PRs o check passa em segundos, sem rodar. Quando falha, o artefato `testes-de-navegador` traz o passo a passo e a tela de cada teste que falhou.
  - Na máquina: `pnpm run build` e `pnpm run test:navegador`. Com `CANAL_NAVEGADOR=chrome` (ou `msedge`) usa o navegador instalado, sem baixar o do Playwright (`pnpm exec playwright install chromium`). Com `URL_BASE=https://...` testa um site já publicado, como a prévia da Vercel.
  - Limites: só o Chromium (Firefox e Safari não são testados) e sem comparação de imagem da tela. A lista de páginas vem de `src/lib/idiomas.ts`: página nova entra sozinha.
- **Título do PR** (`titulo-pr.yml`, `ferramentas/conferir-titulo.mjs`): no squash, o título vira a mensagem do commit na `main`. Formatos aceitos: `tipo: descrição` (Conventional Commits) e `Página: o que mudou` (conteúdo). Não é check obrigatório; para passar a bloquear, inclua "Título do PR" nos checks do ruleset.

## Notas de arquitetura

- Sem frameworks de interface: só Astro, TypeScript e CSS. O JavaScript é mínimo (menu, carrossel, acordeão, copiar Pix, pausar animações).
- O layout do computador foi desenhado em 1728px e é escalado proporcionalmente entre 1200 e 1727px (script no `Base.astro`). Abaixo de 1200px, o layout é o de tablet e celular.
- O `/llms.txt` (`src/pages/llms.txt.ts`) é um resumo do site para assistentes de IA, gerado do título e da descrição (`seo`) de cada página. Página nova em `PAGINAS` precisa entrar em `COLECAO`, no mesmo arquivo (`testes-site/llms.test.mjs` avisa).
