/* Alerta de publicação que falhou (ferramentas/avaliar-publicacao.mjs): quando abre, quando fecha e o que escreve.
 * Roda sem acessar a internet:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho } from './util.mjs';
import { decidir, textoDoAlerta } from '../ferramentas/avaliar-publicacao.mjs';

const MAIN = 'a'.repeat(40);
const OUTRO = 'b'.repeat(40);
const aviso = (extra = {}) => ({ context: 'Vercel', state: 'failure', sha: MAIN, sender: { login: 'vercel[bot]' }, target_url: 'https://vercel.com/time/projeto/AbC123', description: 'Deployment has failed', ...extra });

test('publicação: falha no commit da ponta da main abre o alerta; sucesso fecha', () => {
  assert.equal(decidir(aviso(), MAIN), 'abrir');
  assert.equal(decidir(aviso({ state: 'error' }), MAIN), 'abrir');
  assert.equal(decidir(aviso({ state: 'success' }), MAIN), 'fechar');
  assert.equal(decidir(aviso({ state: 'pending' }), MAIN), 'nada');
});

test('publicação: prévia de PR, commit antigo e aviso de outra origem não mexem no alerta', () => {
  // Prévia de PR ou commit que já não é a ponta da main (um aviso atrasado não fecha o alerta do commit atual).
  assert.equal(decidir(aviso({ sha: OUTRO }), MAIN), 'nada');
  assert.equal(decidir(aviso({ sha: OUTRO, state: 'success' }), MAIN), 'nada');
  // Outro aviso (CI, por exemplo) ou o mesmo nome escrito por outra conta.
  assert.equal(decidir(aviso({ context: 'Testes e build' }), MAIN), 'nada');
  assert.equal(decidir(aviso({ sender: { login: 'alguem' } }), MAIN), 'nada');
  assert.equal(decidir(aviso({ sender: undefined }), MAIN), 'nada');
  // Sem saber qual é o commit da main, não faz nada.
  assert.equal(decidir(aviso(), ''), 'nada');
  assert.equal(decidir(aviso(), undefined), 'nada');
  assert.equal(decidir(undefined, MAIN), 'nada');
});

test('publicação: o alerta traz o commit, o registro da Vercel e a menção ao time, sem repassar texto perigoso', () => {
  assert.deepEqual(textoDoAlerta(aviso(), 'org/site', '@org/time').split('\n'), [
    'A publicação do site falhou no commit aaaaaaa da `main`. A versão anterior continua no ar, e nada novo é publicado até o conserto.',
    '',
    `- Commit: https://github.com/org/site/commit/${MAIN}`,
    '- Registro do build na Vercel: https://vercel.com/time/projeto/AbC123',
    '- Mensagem da Vercel: Deployment has failed',
    '',
    'O erro costuma ser um teste ou o build: o registro da Vercel mostra qual. Como voltar atrás uma publicação: `docs/manutencao.md`.',
    '',
    'Aviso para @org/time.',
  ]);
  // Endereço que não é da Vercel não entra; menção, código e HTML na mensagem são neutralizados;
  // a menção ao time só é aceita no formato @conta ou @organizacao/time.
  const estranho = textoDoAlerta(aviso({ target_url: 'https://outro.exemplo/x', description: 'oi @alguem `x` <img src=x>\n# titulo [link](http://x)' }), 'org/site', 'texto livre @a @b').split('\n');
  assert.deepEqual(estranho.slice(2), [
    `- Commit: https://github.com/org/site/commit/${MAIN}`,
    '- Mensagem da Vercel: oi alguem x img src=x # titulo link (http://x)',
    '',
    'O erro costuma ser um teste ou o build: o registro da Vercel mostra qual. Como voltar atrás uma publicação: `docs/manutencao.md`.',
  ]);
  // Sem endereço e sem mensagem, as duas linhas somem (não aparece "undefined").
  assert.equal(textoDoAlerta(aviso({ target_url: undefined, description: undefined }), 'org/site').split('\n').length, 5);
});

test('o workflow de publicação só age no aviso da Vercel e não põe dado do aviso dentro de comando', () => {
  const yml = readFileSync(caminho('.github/workflows/publicacao.yml'), 'utf8').replace(/^\s*#.*$/gm, '');
  assert.match(yml, /if: github\.event\.context == 'Vercel' && github\.event\.state != 'pending'/);
  assert.match(yml, /issues: write/);
  // Quem é avisado fica nas configurações do repositório, não no arquivo.
  assert.match(yml, /AVISAR: \$\{\{ vars\.TIME_DOS_ALERTAS \}\}/);
  const comandos = [...yml.matchAll(/^\s+run: \|\n((?:\s{10,}.*\n?)+)/gm)].map((m) => m[1]).join('\n');
  assert.ok(comandos.includes('node ferramentas/avaliar-publicacao.mjs'));
  assert.doesNotMatch(comandos, /\$\{\{/, 'expressão ${{ }} dentro de run: vira parte do comando');
  assert.doesNotMatch(yml, /github\.event\.(description|target_url|branches|commit)/);
});
