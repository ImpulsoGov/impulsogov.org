#!/bin/sh
# Papel de quem abriu o Claude neste repositório: time de tecnologia ou fluxo de conteúdo.
#
# Quem chama: os ganchos de .claude/settings.json.
#   sh .claude/hooks/papel.sh inicio   começo da sessão: escreve o papel para o Claude ler.
#   sh .claude/hooks/papel.sh trava    antes de editar arquivo ou rodar comando: barra a mudança técnica
#                                      de quem não tem permissão de manutenção.
#
# O papel vem do GitHub: a conta conectada no gh tem ou não permissão de manutenção (Maintain ou Admin)
# neste repositório. Sem resposta do GitHub (sem login, sem rede, gh ausente), vale o fluxo de conteúdo.
#
# Só shell e gh: quem edita o conteúdo não tem Node, Python nem jq instalados.
# Regras em português: docs/manutencao.md ("Fluxo do Claude para conteúdo"). Testes: testes/papel.test.mjs.

REPOSITORIO='ImpulsoGov/impulsogov.org'

# Igual à lista da seção "Arquivos fora do fluxo de conteúdo" do CLAUDE.md (testes/papel.test.mjs confere).
# Item terminado em "/" é pasta; os outros são arquivos na raiz ou no caminho exato.
TECNICOS='.github/ vercel.json package.json pnpm-lock.yaml pnpm-workspace.yaml .tool-versions astro.config.mjs src/config.ts src/content.config.ts src/layouts/ src/lib/ src/pages/ tsconfig.json .oxlintrc.json .lighthouserc.json .claude/ CLAUDE.md testes/ testes-site/ testes-navegador/ playwright.config.mjs ferramentas/'

# Escreve "tecnologia", "conteudo" ou "desconhecido" (o GitHub não respondeu).
papel() {
  # Só o timeout do coreutils serve: o do Windows tem o mesmo nome e outra função.
  if timeout --version >/dev/null 2>&1; then
    resposta=$(timeout 15 gh api "repos/$REPOSITORIO" --jq .permissions.maintain 2>/dev/null | tr -d ' \r\n')
  else
    resposta=$(gh api "repos/$REPOSITORIO" --jq .permissions.maintain 2>/dev/null | tr -d ' \r\n')
  fi
  case "$resposta" in
    true) echo tecnologia ;;
    false) echo conteudo ;;
    *) echo desconhecido ;;
  esac
}

# Caminho em um formato só: barras para a frente, "c:/" em vez de "/c/", minúsculas, sem barra no fim.
# Minúsculas porque Windows e macOS não diferenciam "CLAUDE.md" de "claude.md".
normal() {
  printf '%s' "$1" | sed -e 's#\\\\#/#g' -e 's#\\#/#g' -e 's#//*#/#g' -e 's#^/\([a-zA-Z]\)/#\1:/#' -e 's#/$##' | tr '[:upper:]' '[:lower:]'
}

# Deixa passar quem é do time de tecnologia; para os outros, barra e explica ao Claude (a saída 2 bloqueia a ação).
conferir() {
  quem=$(papel)
  [ "$quem" = tecnologia ] && exit 0
  if [ "$quem" = desconhecido ]; then
    motivo='o GitHub não respondeu à consulta de permissão (sem login no gh, sem rede ou gh não instalado). Se a pessoa for do time de tecnologia, peça para ela conferir o login com "gh auth status" e tente de novo'
  else
    motivo='a conta conectada no GitHub não tem permissão de manutenção neste repositório'
  fi
  {
    echo "Trava do fluxo de conteúdo: $1 faz parte da área técnica do site, e $motivo."
    echo 'Não tente fazer a mesma mudança por outro comando ou outra ferramenta.'
    echo 'Siga o passo 3 da seção "Arquivos fora do fluxo de conteúdo" do CLAUDE.md.'
  } >&2
  exit 2
}

case "${1:-}" in
  inicio)
    case "$(papel)" in
      tecnologia)
        echo 'Papel conferido no GitHub: a conta conectada tem permissão de manutenção neste repositório (time de tecnologia). Antes de uma mudança técnica, leia .claude/tecnologia.md.'
        ;;
      conteudo)
        echo 'Papel conferido no GitHub: a conta conectada não tem permissão de manutenção neste repositório. Vale o fluxo de conteúdo do CLAUDE.md; os arquivos técnicos ficam travados.'
        ;;
      *)
        echo 'Papel não conferido: o GitHub não respondeu à consulta de permissão (sem login no gh, sem rede ou gh não instalado). Vale o fluxo de conteúdo do CLAUDE.md até a consulta responder.'
        ;;
    esac
    exit 0
    ;;

  trava)
    entrada=$(cat)
    case "$entrada" in
      *'"file_path"'* | *'"notebook_path"'*)
        bruto=$(printf '%s' "$entrada" | sed -nE 's/.*"(file_path|notebook_path)"[[:space:]]*:[[:space:]]*"((\\.|[^"\\])*)".*/\2/p' | head -n 1)
        arquivo=$(normal "$bruto")
        raiz=$(normal "${CLAUDE_PROJECT_DIR:-$(pwd)}")
        case "$arquivo" in
          */../* | */..) conferir 'um caminho com ".."' ;;
          "$raiz"/*) relativo=${arquivo#"$raiz"/} ;;
          /* | [a-z]:/*) exit 0 ;; # fora do repositório: não é assunto desta trava
          *) relativo=$arquivo ;;
        esac
        tecnico=''
        for item in $(printf '%s' "$TECNICOS" | tr '[:upper:]' '[:lower:]'); do
          case "$item" in
            */) case "$relativo" in "$item"*) tecnico=$item ;; esac ;;
            *) [ "$relativo" = "$item" ] && tecnico=$item ;;
          esac
        done
        [ -n "$tecnico" ] || exit 0
        conferir "$relativo"
        ;;

      *pnpm*)
        # Adicionar, atualizar ou remover biblioteca muda package.json e pnpm-lock.yaml.
        printf '%s' "$entrada" | sed -e 's/\\[ntr]/ /g' |
          grep -Eq '(^|[^[:alnum:]_./-])pnpm[[:space:]]+(add|update|up|upgrade|remove|rm|uninstall|un)([^[:alnum:]_-]|$)' || exit 0
        conferir 'adicionar, atualizar ou remover biblioteca'
        ;;
    esac
    exit 0
    ;;

  *)
    echo 'uso: sh .claude/hooks/papel.sh inicio|trava' >&2
    exit 1
    ;;
esac
