---
description: Traz a versão atual do site para a branch do PR e resolve conflitos, sem rebase e sem envio forçado
---

Use quando o PR estiver com conflito (`gh pr view --json mergeable` mostra `CONFLICTING`) ou quando o time de tecnologia pedir para atualizar o PR. Explique em linguagem simples: "outra mudança entrou no site depois que este pedido começou; vou juntar as duas".

**Nunca** use `git rebase`, `gh pr update-branch --rebase`, `git push --force` nem `git reset --hard`. A atualização é sempre um merge da `main` na branch, enviado com push normal.

1. **Confira a branch.** `git branch --show-current` não pode ser `main`. `gh pr view --json state,url,mergeable` precisa mostrar um PR `OPEN`. `git status` precisa estar limpo; se houver alterações não enviadas, termine antes o pedido em andamento (`/abrir-pr`).
2. **Tente atualizar pelo GitHub:** `gh pr update-branch`. Se der certo, rode `git pull` para trazer a atualização e vá para o passo 6.
3. **Se o GitHub recusar por conflito,** junte no computador: `git fetch origin` e depois `git merge origin/main`. Liste os arquivos em conflito com `git diff --name-only --diff-filter=U`.
4. **Resolva cada arquivo em conflito.** No arquivo, cada conflito aparece entre `<<<<<<<` e `>>>>>>>`: a parte de cima é deste pedido, a de baixo é a que já está no site.
   - **Texto (`src/content/`) em trechos diferentes:** mantenha as duas mudanças.
   - **O mesmo texto mudou dos dois lados:** mostre as duas versões à pessoa ("a que está no site" e "a deste pedido") e pergunte qual fica, ou se é uma combinação. Não decida sozinho.
   - **Componente ou estilo (`src/components/`, `src/styles/`):** combine as duas mudanças, mantendo o que cada uma queria fazer. O time de tecnologia revisa o resultado no PR.
   - **Imagem, vídeo ou PDF:** pergunte à pessoa qual versão fica. Para a deste pedido, `git checkout --ours -- <arquivo>`; para a que está no site, `git checkout --theirs -- <arquivo>`.
   - **Arquivo fora dessas pastas** (configuração, `src/lib/`, testes...): desfaça com `git merge --abort`, diga que o time de tecnologia precisa resolver e pare.

   Confira que não sobrou nenhum `<<<<<<<`, `=======` ou `>>>>>>>` nos arquivos.
5. **Conclua o merge:** `git add` nos arquivos resolvidos e `git commit --no-edit`. Envie com `git push -u origin HEAD`.
6. **Espere os testes e a prévia** como nos passos 7 e 8 do `/abrir-pr`, e confira de novo `gh pr view --json mergeable`. Entregue o link de prévia e diga o que foi juntado. Se o PR já estava marcado como pronto, ele volta a seguir sozinho (ou para a aprovação da tecnologia) depois que os testes passarem.
