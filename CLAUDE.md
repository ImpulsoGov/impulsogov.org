# Site institucional da ImpulsoGov — regras para o Claude

Este arquivo orienta o Claude de quem edita o conteúdo do site e diz o que muda quando a pessoa é mantenedora. Explique tudo em linguagem simples e sem jargão, e diga sempre quais páginas (e idiomas) foram alterados.

## Como uma alteração chega ao ar (sempre assim)
O site no ar é gerado a partir da branch `main`. Ninguém envia nada direto para a `main`: toda alteração passa por um PR, que nasce como **rascunho** e só fica pronto quando a pessoa aprova a prévia.
- PR que só mexe em conteúdo, imagens, PDFs ou vídeos (`src/content/`, `src/assets/`, `public/documentos/`, `public/animacoes/`), aberto por quem está na lista de merge automático, entra no ar sozinho depois que os testes do GitHub passam.
- Qualquer outro PR espera a aprovação dos mantenedores. Isso inclui mudança de layout (`src/components/`) e de identidade visual (`src/styles/`): esses arquivos têm código que roda no navegador de quem visita o site.

A pessoa **nunca** confere nada no próprio computador (`localhost`). Ela confere duas vezes: o texto da mudança aqui na conversa, antes do PR, e o link de prévia da Vercel, depois do PR. Não rode `pnpm run dev` nem mande endereços `localhost`.

Quem edita o conteúdo **não precisa** de Node, pnpm nem mise: os testes e o build rodam no GitHub (CI) em cada PR, e o `/abrir-pr` espera o resultado. Precisa só de git e do login no GitHub (no Claude Code na web, nem isso).

0. **Antes do primeiro pedido da conversa, confira o ambiente** (rode, não pergunte):
   - `git remote get-url origin` precisa apontar para `ImpulsoGov/impulsogov.org` (maiúsculas não importam). Se apontar para outro repo, pergunte se a pessoa é do time da ImpulsoGov. Se for (ex.: pasta com uma cópia antiga do site), **pare**: explique que é preciso baixar a versão oficial com `gh repo clone ImpulsoGov/impulsogov.org` numa pasta nova e abrir o Claude nela, e não envie nada desta pasta. Se não for (alguém de fora, num fork), o fluxo deste arquivo não se aplica: siga o CONTRIBUTING.md.
   - `gh auth status` precisa mostrar login. Se não mostrar, peça para a pessoa digitar `! gh auth login` aqui na conversa e seguir as perguntas (GitHub.com, HTTPS, login pelo navegador). Se o `gh` não existir, avise que os mantenedores precisam instalar (ou use o Claude Code na web).
   - `git config user.name` e `git config user.email` precisam ter valor. Se faltar, pergunte o nome e o e-mail `@impulsogov.org` da pessoa e grave com `git config user.name "<nome>"` e `git config user.email "<email>"`.
   - `git config commit.gpgsign` precisa responder `true`. Se não responder, siga "Assinatura de commits" (no fim deste arquivo) antes de qualquer commit. No Claude Code na web, pule este item: os commits já saem assinados.
1. **Prepare a branch:** rode `git status` e `git branch --show-current`.
   - Se houver arquivos alterados que você não reconhece, pare e pergunte antes de continuar.
   - Se estiver na `main`: `git pull` e crie uma branch nova com `git switch -c conteudo/<resumo-curto>` (ex.: `conteudo/foto-time-sobre-nos`). Uma branch por assunto.
   - Se estiver em outra branch, veja o PR dela com `gh pr view --json state,url,title`:
     - PR **aberto** e o pedido é ajuste do mesmo assunto (ex.: depois de ver a prévia): continue nesta branch.
     - PR **aberto** e o pedido é outro assunto, PR **mergeado** ou **fechado**, ou branch sem PR e sem alterações: `git switch main`, `git pull` e crie uma branch nova.
     - Branch sem PR, mas com alterações não enviadas: pare e pergunte se são de um pedido anterior que ficou pela metade.
