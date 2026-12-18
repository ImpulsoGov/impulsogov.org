# Como contribuir

Este é o código do site institucional da [ImpulsoGov](https://www.impulsogov.org), organização sem fins lucrativos que usa dados do SUS para apoiar a atenção primária à saúde. O repositório é público para que qualquer pessoa possa ver como o site é feito e sugerir melhorias técnicas.

*English summary at the end.*

## O que aceitamos

Sugestões de quem é de fora chegam por issue: só colaboradores do repositório abrem PR (veja "Como abrir um PR").

- Correção de erro no site (algo quebrado, link errado, comportamento inesperado).
- Acessibilidade: qualquer barreira para quem usa teclado, leitor de tela, zoom ou tem baixa visão.
- Desempenho, segurança, testes e documentação.

## O que não aceitamos de fora

- **Textos, fotos, logos e identidade visual:** são decididos pela equipe da ImpulsoGov. Viu um erro de conteúdo? Abra uma issue "Erro no site".
- **Novas bibliotecas** sem conversa prévia numa issue: o site é estático e tem poucas dependências de propósito.
- **Formulários, rastreadores ou scripts de terceiros:** o site não coleta dados pessoais de quem o visita. A única medição é a contagem anônima de visitas e cliques descrita em [docs/telemetria.md](docs/telemetria.md), sem cookie e sem IP.

## Como rodar no seu computador

Precisa de Node 24 e pnpm (as versões exatas estão em `.tool-versions`; o [mise](https://mise.jdx.dev) instala as duas).

```sh
pnpm install --frozen-lockfile
pnpm run dev        # site em http://localhost:4321
pnpm lint           # erros de código (oxlint)
pnpm test           # testes rápidos (conteúdo, arquivos, Pix, regras de segurança)
pnpm run build      # gera o site em dist/ e confere os tipos e o conteúdo
pnpm run test:site  # testes do site gerado e links internos
```

## Como abrir um PR

O GitHub só deixa colaboradores deste repositório abrirem PR. Se você é de fora, abra uma issue "Erro no site" ou "Sugestão técnica"; se a mudança fizer sentido, os mantenedores a fazem ou combinam o acesso com você. Para colaboradores:

1. Abra uma issue antes, se a mudança for grande.
2. Crie uma branch a partir da `main` e faça uma mudança por PR.
3. Rode os comandos acima. O CI roda os mesmos e o PR só entra com tudo verde.
4. Escreva a mensagem de commit em português, no formato [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`fix: ...`, `feat: ...`, `docs: ...`). PRs de conteúdo usam "Página: o que mudou". O título do PR segue o mesmo formato (o check "Título do PR" confere).
5. Mudanças de layout: confira em 1728px, 1440px e 375px de largura, em português e em inglês.

Todo PR passa pela revisão dos mantenedores (`.github/CODEOWNERS`), menos os de conteúdo que entram pelo merge automático (veja [docs/manutencao.md](docs/manutencao.md)).

## Regras do projeto

As regras de código, acessibilidade e conteúdo estão em [docs/](docs/), no [CLAUDE.md](CLAUDE.md) e em [.claude/rules/layout.md](.claude/rules/layout.md). As mais importantes:

- contraste WCAG AA, tudo operável pelo teclado, um só `<h1>` por página;
- cores, fontes e tamanhos só em `src/styles/identidade.css`;
- nenhum dado pessoal, senha ou chave em nenhum arquivo: o repositório é público e o histórico guarda tudo.

## Licença das contribuições

O repositório não tem licença aberta: todos os direitos são da ImpulsoGov (veja [LICENSE](LICENSE)). Ao enviar uma contribuição (PR ou issue com código), você concorda com os termos de contribuição descritos lá.

## Segurança

Encontrou uma falha? Não abra issue pública: siga o [SECURITY.md](SECURITY.md).

## Conduta

Este projeto segue o [Código de Conduta](CODE_OF_CONDUCT.md).

---

## English summary

This is the source of the ImpulsoGov website, a Brazilian nonprofit working with public primary health care data. We welcome suggestions for bug fixes, accessibility, performance, security, test and documentation improvements. Only repository collaborators can open pull requests: if you are an outside contributor, please open an issue. Content, photos and brand are decided by ImpulsoGov's team. To run it locally: `pnpm install --frozen-lockfile && pnpm run dev`. Collaborators run `pnpm test`, `pnpm run build` and `pnpm run test:site` before opening a PR. Report security issues privately as described in [SECURITY.md](SECURITY.md). The repository is not open source: all rights are reserved (see [LICENSE](LICENSE)); by submitting a contribution (a pull request or an issue with code) you agree to the contribution terms described there.
