/* Confere o título de um PR. No squash, o título vira a mensagem do commit na main.
 *
 * Quem chama: .github/workflows/titulo-pr.yml, com o título na variável TITULO.
 * Os formatos aceitos são os do CONTRIBUTING.md; os testes ficam em testes/titulo.test.mjs. */
import { fileURLToPath } from 'node:url';

/** Tipos do Conventional Commits (os mesmos do @commitlint/config-conventional). */
export const TIPOS = ['build', 'chore', 'ci', 'docs', 'feat', 'fix', 'perf', 'refactor', 'revert', 'style', 'test'];

const TECNICO = new RegExp(`^(${TIPOS.join('|')})(\\([a-z0-9-]+\\))?!?: \\S`);
/* "Página: o que mudou". Começa com maiúscula, para um tipo escrito errado ("feature: ...") não passar por página. */
const CONTEUDO = /^\p{Lu}[^:]{0,60}: \S/u;
/* Título criado pelo botão "Revert" do GitHub. */
const REVERSAO = /^Revert "/;

/** Por que o título não serve ('' = serve). */
export function erroTitulo(titulo) {
  const t = (titulo ?? '').trim();
  if (!t) return 'o título está vazio';
  if (TECNICO.test(t) || CONTEUDO.test(t) || REVERSAO.test(t)) return '';
  return (
    `"${t}" não segue nenhum dos formatos aceitos.\n` +
    `  Mudança técnica: tipo: descrição (ex.: "fix: corrige o link do rodapé"). Tipos: ${TIPOS.join(', ')}.\n` +
    '  Mudança de conteúdo: Página: o que mudou (ex.: "Sobre nós: fotos de 3 pessoas novas do time").\n' +
    '  Para corrigir, edite o título do PR: o check roda de novo sozinho.'
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const erro = erroTitulo(process.env.TITULO);
  if (erro) {
    console.error(`Título do PR: ${erro}`);
    process.exit(1);
  }
  console.log('Título do PR no formato esperado.');
}