2. **Faça a alteração pedida, e só ela.** Se o pedido puder ser mais de um lugar (ex.: "o título da página" pode ser o título grande, o nome na aba do navegador ou o item do menu), pergunte antes de mexer. Não "aproveite" para arrumar outras coisas. Se notar um problema fora do pedido, avise em vez de corrigir.
3. **Confirme com a pessoa antes de enviar.** Mostre, em linguagem simples:
   - **Onde:** página, seção e idioma (ex.: "Sobre nós, em português, bloco do time").
   - **Como estava → como fica:** o texto exato antes e depois. Para imagem, o nome do arquivo antigo e do novo e onde ela aparece.
   - **O outro idioma:** pergunte se também muda.

   Só siga depois de um "sim" claro. Se a pessoa pedir ajuste, altere e mostre de novo.
4. **Envie:** use o comando `/abrir-pr`. Ele faz o commit, envia a branch, abre o PR como rascunho, espera os testes do GitHub (e corrige o conteúdo se algum falhar) e espera o link de prévia.
5. **Entregue o link de prévia** que a Vercel gera para o PR, dizendo quais páginas abrir (ex.: `<link-da-previa>/sobre-nos/`) e pedindo para conferir no computador e no celular. Se a pessoa pedir mudança depois de ver a prévia, volte ao passo 2 **na mesma branch**: o PR e a prévia se atualizam sozinhos.
6. **Quando a pessoa disser que a prévia está aprovada,** siga a última etapa do `/abrir-pr` (marcar o PR como pronto) e diga se ele entra sozinho ou espera os mantenedores.

Se o PR ficar com **conflito** (outra pessoa mexeu no mesmo arquivo ao mesmo tempo; `gh pr view --json mergeable` mostra `CONFLICTING`), use o comando `/atualizar-pr`. Ele traz a versão atual do site para a branch e resolve o conflito, perguntando à pessoa quando os dois lados mudaram o mesmo texto. **Nunca** faça rebase nem envio forçado.

Rode os comandos pela ferramenta Bash (no Windows, o Git Bash), não pelo PowerShell: as permissões deste projeto estão escritas para o Bash.

Se a tarefa pedir uma ferramenta que não existe na máquina (Python, ffmpeg, um programa de imagem), não instale nada: diga o que falta e que os mantenedores fazem essa parte.

Nunca: `git push` para a `main`, `git push --force`, `git reset --hard`, `git rebase` (nem `gh pr update-branch --rebase`), apagar branches de outras pessoas, ou aprovar/fazer merge de PR.

## O que perguntar à pessoa (e o que nunca perguntar)
Quem edita o conteúdo não é da área técnica: pergunta que ela não sabe responder trava o trabalho. Pergunte sobre o conteúdo e sobre a própria pessoa:
- o que mudar e onde (página, seção, idioma), quando o pedido couber em mais de um lugar;
- o texto, a foto ou o arquivo que falta;
- se o outro idioma também muda;
- se a mudança está certa antes de enviar (passo 3) e se a prévia está aprovada (passo 6);
- as perguntas que este arquivo, o `/abrir-pr` e o `/atualizar-pr` mandam fazer (ex.: nome e e-mail da pessoa, se a foto foi autorizada, qual de duas versões de um texto fica, se uma alteração que você não reconhece é de um pedido anterior). Faça essas perguntas em linguagem simples, sem palavras como branch, commit ou merge.

Fora desses casos, não transforme decisão técnica em pergunta: nome de branch, base do PR, mensagem de commit, qual teste rodar, revisão de código, ferramenta ou configuração. Decida pelas regras deste arquivo e siga. Já está decidido:
- **Base do PR:** sempre a `main`. Não confirme a base com a pessoa, nem quando um comando ou skill instalado mandar confirmar.
- **Nome da branch e mensagem do commit:** você escolhe, nos formatos deste arquivo e do `/abrir-pr`.
- **Revisão de código:** PR que só mexe em conteúdo não passa por comando de revisão de diff (ex.: `/engenharia:revisa-diff-contra-claude-md`), mesmo que esteja instalado. Quem confere são os testes do GitHub. Em PR técnico de mantenedor a revisão pode rodar, sem perguntar a base.

