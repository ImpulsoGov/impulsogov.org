# Site da ImpulsoGov

[![CI](https://github.com/ImpulsoGov/impulsogov.org/actions/workflows/ci.yml/badge.svg)](https://github.com/ImpulsoGov/impulsogov.org/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/ImpulsoGov/impulsogov.org/badge)](https://scorecard.dev/viewer/?uri=github.com/ImpulsoGov/impulsogov.org)

Site institucional da ImpulsoGov, organização sem fins lucrativos que usa dados do SUS para apoiar a atenção primária à saúde. Em português (endereço principal) e inglês (endereços que começam com `/en/`). Site estático em [Astro](https://astro.build), publicado pela Vercel.

> **English:** source code of the ImpulsoGov website, a Brazilian nonprofit. Static site built with Astro, in Portuguese and English. Bug fixes and accessibility improvements are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Content, photos and brand are not open for outside changes and are not licensed for reuse ([CREDITOS.md](CREDITOS.md)).

**Quer contribuir de fora da ImpulsoGov?** Leia o [CONTRIBUTING.md](CONTRIBUTING.md). O passo a passo abaixo é para o time interno.

- **No ar:** `www.impulsogov.org`
- **Quem edita o conteúdo:** time de Comunicação, sempre com o Claude e por Pull Request (PR)
- **Quem aprova e publica:** mudanças de texto, imagem, PDF e vídeo entram sozinhas depois dos testes; o resto é aprovado pelo time de tecnologia da ImpulsoGov

---

## Para a Comunicação

### Primeira vez (uma vez só, com alguém da tecnologia ao lado)

Você **não** precisa instalar Node, pnpm nem nenhuma ferramenta de programação: os testes rodam no GitHub.

1. **Conta no GitHub** com o seu e-mail `@impulsogov.org` (github.com/signup). Passe o nome de usuário para o time de tecnologia.
2. **Aceite o convite** que chega por e-mail para o repositório `ImpulsoGov/impulsogov.org`.
3. **Claude Code** instalado. No Windows, ele pede o Git for Windows: aceite a instalação.
4. **GitHub CLI** (`gh`) instalado. No Windows: `winget install GitHub.cli`.
5. **Login no GitHub pelo terminal:** `gh auth login` → GitHub.com → HTTPS → login pelo navegador.
6. **Baixe o site** numa pasta sua: `gh repo clone ImpulsoGov/impulsogov.org`.
7. **Abra o Claude Code dentro dessa pasta** e aceite a pergunta "confiar nesta pasta". Fora dela, o Claude não conhece as regras do site.

Na primeira conversa, o Claude confere o resto sozinho (login, seu nome e e-mail no Git) e avisa se faltar algo.

### Como pedir uma mudança

Abra o Claude Code na pasta do site e peça em português, do seu jeito ("troque o título da Home para…"). O caminho é sempre este:

1. Você pede a mudança. Se o pedido puder ser mais de um lugar, o Claude pergunta.
2. O Claude altera e mostra **como estava e como fica** (página, idioma, texto ou imagem). Você confirma ou pede ajuste.
3. O Claude abre o Pull Request (PR), espera os testes automáticos do GitHub e devolve o **link de prévia** da Vercel.
4. Você abre a prévia no computador e no celular. Quer ajustar? É só pedir na mesma conversa, que a prévia se atualiza.
5. Você diz que a prévia está aprovada. Se a mudança for só de texto, imagem, PDF ou vídeo, ela entra no ar sozinha em alguns minutos, depois dos testes. Se mexer no desenho da página (layout, cores) ou em qualquer outra coisa, alguém do time de tecnologia aprova antes.

**Nada vai para o ar sem a sua aprovação da prévia**, e você não precisa rodar o site no seu computador. Para um pedido novo, abra uma conversa nova: o Claude cuida de separar um assunto do outro.

### Onde fica cada coisa

| Página | Português | Inglês |
|---|---|---|
| Menu, rodapé, faixa do topo, página "não encontrada" | `src/content/pt/comum.yaml` | `src/content/en/comum.yaml` |
| Início | `src/content/pt/home.yaml` | `src/content/en/home.yaml` |
| Portal Impulso | `src/content/pt/portal-impulso.yaml` | `src/content/en/portal-impulso.yaml` |
| Saúde Mental | `src/content/pt/saude-mental.yaml` | `src/content/en/saude-mental.yaml` |
| Sobre nós | `src/content/pt/sobre-nos.yaml` | `src/content/en/sobre-nos.yaml` |
| Apoie | `src/content/pt/apoie.yaml` | `src/content/en/apoie.yaml` |
| Transparência | `src/content/pt/transparencia.yaml` | `src/content/en/transparencia.yaml` |

### Regras do conteúdo

- **Textos:** entram exatamente como vocês mandarem. Para negrito, `**palavra**`; para cor, `[azul]palavra[/azul]` (também `verde`, `laranja`, `azul-claro`).
- **Links:** endereço completo (`https://…`), outra página do site (`pagina:apoie`) ou uma seção (`#contato`). Link que ainda falta pode ficar vazio: aparece em **amarelo** no site, como lembrete.
- **Texto, foto ou data que falta não fica vazio** (viraria um buraco na página): o texto anterior continua até chegar o novo.
- **Imagens** (`src/assets/imagens/`: `comum/` serve aos dois idiomas, `pt/` e `en/` quando a imagem tem texto em uma língua):
  - formatos `.jpg`, `.png`, `.webp` ou `.svg`, até **5 MB**. Se passar, reduza em squoosh.app (a foto não sai do seu computador), com largura de 2 vezes o tamanho em que ela aparece na tela;
  - logos, ícones e formas, de preferência em SVG exportado do Figma;
  - nada de print de tela: mande o arquivo original, com pelo menos 2 vezes a largura em que aparece na tela (menor que isso fica borrado);
  - toda foto tem uma **descrição** (`descricao:`) no idioma da página, lida por pessoas cegas e pelo Google: escreva o que a foto mostra. Só forma, ícone ou desenho de fundo fica sem descrição.
- **Dados pessoais:** o site e o repositório são públicos. Nada de CPF, telefone ou e-mail pessoal; contato é sempre institucional. Foto e nome do time só com autorização da pessoa.
- **Documentos (PDF):** até 15 MB. PDFs já publicados não são apagados nem renomeados (há links externos para eles).
- **Animações** (vídeos em `public/animacoes/`): mande o vídeo para o time de tecnologia, que converte para os formatos do site. Nada de GIF.

### O que precisa do time de tecnologia

Cores, fontes e tamanhos (`src/styles/identidade.css`), desenho das páginas, endereços das páginas, PDFs acima de 15 MB, conversão de vídeos e GIFs, formulários e outros elementos com interação, e qualquer configuração. O Claude avisa quando um pedido cai aqui.

---

## Para o time de tecnologia

### Ambiente

As versões ficam em `.tool-versions` (Node 24 LTS, pnpm, TruffleHog), lido pelo [mise](https://mise.jdx.dev) e pelo CI.

```bash
mise install
pnpm install --frozen-lockfile
pnpm run dev        # http://localhost:4321, atualiza a cada mudança
pnpm run build      # astro check + site estático em dist/
pnpm run preview    # serve o dist/, igual ao que vai para o ar
```

### Testes e CI

```bash
pnpm test              # rápido, sem gerar o site: arquivos, imagens e PDFs citados, PDFs esquecidos, textos vazios, nomes de imagem duplicados, links, Pix, regra de indexação
pnpm run build
pnpm run test:site     # no site gerado: noindex só em prévia/404, título, descrição, Open Graph, canonical, hreflang, alt, <h1>, sem scripts de terceiros, sitemap, redirecionamentos, links internos
pnpm versions:check    # versões iguais em .tool-versions, package.json e workflow; bibliotecas com versão exata
```

Em todo PR rodam dois checks:
- **"Testes e build"** (`.github/workflows/ci.yml`): todos os comandos acima.
- **"TruffleHog"** (`.github/workflows/varredura-segredos.yml`): segredos no diff. Ele também roda no histórico inteiro uma vez por dia.

Limites de tamanho em `testes/limites.mjs`: imagem 5 MB, vídeo 8 MB, PDF 15 MB por arquivo e 120 MB somando todos os PDFs. Avisos de SEO aparecem como `AVISO` e não bloqueiam.

### Segurança e dependências

**Repositório:**
- é **público**;
- tem secret scanning, push protection e alertas do Dependabot ligados.

**Dependências:**
- **Versões exatas** no `package.json`, com `saveExact` no `pnpm-workspace.yaml`.
- **Travas de instalação** (`pnpm-workspace.yaml`): quarentena de 1 dia para versão nova (`minimumReleaseAge`), só pacotes do registry (`blockExoticSubdeps`) e `trustPolicy: no-downgrade`. Para liberar uma exceção, use `minimumReleaseAgeExclude` ou `trustPolicyExclude`, com o motivo; não afrouxe a regra.
- **Atualizações:** chegam pelo Dependabot, uma vez por mês. O TypeScript 7 está ignorado até o `@astrojs/check` aceitar essa versão (comentário no `dependabot.yml`).
- **Troca de versão de Node, pnpm ou TruffleHog:** mude `.tool-versions`, `package.json` (`engines`, `packageManager`) e o workflow de segredos juntos. O `versions:check` reprova se divergirem.
- **Exceção do Node:** o `engines.node` fica `24.x`, porque a Vercel só aceita a versão principal ali.

### Acesso e aprovação

- **Proteção da `main`** (ruleset "Proteção da main"):
  - só entra por PR, com 1 aprovação de code owner (`.github/CODEOWNERS`);
  - os checks "Testes e build" e "TruffleHog" precisam estar verdes;
  - força e exclusão da branch são bloqueadas.
- **Merge automático** (`.github/workflows/merge-automatico.yml` e `ferramentas/avaliar-merge.mjs`): PR de uma autora da lista `AUTORAS`, fora de rascunho, que só mexe em `src/content/` (YAML), `src/assets/` (imagens), `public/documentos/` (PDF) ou `public/animacoes/` (MP4 e WebM), é aprovado pela Action e entra sozinho quando os checks passam.
  - Componentes e estilos (`src/components/`, `src/styles/`) **não** entram sozinhos: têm código que roda no build e no navegador, e uma lista de trechos proibidos não segura alguém mal-intencionado.
  - O workflow roda depois de cada execução do CI e da varredura de segredos, a cada 15 minutos e sob demanda. Ele não usa `pull_request_target`, que o GitHub bloqueia em repositórios públicos por padrão (era o motivo de o merge automático falhar na inicialização).
  - Além dos arquivos, ele confere o autor de cada commit e quem enviou cada push. As regras têm testes em `testes/merge.test.mjs`.
  - As pastas liberadas não têm dono no `CODEOWNERS`; o teste reprova se as duas listas divergirem. Para incluir uma pessoa, acrescente o usuário em `AUTORAS`, no workflow.
  - Merge feito pela Action não dispara o CI de push na `main`. Por isso o CI também roda todo dia na `main`, e o build da Vercel roda os mesmos testes antes de publicar.
- **Valores oficiais** (`src/lib/oficial.ts`): chave e nome do recebedor do Pix, número do WhatsApp, domínio dos e-mails e lista de sites para onde o conteúdo pode apontar. O build e os testes reprovam conteúdo que fuja deles. Mudar a conta do Pix ou apontar para um site novo é uma mudança neste arquivo, com revisão.
- **Não desligue a proteção da `main`** para passar um PR, nem por alguns segundos: toda mudança em `.github/`, `vercel.json`, `ferramentas/` e `src/lib/` tem revisão de outra pessoa do time. Numa emergência, use o bypass do ruleset, que fica registrado no PR.
- **Comunicação:** entra como colaboradora de fora, com permissão Write só neste repo. Para incluir uma pessoa, use `gh api -X PUT repos/ImpulsoGov/impulsogov.org/collaborators/<usuario> -f permission=push`.
- **Fluxo do Claude da Comunicação:** `CLAUDE.md`, `.claude/commands/abrir-pr.md` e as permissões em `.claude/settings.json`. Ficam bloqueados para ela:
  - push na `main`, force push, rebase e merge;
  - adicionar ou atualizar bibliotecas;
  - editar configuração, testes e layouts.

### Publicação (Vercel)

- **Projeto:** ligado a este repo. Cada PR ganha uma prévia aberta, sem login, com `noindex`; cada merge na `main` publica em produção.
- **Build:** framework Astro, saída `dist` (`vercel.json`). O comando roda os testes rápidos, gera o site e roda os testes do site gerado: se um teste falhar, a Vercel não publica e a versão anterior continua no ar. O `vercel.json` também guarda os redirecionamentos dos endereços do site antigo e os cabeçalhos de segurança.
- **Domínio:** `src/config.ts` (`URL_DO_SITE`). Ele é usado no sitemap, no canonical, no hreflang e nos links de compartilhamento.
- **Aparecer no Google:** só a produção é indexável; prévias (`VERCEL_ENV=preview`) e a 404 pedem para não indexar (`siteIndexavel`, coberta por teste). A variável `SITE_INDEXAVEL=true|false` força o valor, se precisar.

### Voltar atrás uma publicação

Se algo errado foi para o ar, há dois caminhos. O primeiro resolve em segundos; o segundo deixa o repositório coerente.

1. **Na Vercel (imediato):** no projeto, aba Deployments, escolha a última publicação boa e use "Instant Rollback" (ou "Promote to Production"). Quem pode: quem tem acesso ao projeto na Vercel. O site volta na hora, mas a `main` continua com a mudança: a próxima publicação traz o problema de volta se o passo 2 não for feito.
2. **No GitHub (definitivo):** abra o PR que causou o problema e use o botão "Revert", ou rode `git revert <commit>` numa branch nova e abra um PR. Ele passa pelos mesmos testes e publica ao entrar na `main`.

Quem notar o problema e não tiver acesso (por exemplo, a Comunicação) avisa o time de tecnologia; o Claude da Comunicação não reverte nem faz merge.

### Arquivos grandes: bucket de documentos

Tudo o que está em `public/` vai para o repositório e fica no histórico do Git para sempre. Por isso:

- **PDF acima de 15 MB** (depois de tentar comprimir) não entra no repositório. O time de tecnologia sobe o arquivo no bucket de documentos públicos, e o YAML usa o link completo (`https://...`).
- **Soma dos PDFs acima de 120 MB:**
  1. levar os mais antigos para o bucket;
  2. trocar os links no YAML;
  3. acrescentar no `vercel.json` um redirecionamento de `/documentos/<arquivo>.pdf` para o novo endereço, porque há links antigos divulgados.

### Como o projeto está organizado

```
src/content/pt|en/      textos e escolha de imagens de cada página (YAML)
src/content.config.ts   regras que conferem os textos (campos obrigatórios)
src/assets/imagens/     imagens (o Astro gera AVIF/WebP em vários tamanhos)
public/animacoes/       vídeos MP4 + WebM
public/documentos/      PDFs
public/fontes/          fonte Inter (hospedada no próprio site)
src/styles/             identidade.css (cores, fontes, tamanhos) e global.css
src/components/         peças reutilizáveis (cabeçalho, rodapé, botões…) e uma por página
src/layouts/Base.astro  cabeçalho HTML: título, descrição, idiomas, compartilhamento
src/pages/              endereços do site (português na raiz, inglês em en/)
ferramentas/            scripts de apoio (conferir links, conferir versões)
testes/                 testes rápidos (pnpm test)
testes-site/            testes do site gerado (pnpm run test:site)
```

- Sem frameworks de interface: só Astro, TypeScript e CSS. O JavaScript é mínimo (menu, carrossel, acordeão, copiar Pix, pausar animações).
- O layout do computador foi desenhado em 1728px e é escalado proporcionalmente entre 1200 e 1727px (script no `Base.astro`). Abaixo de 1200px, o layout é o de tablet/celular.
