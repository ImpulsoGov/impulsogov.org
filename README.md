# impulsogov.org

[![CI](https://github.com/ImpulsoGov/impulsogov.org/actions/workflows/ci.yml/badge.svg)](https://github.com/ImpulsoGov/impulsogov.org/actions/workflows/ci.yml)
[![CodeQL](https://github.com/ImpulsoGov/impulsogov.org/actions/workflows/codeql.yml/badge.svg)](https://github.com/ImpulsoGov/impulsogov.org/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/ImpulsoGov/impulsogov.org/badge)](https://scorecard.dev/viewer/?uri=github.com/ImpulsoGov/impulsogov.org)
[![Licença: todos os direitos reservados](https://img.shields.io/badge/licen%C3%A7a-todos%20os%20direitos%20reservados-lightgrey)](LICENSE)

Código do site institucional da [ImpulsoGov](https://www.impulsogov.org), organização sem fins lucrativos que usa dados do SUS para apoiar a atenção primária à saúde.

Site estático em [Astro](https://astro.build), em português e inglês, publicado pela Vercel. Sem frameworks de interface e sem scripts carregados de terceiros. Em produção, conta visitas e cliques de forma anônima com o Mixpanel, sem cookie, sem guardar nada no navegador e sem IP ([telemetria](docs/telemetria.md)).

> **English:** source code of the ImpulsoGov website, a Brazilian nonprofit. Static site built with Astro, in Portuguese and English. The repository is public for transparency; the code and content are **not** licensed for reuse (see [LICENSE](LICENSE)). Bug reports and fixes are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Sumário

- [Começando](#começando)
- [Comandos](#comandos)
- [Estrutura](#estrutura)
- [Testes e CI](#testes-e-ci)
- [Documentação](#documentação)
- [Contribuindo](#contribuindo)
- [Segurança](#segurança)
- [Licença](#licença)

## Começando

**Pré-requisitos:** Node 24 e pnpm, nas versões de [`.tool-versions`](.tool-versions). O [mise](https://mise.jdx.dev) instala as duas.

```bash
gh repo clone ImpulsoGov/impulsogov.org
cd impulsogov.org
mise install
pnpm install --frozen-lockfile
pnpm run dev            # http://localhost:4321
```

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm run dev` | Servidor local com recarga automática |
| `pnpm run build` | `astro check` e site estático em `dist/` |
| `pnpm run preview` | Serve o `dist/`, igual à produção |
| `pnpm lint` | Erros de código (oxlint) nos scripts, ferramentas e testes |
| `pnpm test` | Testes rápidos, sem gerar o site (conteúdo, arquivos, Pix, segurança, configuração) |
| `pnpm run test:site` | Testes do site gerado (SEO, acessibilidade, sitemap, redirecionamentos, links internos) |
| `pnpm run test:navegador` | Testes num navegador de verdade, sobre o `dist/` (acessibilidade, menu, idioma, Pix, animações) |
| `pnpm versions:check` | Versões iguais em `.tool-versions`, `package.json` e workflows |

## Estrutura

```
src/content/{pt,en}/    textos de cada página (YAML), validados por src/content.config.ts
src/assets/imagens/     imagens (o Astro gera AVIF/WebP em vários tamanhos)
src/components/         componentes comuns e um por página
src/layouts/            HTML base: metadados, idiomas, dados estruturados
src/lib/                funções compartilhadas e valores oficiais (oficial.ts)
src/pages/              rotas (português na raiz, inglês em /en/)
src/styles/             identidade visual (identidade.css) e estilos globais
public/                 vídeos, PDFs, fontes e arquivos servidos como estão
ferramentas/            scripts de apoio ao CI
testes/, testes-site/   testes rápidos e testes do site gerado
testes-navegador/       testes num navegador de verdade (Playwright e axe)
docs/                   guias de edição de conteúdo e de manutenção
```

## Testes e CI

Todo PR passa por:

- **Testes e build** (`ci.yml`): `pnpm lint`, `pnpm test`, `pnpm run build` e `pnpm run test:site`. Avisos (`AVISO`) não bloqueiam e aparecem no resumo da execução.
- **Testes de navegador** (`navegador.yml`): abrem o site gerado no Chromium, em tela de computador e de celular. É check obrigatório; em PR que não mexe no código do site (ex.: só conteúdo), passa em segundos, sem rodar os testes.
- **TruffleHog** (`varredura-segredos.yml`): segredos no diff; no histórico inteiro, uma vez por dia.
- **Revisão de dependências** (`revisao-dependencias.yml`): barra biblioteca nova com vulnerabilidade conhecida. É check obrigatório; em PR que não mexe em dependências nem em workflows, passa em segundos.
- **CodeQL** e **OpenSSF Scorecard**: os resultados ficam na aba Security; não bloqueiam o PR.
- **Lighthouse** (`lighthouse.yml`) e **título do PR** (`titulo-pr.yml`): ficam em vermelho no PR quando reprovam, mas não são checks obrigatórios. O Lighthouse roda só em PR que mexe no código do site e reprova nota abaixo da meta.

A Vercel roda os mesmos testes antes de publicar: se algum falhar, a versão anterior continua no ar.

Se a publicação falhar, o workflow **Publicação** (`publicacao.yml`) abre uma issue e avisa o time. Depois de publicado, o workflow **Site no ar** (`site-no-ar.yml`) acessa o site a cada 30 minutos e confere páginas, redirecionamentos e cabeçalhos de segurança. Se falhar, abre uma issue. Os dois alertas também vão para o Sentry quando o secret `SENTRY_DSN` existe.

## Documentação

- [Edição de conteúdo](docs/edicao-de-conteudo.md): como pedir e publicar mudanças de texto, imagem, PDF e vídeo.
- [Manutenção](docs/manutencao.md): dependências, proteção da `main`, merge automático, publicação, conferência do site no ar, rollback e arquivos grandes.
- [Telemetria](docs/telemetria.md): o que o site mede com o Mixpanel, a decisão de privacidade, o catálogo de eventos e como configurar na Vercel.
- [CLAUDE.md](CLAUDE.md): regras que o Claude Code segue neste repositório.

## Contribuindo

Sugestões de correção de erro, acessibilidade, desempenho, segurança e testes são bem-vindas, por issue: só colaboradores do repositório abrem PR. Leia o [CONTRIBUTING.md](CONTRIBUTING.md) e o [Código de Conduta](CODE_OF_CONDUCT.md) antes.

## Segurança

Não abra issue pública para falhas de segurança. Siga o [SECURITY.md](SECURITY.md).

## Licença

Copyright © ImpulsoGov. **Todos os direitos reservados.** O código é público para transparência, mas não pode ser copiado nem reutilizado sem autorização. Veja [LICENSE](LICENSE) e, para fontes e ícones de terceiros, [CREDITOS.md](CREDITOS.md).