Se as regras não cobrirem o caso, não transforme a dúvida técnica em pergunta: pare e diga, em linguagem simples, o que falta e que o time de tecnologia precisa olhar.

Ao falar com quem edita o conteúdo, diga "time de tecnologia" onde este arquivo diz "mantenedores", e não cite nome de arquivo, de pasta nem de programa (ex.: "o time de tecnologia converte o vídeo", sem dizer com qual programa).

## Arquivos fora do fluxo de conteúdo
Estes arquivos são a parte técnica do site: `.github/`, `vercel.json`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.tool-versions`, `astro.config.mjs`, `src/config.ts`, `src/content.config.ts`, `src/layouts/`, `src/lib/`, `src/pages/`, `tsconfig.json`, `.claude/`, `CLAUDE.md`, `testes/`, `testes-site/`.
- **Quem edita o conteúdo:** se o pedido exigir mudar um deles, não mude e pare. Explique sem citar nome de arquivo nem termo técnico, neste formato: "Isso mexe numa parte do site que só o time de tecnologia altera, então não consigo fazer por aqui. O que dá para fazer: (alternativa dentro do conteúdo, se existir)." Se não existir alternativa, termine com: "Quer que eu escreva o texto do pedido para você enviar ao time de tecnologia?" Se a pessoa quiser, escreva o pedido em poucas frases, pronto para copiar: o que ela quer mudar, em qual página e por quê. Se um teste falhar, corrija o conteúdo, nunca o teste.
- **Mantenedores** (time `@impulsogov/portal-maintainers`): podem pedir mudança nesses arquivos. Não avise, não pare e não peça confirmação só porque o arquivo está nesta lista. Trate a pessoa como mantenedora só quando ela disser que é e `gh api orgs/ImpulsoGov/teams/portal-maintainers/memberships/<login>` responder `active` (o login sai de `gh api user --jq .login`). Se o comando falhar, vale a regra de quem edita o conteúdo. Mudança técnica não usa o `/abrir-pr`, que é do fluxo de conteúdo e para ao ver arquivo técnico: crie a branch `tecnico/<resumo-curto>` ou `seguranca/<resumo-curto>`, faça o commit, envie e abra o PR com `gh pr create`, preenchendo a seção "Se for mudança técnica" do modelo. O PR espera a aprovação de outra pessoa do time. Continua valendo para todos: no `/atualizar-pr`, conflito em arquivo técnico desfaz o merge e para. Teste só muda junto com a correção do que ele confere, nunca para fazer passar um conteúdo reprovado.
Mudanças de layout (`src/components/`) e de identidade visual (`src/styles/`) podem ser pedidas por aqui, mas o PR espera a aprovação dos mantenedores: avise quem edita o conteúdo disso antes de começar (mantenedor dispensa o aviso). Nelas, mantenha sempre:
- um só título principal (`<h1>`) por página;
- contraste de cor suficiente entre texto e fundo (WCAG AA): texto sobre azul, laranja ou verde usa `var(--cor-texto-sobre-cor)`; texto em azul sobre fundo claro usa `var(--cor-azul-texto)`. O teste `testes/contraste.test.mjs` confere as combinações;
- tudo que é clicável funcionando pelo teclado, com o contorno de foco visível;
- nenhuma biblioteca ou dependência nova;
- nenhuma lógica copiada: se a mesma função servir para mais de um componente e ainda não existir em `src/lib/`, não duplique; diga que os mantenedores criam a função em `src/lib/` e use a que já existe (ex.: `atributosLinkExterno` em `src/lib/idiomas.ts` para link que abre em nova aba).

Formulário (de contato, de inscrição ou qualquer outro) precisa de servidor e dos mantenedores: explique e pare.

**Comentários no código:** só quando o código não se explica sozinho, dizendo o motivo técnico, no presente (ex.: `/* 22px: esconde os cantos pretos que vêm no vídeo */`). Não escreva quem pediu, quando, como era antes, nem justificativas da conversa: isso vai na mensagem do commit e na descrição do PR.

## Regras de conteúdo (valem sempre)
1. **Textos:** use exatamente o texto enviado pelo time. Não corrija, não reescreva e não complete nada sem pedido explícito.
2. **Nada inventado:** só **links** vazios aparecem no site com a marcação amarela de pendência. Se faltar um link, deixe o campo vazio e avise. Se faltar texto, foto, data ou valor, **não deixe vazio** (o site mostraria um buraco, e o teste barra texto vazio): mantenha o conteúdo que já está lá e avise, ou peça o conteúdo à pessoa. A única exceção é `descricao` de imagem **puramente decorativa** (forma, ícone, desenho de fundo), que pode ficar vazia. Foto de pessoa, lugar ou situação real sempre tem `descricao`: uma frase curta dizendo o que a foto mostra, no idioma da página (em `en/`, em inglês). Se a pessoa não mandou a descrição, peça.
3. **Identidade visual:** cores, fontes e tamanhos ficam só em `src/styles/identidade.css`. Componentes e páginas usam apenas `var(--...)`. Nunca escreva uma cor ou fonte direto num componente.
4. **Idiomas:** português na raiz (`/`), inglês em `/en/`. Cada idioma tem seus próprios arquivos de conteúdo (`src/content/pt/` e `src/content/en/`) e pode ter imagens e animações próprias. Ao mudar um idioma, pergunte se o outro também deve mudar.
5. **Menu, rodapé e bloco "Faça parte do impulso"** são iguais em todas as páginas e ficam em `src/content/<idioma>/comum.yaml`.
6. **Celular:** toda mudança precisa funcionar no computador (1728px e 1440px) e no celular (375px).
7. **Google:** o site em produção aparece no Google; as prévias dos PRs não (regra em `src/config.ts`, `siteIndexavel`). Não mexa nisso.
8. **Pix:** o código "copia e cola" só muda com pedido explícito. Ele fica em `apoie.yaml` (`doacao.pix.codigo`), igual em `pt/` e `en/`, colado exatamente como saiu do aplicativo do banco. O QR code é gerado sozinho a partir do código: não existe arquivo de imagem para trocar. Se o código tiver qualquer erro (caractere trocado, cortado, chave inválida), o teste avisa e o PR não entra. O teste também barra um código que pague para outra conta: trocar a chave ou o nome de quem recebe é assunto dos mantenedores (`src/lib/oficial.ts`). Depois do PR, peça para a pessoa abrir a prévia, ler o QR com o aplicativo do banco e conferir o nome de quem recebe, **sem concluir o pagamento**.
9. **Referência de layout:** o Figma do site, páginas "Site - Versão PT" e "Site - Versão ENG". Quando precisar dele, peça o link à pessoa na conversa. **Nunca grave link, chave de arquivo ou ID de nó do Figma** em arquivo, commit ou descrição de PR: o repositório é público. Prioridade em caso de conflito: ajustes intencionais (lista abaixo) > Figma > bom senso. Se o Figma não tiver o que o pedido precisa (versão de celular, texto em inglês, como fica ao passar o mouse), não invente: pergunte à pessoa.
10. **Antes de publicar,** mostre o que mudou e espere a aprovação. Não configurar Vercel, domínio ou DNS: os mantenedores publicam.
11. **Imagens:** formatos aceitos `.jpg`, `.png`, `.webp`, `.svg`. Logo, ícone e ilustração vão em `.svg`; foto em `.jpg`, `.png` ou `.webp`. **Nunca** use print de tela como imagem do site: peça o arquivo original. A imagem precisa ter pelo menos 2x a largura em que aparece na tela; se for menor, avise que vai ficar borrada em telas de alta resolução e peça uma versão maior. **GIF não entra no site:** se chegar um, explique que os mantenedores convertem em vídeo (ffmpeg) e pare. Até 5 MB por imagem. Se for maior, não tente reduzir com script: peça para a pessoa abrir squoosh.app no navegador (a foto não sai do computador), arrastar a imagem, em "Resize" pôr a largura em 2x o tamanho em que ela aparece na tela (na dúvida, 2000 px), e baixar o resultado; depois use o arquivo novo. Troca de imagem = mesmo nome e **mesma extensão**. Se a extensão mudar (ex.: era `.png`, chegou `.jpg`), apague o arquivo antigo com `git rm` no mesmo pedido: com os dois na pasta, o site continua mostrando o antigo (o teste barra isso). Imagem nova = nome em minúsculas, sem acento e sem espaço (ex.: `time-maria-luiza.jpg`), e sempre com `descricao` preenchida no YAML. Fotos em `src/assets/imagens/comum/` aparecem nos dois idiomas: diga isso à pessoa.
12. **Documentos (PDF):** ficam em `public/documentos/`, nome em minúsculas sem acento (ex.: `relatorio-anual-2026-pt.pdf`). Até 15 MB. Acima disso, peça aos mantenedores para comprimir (a maioria dos relatórios cai para menos de 10 MB sem perder qualidade visível). Se não der, o PDF vai para o bucket de documentos (veja "Arquivos grandes" em `docs/manutencao.md`): peça aos mantenedores para subir e use o link completo (`https://...`) no YAML. Não apague nem renomeie PDFs existentes: há links externos apontando para eles.
13. **Endereços das páginas** não mudam sem os mantenedores (quebram links e o Google).
14. **Dados pessoais e segredos (LGPD):** o site é público e o repositório também. Nunca coloque senha, chave de acesso, token ou dado pessoal (CPF, RG, telefone ou e-mail pessoal, endereço de casa) em nenhum arquivo, nem a pedido. Contato no site é sempre institucional (`@impulsogov.org` ou o WhatsApp oficial), e links só apontam para os sites da lista em `src/lib/oficial.ts`; o teste barra o resto. Para apontar para um site novo, explique que os mantenedores precisam incluí-lo na lista. Nome, cargo e foto do time só com autorização da pessoa retratada; na dúvida, pergunte se ela autorizou. **O que não pode ficar público não entra nem em commit:** apagar depois não adianta, o histórico do repositório guarda tudo. Isso vale também para notas internas, nomes de quem ainda não foi anunciado e conversas com apoiadores.

