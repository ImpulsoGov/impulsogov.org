---
description: Envia a alteração já aprovada na conversa, abre o Pull Request como rascunho, espera os testes e devolve o link de prévia; depois da prévia aprovada, marca o PR como pronto
---

Use este comando só depois de a pessoa ter confirmado, na conversa, como a mudança vai ficar (passo 3 do `CLAUDE.md`). Explique cada etapa em linguagem simples, sem jargão. A pessoa não confere nada em `localhost` e não precisa ter Node nem pnpm: os testes rodam no GitHub. O que ela recebe no fim é o link de prévia.

1. **Confira o destino.** `git remote get-url origin` precisa apontar para `ImpulsoGov/impulsogov.org`. Se não apontar, **pare** e siga o passo 0 do `CLAUDE.md`: nada pode ser enviado desta pasta.
2. **Confira a branch.** Rode `git branch --show-current`. Se for `main`, crie antes uma branch `conteudo/<resumo-curto>` (ou `layout/<resumo-curto>`, se a alteração mexe em `src/components/` ou `src/styles/`) com `git switch -c` (as alterações ainda não commitadas vão junto).
3. **Confira os arquivos.** Rode `git status` e `git diff --stat`. Só podem ter mudado os arquivos da alteração confirmada. Se aparecer algum arquivo da lista "Arquivos fora do fluxo de conteúdo" do `CLAUDE.md`, pare e avise.
4. **Commit.** `git add` só nos arquivos da alteração (nunca `git add -A` às cegas). Mensagem curta em português, no formato `Página: o que mudou`, que descreva o que mudou para quem lê o site (ex.: `Sobre nós: fotos de 3 pessoas novas do time`).
5. **Envie:** `git push -u origin HEAD`.
6. **PR.** Se já existir PR aberto desta branch (`gh pr view --json url,state`), não abra outro: o envio já atualizou o PR e a prévia. Senão, abra **como rascunho** com `gh pr create --draft --base main --title "<mensagem do commit>" --body "<texto>"`, com o texto direto no comando (não crie arquivo dentro da pasta do site), no formato de `.github/pull_request_template.md`:
   - O que mudou (por página e idioma) e a origem do pedido, sem nomes de pessoas nem de documentos internos (o PR é público).
   - Em "Conferido", marque o que a pessoa confirmou na conversa (o texto); a conferência da prévia fica para ela marcar.
   - Pendências conhecidas (itens em amarelo que ficaram).

   Se o `gh` não estiver disponível ou logado, use a forma de abrir PR do próprio ambiente (no Claude Code na web, a integração com o GitHub). Se nenhuma existir, mostre o link que o `git push` imprimiu e o texto pronto para colar.
7. **Espere os testes do GitHub** (costumam levar de 1 a 4 minutos). Diga à pessoa que está esperando a conferência automática. Espere com `gh pr checks --watch --interval 30` (rode com tempo limite de 10 minutos; ele termina sozinho quando todos acabam, com erro se algum falhou). Depois leia o resultado com `gh pr checks --json name,state,link`:
   - **"Testes e build"** com `FAILURE`: pegue o número da execução no `link` (o trecho depois de `/runs/`) e leia o erro com `gh run view <número> --log-failed`. A mensagem diz o arquivo e como resolver. Se for conteúdo, corrija, mostre à pessoa o que mudou se o texto mudar, faça novo commit e `git push -u origin HEAD`, e volte a esperar. Se não for conteúdo (erro de instalação, de configuração, de rede), não tente consertar: diga que os mantenedores vão olhar o PR. Nunca altere os testes para fazê-los passar. Linhas com `AVISO` não bloqueiam; conte para a pessoa só as das páginas que você alterou.
   - **"Título do PR"** com `FAILURE`: o título não está no formato `Página: o que mudou`. Corrija com `gh pr edit --title "<título novo>"` e volte a esperar; não precisa de novo commit.
   - **"TruffleHog"** com `FAILURE`: a varredura achou algo parecido com senha, token ou chave nos arquivos enviados. **Pare**, diga isso à pessoa sem repetir o valor encontrado e avise que os mantenedores precisam tratar (apagar o arquivo não basta, porque ele já foi enviado). Não tente contornar.
   - Todos com `SUCCESS` (o check "Vercel" indica que a prévia está pronta): siga.
8. **Pegue o link de prévia** (um comando só, sem `|`):
   ```bash
   gh pr view --json comments --jq '[.comments[] | select(.author.login == "vercel") | .body | scan("https://[a-z0-9.-]+\\.vercel\\.app")] | first'
   ```
   Se o check "Vercel" falhou, não entregue o link: diga que a prévia falhou e que os mantenedores vão olhar o PR.
9. **Confira se há conflito:** `gh pr view --json mergeable`. Se for `CONFLICTING`, explique que outra alteração mexeu no mesmo arquivo e siga o `/atualizar-pr` antes de entregar a prévia.
10. **Responda à pessoa** com:
    - o **link de prévia** e os endereços das páginas alteradas dentro dele (ex.: `<link>/sobre-nos/`, `<link>/en/about-us/`), para abrir no computador e no celular;
    - o **link do PR**;
    - um lembrete: o PR está como rascunho e nada vai para o ar até a pessoa dizer que a prévia está aprovada; se quiser ajustar algo, é só pedir aqui que a prévia se atualiza.

    Se os testes ou a prévia não terminarem em 10 minutos, entregue o link do PR e diga que o link de prévia vai aparecer lá, num comentário da Vercel.

11. **Quando a pessoa disser que a prévia está aprovada** (nesta conversa ou numa nova, na mesma branch), marque o PR como pronto: `gh pr ready`. Os testes rodam de novo; espere com `gh pr checks --watch --interval 30` (tempo limite de 10 minutos), espere mais um minuto e rode `gh pr view --json autoMergeRequest,reviewDecision,mergeable`:
    - `autoMergeRequest` preenchido: o PR foi aprovado automaticamente e entra no ar sozinho quando os testes terminarem (alguns minutos). Diga isso à pessoa.
    - `autoMergeRequest` vazio: se o PR só mexe em `src/content/`, `src/assets/`, `public/documentos/` ou `public/animacoes/`, espere mais dois minutos e confira de novo (a aprovação automática roda logo depois dos testes e, por garantia, a cada 15 minutos). Se continuar vazio, confira as assinaturas: `gh api repos/ImpulsoGov/impulsogov.org/pulls/<número>/commits --jq '[.[] | select(.commit.verification.verified | not) | .sha[0:7]]'`. Se a lista não vier vazia, siga "Assinatura de commits" no `CLAUDE.md`. Se as assinaturas estiverem certas, ou se o PR mexe em layout, estilos ou qualquer outro arquivo, diga que o PR está pronto e espera a aprovação dos mantenedores.
    - `mergeable` `CONFLICTING`: siga o `/atualizar-pr`.

    Se a pessoa quiser mudar algo depois de marcar como pronto, rode `gh pr ready --undo` antes de qualquer ajuste: o PR volta a rascunho e não entra no ar sozinho no meio da mudança.

Não faça merge, não aprove o PR e não envie nada para a `main`.
