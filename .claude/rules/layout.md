---
paths:
  - "src/components/**"
  - "src/styles/**"
  - "src/layouts/**"
  - "astro.config.mjs"
---

# Layout e identidade visual

Regras para mexer no desenho das páginas (`src/components/`, `src/layouts/`) e na identidade visual (`src/styles/`). Completam o `CLAUDE.md`, que continua valendo. Em toda mudança, mantenha sempre:
- um só título principal (`<h1>`) por página;
- contraste de cor suficiente entre texto e fundo (WCAG AA): texto sobre azul, laranja ou verde usa `var(--cor-texto-sobre-cor)`; texto em azul sobre fundo claro usa `var(--cor-azul-texto)`. O teste `testes/contraste.test.mjs` confere as combinações;
- tudo que é clicável funcionando pelo teclado, com o contorno de foco visível;
- nenhuma biblioteca ou dependência nova;
- nenhuma lógica copiada: se a mesma função servir para mais de um componente e ainda não existir em `src/lib/`, não duplique; diga que o time de tecnologia cria a função em `src/lib/` e use a que já existe (ex.: `atributosLinkExterno` em `src/lib/idiomas.ts` para link que abre em nova aba).

**Comentários no código:** só quando o código não se explica sozinho, dizendo o motivo técnico, no presente (ex.: `/* 22px: esconde os cantos pretos que vêm no vídeo */`). Não escreva quem pediu, quando, como era antes, nem justificativas da conversa: isso vai na mensagem do commit e na descrição do PR.

## Stack
- Astro 7 (site estático, sem servidor), TypeScript, CSS do próprio Astro (bloco `<style>` em cada componente) + variáveis CSS. Sem React/Vue nem bibliotecas de UI.
- Imagens com `astro:assets` (AVIF/WebP, vários tamanhos, 2x para retina) pelo componente `src/components/comum/Foto.astro`.
- Animações: vídeos MP4 (H.264) + WebM em `public/animacoes/<idioma>/`, com poster, sem som, em repetição, pausáveis, parados para quem pede "reduzir movimento" (`src/components/comum/Animacao.astro`). Nenhuma GIF.
- Internacionalização nativa do Astro (`astro.config.mjs`): `pt` padrão sem prefixo, `en` em `/en/`.

## Ajustes intencionais em relação ao Figma (manter)
1. Fonte Inter 3.19 (mesma do Figma, para as quebras de linha baterem).
2. Tamanhos de letra exatos do Figma no desktop, centralizados em `identidade.css`.
3. Títulos respeitam as quebras de linha do Figma.
4. Etiquetas (textos em caixa alta) sem espaçamento extra entre letras.
5. "Soluções" alinhado com os outros itens do menu (menu principal a 616px da esquerda).
6. Animações de Portal / Identifique / Mensagem da Home nas posições exatas do Figma.
7. Larguras de títulos ajustadas (Home, Desafio, casos do Portal, Gestão, Saúde Mental, Relatórios).
8. Quebra de linha depois de "doação" no título da doação (Apoie).
9. Seletor de idioma com a mesma tipografia do menu.
10. Cards de números da Home com espaçamento interno menor à direita (25px).
11. Escala proporcional da página entre 1200 e 1728px (script "escala" em `src/layouts/Base.astro`).
12. Coluna "Apoie" do rodapé escondida; parágrafo oculto da seção 9 da Home fora; botões de ano da linha do tempo fora.
13. Vídeo dos "50%" em Saúde Mental (sequência de fotos).
14. Pendências em amarelo para tudo que falta.
15. Transparência: layout da versão 1 do Figma; seção Relatórios inteira no azul do fundo da animação, com texto escuro (`--cor-texto-sobre-cor`, porque o azul-escuro da marca fica abaixo do contraste AA sobre o azul); etiqueta "Quem já apoiou" em azul (`--cor-azul-texto`, versão mais escura do azul médio, pelo mesmo motivo).
16. Sobre nós / Valores: versão 1 (texto aparece ao passar o mouse e o fundo clareia para azul-claro / laranja-claro da identidade; em telas de toque e < 1200px o texto fica sempre visível, já com o fundo claro). Texto sempre no azul-escuro do Figma.
17. Botão "Copiar código Pix" (Apoie): ao passar o mouse fica azul-escuro com texto claro (no Figma ficaria branco e sumiria sobre o cartão branco).
18. Assinatura "Larissa" (Início) na Inter 17,2px (no Figma, Google Sans Flex 18px); mantém as 2 linhas do Figma.
19. Menu principal nunca menor que 12px na tela (escala entre 1200 e 1440px).
20. Espaçamento do bloco "Faça parte do impulso" varia por página, como no Figma (`data-pagina` no `<html>`).
21. Transparência: botão "Seja um apoiador" sem o ícone de copiar do Figma.