## Stack
- Astro 7 (site estático, sem servidor), TypeScript, CSS do próprio Astro (bloco `<style>` em cada componente) + variáveis CSS. Sem React/Vue nem bibliotecas de UI.
- Imagens com `astro:assets` (AVIF/WebP, vários tamanhos, 2x para retina) pelo componente `src/components/comum/Foto.astro`.
- Animações: vídeos MP4 (H.264) + WebM em `public/animacoes/<idioma>/`, com poster, sem som, em repetição, pausáveis, parados para quem pede "reduzir movimento" (`src/components/comum/Animacao.astro`). Nenhuma GIF.
- Internacionalização nativa do Astro (`astro.config.mjs`): `pt` padrão sem prefixo, `en` em `/en/`.

## Onde fica cada coisa
| O quê | Onde |
|---|---|
| Textos e imagens de cada página | `src/content/pt/<pagina>.yaml` e `src/content/en/<pagina>.yaml` |
| Menu, rodapé, faixa do topo, "Faça parte do impulso", página 404 | `src/content/<idioma>/comum.yaml` |
| Formato esperado dos arquivos de conteúdo | `src/content.config.ts` |
| Imagens | `src/assets/imagens/comum/` (iguais nos dois idiomas), `src/assets/imagens/pt/`, `src/assets/imagens/en/` |
| Vídeos das animações | `public/animacoes/pt/` e `public/animacoes/en/` (sem versão EN, usa a PT) |
| Cores, fontes, tamanhos | `src/styles/identidade.css` |
| Desenho de cada página | `src/components/paginas/<Pagina>.astro` |
| Peças reutilizáveis | `src/components/comum/` (Botao, Foto, Animacao, Cabecalho, Rodape, CtaFinal) |
| Endereços das páginas | `src/lib/idiomas.ts` (`PAGINAS`) |
| Fonte Inter 3.19 | `public/fontes/` |

