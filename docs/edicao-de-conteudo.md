# Edição de conteúdo

Guia para quem edita textos, imagens, PDFs e vídeos do site. Toda mudança é feita com o Claude Code e chega ao ar por Pull Request (PR). Você não precisa instalar Node, pnpm nem nenhuma ferramenta de programação: os testes rodam no GitHub.

## Primeira vez

Faça uma vez só, com alguém do time de tecnologia ao lado.

1. **Conta no GitHub** com o seu e-mail `@impulsogov.org` (github.com/signup). Passe o nome de usuário para o time de tecnologia.
2. **Aceite o convite** que chega por e-mail para o repositório `ImpulsoGov/impulsogov.org`.
3. **Claude Code** instalado. No Windows, ele pede o Git for Windows: aceite a instalação.
4. **GitHub CLI** (`gh`) instalado. No Windows: `winget install GitHub.cli`.
5. **Login no GitHub pelo terminal:** `gh auth login` → GitHub.com → HTTPS → login pelo navegador.
6. **Baixe o site** numa pasta sua: `gh repo clone ImpulsoGov/impulsogov.org`.
7. **Abra o Claude Code dentro dessa pasta** e aceite a pergunta "confiar nesta pasta". Fora dela, o Claude não conhece as regras do site.

Na primeira conversa, o Claude confere o resto sozinho e avisa se faltar algo: login, seu nome e e-mail no Git e a assinatura dos commits.

## Como pedir uma mudança

Abra o Claude Code na pasta do site e peça em português, do seu jeito ("troque o título da Home para…"). O caminho é sempre este:

1. Você pede a mudança. Se o pedido puder ser mais de um lugar, o Claude pergunta.
2. O Claude altera e mostra **como estava e como fica** (página, idioma, texto ou imagem). Você confirma ou pede ajuste.
3. O Claude abre o PR, espera os testes automáticos do GitHub e devolve o **link de prévia** da Vercel.
4. Você abre a prévia no computador e no celular. Quer ajustar? É só pedir na mesma conversa, que a prévia se atualiza.
5. Você diz que a prévia está aprovada. Se a mudança for só de texto, imagem, PDF ou vídeo, ela entra no ar sozinha em alguns minutos, depois dos testes. Se mexer no desenho da página (layout, cores) ou em qualquer outra coisa, o time de tecnologia aprova antes.

**Nada vai para o ar sem a sua aprovação da prévia**, e você não precisa rodar o site no seu computador. Para um pedido novo, abra uma conversa nova: o Claude cuida de separar um assunto do outro.

## Onde fica cada coisa

| Página | Português | Inglês |
|---|---|---|
| Menu, rodapé, faixa do topo, página "não encontrada" | `src/content/pt/comum.yaml` | `src/content/en/comum.yaml` |
| Início | `src/content/pt/home.yaml` | `src/content/en/home.yaml` |
| Portal Impulso | `src/content/pt/portal-impulso.yaml` | `src/content/en/portal-impulso.yaml` |
| Saúde Mental | `src/content/pt/saude-mental.yaml` | `src/content/en/saude-mental.yaml` |
| Sobre nós | `src/content/pt/sobre-nos.yaml` | `src/content/en/sobre-nos.yaml` |
| Apoie | `src/content/pt/apoie.yaml` | `src/content/en/apoie.yaml` |
| Transparência | `src/content/pt/transparencia.yaml` | `src/content/en/transparencia.yaml` |

## Regras do conteúdo

- **Textos:** entram exatamente como foram enviados. Para negrito, `**palavra**`; para cor, `[azul]palavra[/azul]` (também `verde`, `laranja`, `azul-claro`).
- **Links:** endereço completo (`https://…`), outra página do site (`pagina:apoie`) ou uma seção (`#contato`). Link que ainda falta pode ficar vazio: aparece em **amarelo** no site, como lembrete.
- **Texto, foto ou data que falta não fica vazio** (viraria um buraco na página): o texto anterior continua até chegar o novo.
- **Imagens** (`src/assets/imagens/`: `comum/` serve aos dois idiomas, `pt/` e `en/` quando a imagem tem texto em uma língua):
  - formatos `.jpg`, `.png`, `.webp` ou `.svg`, até **5 MB**. Se passar, reduza em squoosh.app (a foto não sai do seu computador), com largura de 2 vezes o tamanho em que ela aparece na tela;
  - logos, ícones e formas, de preferência em SVG exportado do Figma;
  - nada de print de tela: mande o arquivo original, com pelo menos 2 vezes a largura em que aparece na tela (menor que isso fica borrado);
  - toda foto tem uma **descrição** (`descricao:`) no idioma da página, lida por pessoas cegas e pelo Google: escreva o que a foto mostra. Só forma, ícone ou desenho de fundo fica sem descrição.
- **Dados pessoais:** o site e o repositório são públicos. Nada de CPF, telefone ou e-mail pessoal; contato é sempre institucional. Foto e nome de pessoas só com autorização delas.
- **Documentos (PDF):** até 15 MB, sem proteção por senha, formulário ou anexo dentro do arquivo (os testes recusam). PDFs já publicados não são apagados nem renomeados (há links externos para eles).
- **Animações** (vídeos em `public/animacoes/`): mande o vídeo para o time de tecnologia, que converte para os formatos do site. Nada de GIF.

## O que precisa do time de tecnologia

Cores, fontes e tamanhos (`src/styles/identidade.css`), desenho das páginas, endereços das páginas, PDFs acima de 15 MB, conversão de vídeos e GIFs, formulários e outros elementos com interação, e qualquer configuração. O Claude avisa quando um pedido cai aqui e, se você quiser, escreve o texto do pedido para você enviar.
