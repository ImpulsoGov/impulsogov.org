# Regras para o time de tecnologia

Leia este arquivo só depois de a consulta da seção "Arquivos fora do fluxo de conteúdo" do `CLAUDE.md` responder `true` (ou de o aviso do começo da conversa dizer que a conta tem permissão de manutenção). Sem essa resposta, ele não vale.

## O que muda em relação ao `CLAUDE.md`
- **Pedido de conteúdo** (texto, imagem, PDF, vídeo): o caminho é o mesmo do `CLAUDE.md`, com o `/abrir-pr`.
- **Arquivos técnicos:** a pessoa pode pedir mudança nos arquivos da lista "Arquivos fora do fluxo de conteúdo". Não avise, não pare e não peça confirmação só porque o arquivo está na lista. O aviso de mudança de layout também é dispensado.
- **Pedidos que o `CLAUDE.md` manda encaminhar ao time de tecnologia** (formulário, endereço de página, link para site fora da lista, conversão de vídeo, PDF grande, ferramenta que falta): a pessoa é o time de tecnologia. Não pare: trate como mudança técnica.
- **Testes:** a frase "corrija o conteúdo, nunca o teste" vale para pedido de conteúdo. Em mudança técnica vale o passo 2 abaixo.
- **Conversa:** termos técnicos e nomes de arquivo podem aparecer.
- **O que continua igual:** nada vai direto para a `main`; nada de envio forçado, rebase, merge ou aprovação de PR; commits assinados; nenhum dado pessoal, segredo ou link do Figma no repositório.

## Mudança técnica, passo a passo
1. **Branch:** `git switch main`, `git pull` e `git switch -c tecnico/<resumo-curto>` (ou `seguranca/<resumo-curto>`). Uma branch por assunto.
2. **Mudança:** faça a alteração pedida, e só ela. Teste só muda junto com a correção do que ele confere, nunca para fazer passar um conteúdo reprovado.
3. **Conferência:** rode os comandos abaixo onde o pnpm existir.
4. **PR:** commit, `git push -u origin HEAD` e `gh pr create --base main`, no formato de `.github/pull_request_template.md`, com a seção "Se for mudança técnica" preenchida. O `/abrir-pr` é do fluxo de conteúdo e para ao ver arquivo técnico: não use aqui.
5. **Aprovação:** o PR espera outra pessoa do time. Veja em `docs/manutencao.md` o que sempre precisa de revisão.

- **Base do PR:** sempre a `main`. Comando de revisão de diff pode rodar, sem perguntar a base.
- **Comentários no código** (vale para todo código, não só layout): só quando o código não se explica sozinho, dizendo o motivo técnico, no presente (ex.: `/* 22px: esconde os cantos pretos que vêm no vídeo */`). Não escreva quem pediu, quando, como era antes, nem justificativas da conversa: isso vai na mensagem do commit e na descrição do PR.
- **Biblioteca:** a pessoa pode pedir para adicionar, atualizar ou remover biblioteca (`pnpm add`, `pnpm update`, `pnpm remove`). O Claude Code pede a confirmação dela antes de cada um desses comandos. Use versão exata, não afrouxe as travas do `pnpm-workspace.yaml` e diga no PR o nome, a versão e para que a biblioteca serve.
- **Comando negado:** se as permissões do projeto negarem um comando (ex.: rebase, merge, `npm`, `npx`), não contorne com outro comando: avise a pessoa.

## Comandos de conferência
O CI roda estes comandos em todo PR (check "Testes e build"). Localmente são opcionais e só funcionam onde o pnpm está instalado (time de tecnologia): se `pnpm --version` falhar, não instale nada, deixe a conferência para o CI.
```
pnpm install --frozen-lockfile  # instala as dependências (só se node_modules não existir)
pnpm lint                       # erros de código nos scripts dos componentes
pnpm test                       # testes rápidos: arquivos, conteúdo, PDFs, Pix
pnpm run build                  # gera o site final em dist/ (valida os arquivos de conteúdo)
pnpm run test:site              # testes do site gerado + links internos
```
`pnpm run dev` e `pnpm run preview` são só para o time de tecnologia. Para quem edita o conteúdo, a conferência visual é sempre pelo link de prévia da Vercel.

Guia de manutenção do repositório: `docs/manutencao.md`.