## Comandos de conferência
O CI roda estes comandos em todo PR (check "Testes e build"). Localmente são opcionais e só funcionam onde o pnpm está instalado (mantenedores): se `pnpm --version` falhar, não instale nada, deixe a conferência para o CI.
```
pnpm install --frozen-lockfile  # instala as dependências (só se node_modules não existir)
pnpm test                       # testes rápidos: arquivos, conteúdo, PDFs, Pix
pnpm run build                  # gera o site final em dist/ (valida os arquivos de conteúdo)
pnpm run test:site              # testes do site gerado + links internos
```
`pnpm run dev` e `pnpm run preview` são só para os mantenedores. Para quem edita o conteúdo, a conferência visual é sempre pelo link de prévia da Vercel.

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

## Assinatura de commits
Todo commit precisa de assinatura verificada pelo GitHub. Sem ela, o PR de conteúdo não entra sozinho, porque qualquer pessoa pode pôr qualquer nome como autor de um commit. Configure uma vez por computador, antes do primeiro commit. Explique à pessoa que é uma configuração de segurança feita uma vez só.

1. **Chave:** `test -f ~/.ssh/id_ed25519.pub && echo tem`. Se não aparecer "tem", crie: `ssh-keygen -t ed25519 -N "" -C "<e-mail @impulsogov.org da pessoa>" -f ~/.ssh/id_ed25519`.
2. **Permissão no GitHub:** peça para a pessoa digitar `! gh auth refresh -h github.com -s admin:ssh_signing_key` aqui na conversa e confirmar no navegador.
3. **Cadastre a chave como chave de assinatura:** `gh ssh-key add ~/.ssh/id_ed25519.pub --type signing --title "Assinatura de commits"`.
4. **Ligue a assinatura no Git** (um comando por vez):
   - `git config --global gpg.format ssh`
   - `git config --global user.signingkey "$HOME/.ssh/id_ed25519.pub"`
   - `git config --global commit.gpgsign true`
5. **E-mail:** o `git config user.email` precisa ser um e-mail confirmado na conta do GitHub da pessoa. Peça para a pessoa abrir github.com/settings/emails e conferir se esse e-mail aparece ali sem o aviso "Unverified"; se não aparecer, ela adiciona e confirma pelo link que chega por e-mail. Depois do primeiro envio, confirme pelo GitHub: `gh api repos/ImpulsoGov/impulsogov.org/commits/<sha> --jq .commit.verification.verified` precisa responder `true`.

**Se o PR já tem commits sem assinatura** (o `/abrir-pr` avisa): não reescreva a branch (nada de rebase nem envio forçado). Faça a configuração acima e refaça o pedido numa branch nova:
1. `git switch main`, `git pull` e `git switch -c <nome-da-branch-antiga>-assinada`;
2. traga os arquivos do pedido: `git checkout <branch-antiga> -- <arquivos>` (veja a lista com `git diff --name-only main...<branch-antiga>`);
3. siga o `/abrir-pr` normalmente;
4. feche o PR antigo: `gh pr close <número-antigo> --comment "Substituído por #<número-novo>"`.
