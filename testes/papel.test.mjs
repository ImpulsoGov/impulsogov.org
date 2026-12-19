/* Papel de quem abriu o Claude (.claude/hooks/papel.sh): time de tecnologia ou fluxo de conteúdo.
 * O gh de verdade não é chamado: cada teste põe na frente do PATH um gh de mentira que devolve a resposta combinada
 * e anota quantas vezes foi chamado.
 * Roda sem acessar a internet:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { caminho, listar, rel } from './util.mjs';

const SCRIPT = caminho('.claude/hooks/papel.sh');
const temSh = spawnSync('sh', ['-c', 'exit 0']).status === 0;
const pular = temSh ? false : 'sem "sh" no PATH (rode pelo Git Bash); no GitHub este teste sempre roda';

const RAIZ_LINUX = '/home/pessoa/impulsogov.org';
const RAIZ_WINDOWS = 'C:\\Users\\Pessoa\\impulsogov.org';

/** Roda o script com um gh de mentira. resposta: 'true', 'false' ou 'falha' (gh sai com erro, sem escrever nada). */
function rodar(modo, resposta, { entrada = '', raiz = RAIZ_LINUX } = {}) {
  const pasta = mkdtempSync(join(tmpdir(), 'papel-'));
  const chamadas = join(pasta, 'chamadas');
  const corpo = resposta === 'falha' ? 'exit 1' : `echo ${resposta}`;
  writeFileSync(join(pasta, 'gh'), `#!/bin/sh\necho "$*" >> "$(dirname "$0")/chamadas"\n${corpo}\n`);
  chmodSync(join(pasta, 'gh'), 0o755);
  // No Windows a variável se chama "Path"; em todo lugar, o gh de mentira precisa vir antes do de verdade.
  const env = { ...process.env, CLAUDE_PROJECT_DIR: raiz };
  const nome = Object.keys(env).find((k) => k.toLowerCase() === 'path') ?? 'PATH';
  env[nome] = pasta + delimiter + (env[nome] ?? '');
  const r = spawnSync('sh', [SCRIPT, modo], { input: entrada, env, encoding: 'utf8' });
  return { saida: r.status, texto: r.stdout, erro: r.stderr, consultas: existsSync(chamadas) ? readFileSync(chamadas, 'utf8').trim().split('\n') : [] };
}

/** O que o Claude Code entrega ao gancho antes de usar uma ferramenta (uma linha de JSON). */
const editar = (arquivo, ferramenta = 'Edit') => JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: ferramenta, tool_input: { file_path: arquivo, old_string: 'a', new_string: 'b' } });
const comando = (texto) => JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: texto, description: 'x' } });

const tecnicosDoClaudeMd = () => {
  const linha = readFileSync(caminho('CLAUDE.md'), 'utf8').split('\n').find((l) => l.startsWith('Estes arquivos são a parte técnica do site'));
  return [...linha.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
};

test('papel: a lista de arquivos técnicos do script é a mesma do CLAUDE.md', () => {
  const doScript = readFileSync(SCRIPT, 'utf8').match(/^TECNICOS='([^']+)'$/m)[1].split(' ');
  assert.deepEqual(doScript.toSorted(), tecnicosDoClaudeMd().toSorted());
  assert.ok(doScript.length >= 20, 'lista curta demais: a linha do CLAUDE.md mudou de formato?');
});

test('papel: a consulta é a permissão no repositório, e as regras não citam time do GitHub', () => {
  const consulta = 'gh api repos/ImpulsoGov/impulsogov.org --jq .permissions.maintain';
  assert.ok(readFileSync(caminho('CLAUDE.md'), 'utf8').includes(`\`${consulta}\``));
  const config = JSON.parse(readFileSync(caminho('.claude/settings.json'), 'utf8'));
  assert.ok(config.permissions.allow.includes(`Bash(${consulta})`));
  // O repositório é público: o nome do time fica só onde o GitHub exige (.github/CODEOWNERS).
  const publicos = [caminho('CLAUDE.md'), caminho('README.md'), ...listar(caminho('.claude')), ...listar(caminho('docs'))];
  for (const arquivo of publicos) assert.doesNotMatch(readFileSync(arquivo, 'utf8'), /orgs\/[^/\s]+\/teams\/|@impulsogov\//i, rel(arquivo));
});

test('papel: os ganchos do Claude chamam o script no começo da sessão e antes de editar ou rodar comando', () => {
  const { hooks } = JSON.parse(readFileSync(caminho('.claude/settings.json'), 'utf8'));
  const chamada = (modo) => `sh "$CLAUDE_PROJECT_DIR/.claude/hooks/papel.sh" ${modo}`;
  assert.deepEqual(hooks.SessionStart, [{ hooks: [{ type: 'command', command: chamada('inicio'), timeout: 30 }] }]);
  assert.deepEqual(hooks.PreToolUse, [{ matcher: 'Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell', hooks: [{ type: 'command', command: chamada('trava'), timeout: 30 }] }]);
});

test('papel: no começo da sessão, diz ao Claude o papel conferido e nunca bloqueia', { skip: pular }, () => {
  const tecnologia = rodar('inicio', 'true');
  assert.equal(tecnologia.saida, 0);
  assert.match(tecnologia.texto, /^Papel conferido no GitHub: a conta conectada tem permissão de manutenção/);
  assert.match(tecnologia.texto, /\.claude\/tecnologia\.md/);
  assert.deepEqual(tecnologia.consultas, ['api repos/ImpulsoGov/impulsogov.org --jq .permissions.maintain']);

  const conteudo = rodar('inicio', 'false');
  assert.equal(conteudo.saida, 0);
  assert.match(conteudo.texto, /^Papel conferido no GitHub: a conta conectada não tem permissão de manutenção/);
  assert.doesNotMatch(conteudo.texto, /tecnologia\.md/);

  const semResposta = rodar('inicio', 'falha');
  assert.equal(semResposta.saida, 0);
  assert.match(semResposta.texto, /^Papel não conferido/);
  assert.match(semResposta.texto, /Vale o fluxo de conteúdo/);
});

test('papel: arquivo técnico só passa para quem tem permissão de manutenção', { skip: pular }, () => {
  for (const item of tecnicosDoClaudeMd()) {
    const arquivo = `${RAIZ_LINUX}/${item.endsWith('/') ? `${item}dentro/arquivo.txt` : item}`;
    const barrado = rodar('trava', 'false', { entrada: editar(arquivo) });
    assert.equal(barrado.saida, 2, `conteúdo: ${item}`);
    assert.match(barrado.erro, /^Trava do fluxo de conteúdo: /);
    assert.match(barrado.erro, /não tem permissão de manutenção/);
    assert.equal(barrado.texto, '');
  }
  for (const arquivo of ['vercel.json', 'src/lib/oficial.ts', '.claude/settings.json']) {
    const liberado = rodar('trava', 'true', { entrada: editar(`${RAIZ_LINUX}/${arquivo}`) });
    assert.equal(liberado.saida, 0, arquivo);
    assert.equal(liberado.erro, '');
  }
});

test('papel: sem resposta do GitHub, o arquivo técnico fica travado', { skip: pular }, () => {
  const r = rodar('trava', 'falha', { entrada: editar(`${RAIZ_LINUX}/vercel.json`) });
  assert.equal(r.saida, 2);
  assert.match(r.erro, /o GitHub não respondeu à consulta de permissão/);
  // Resposta que não é "true" nem "false" (ex.: página de erro) também não libera.
  assert.equal(rodar('trava', '"<html>true</html>"', { entrada: editar(`${RAIZ_LINUX}/vercel.json`) }).saida, 2);
});

test('papel: conteúdo e arquivos de fora do repositório passam sem consultar o GitHub', { skip: pular }, () => {
  const livres = [
    `${RAIZ_LINUX}/src/content/pt/inicio.yaml`,
    `${RAIZ_LINUX}/src/assets/fotos/equipe.jpg`,
    `${RAIZ_LINUX}/src/components/Botao.astro`,
    `${RAIZ_LINUX}/src/styles/global.css`,
    `${RAIZ_LINUX}/public/documentos/estatuto.pdf`,
    `${RAIZ_LINUX}/src/content/pt/package.json`, // só o package.json da raiz é técnico
    `${RAIZ_LINUX}/src/assets/testes/foto.png`,
    '/home/pessoa/outro-projeto/vercel.json',
    '/home/pessoa/impulsogov.org-copia/vercel.json',
  ];
  for (const arquivo of livres) {
    const r = rodar('trava', 'false', { entrada: editar(arquivo) });
    assert.equal(r.saida, 0, arquivo);
    assert.deepEqual(r.consultas, [], arquivo);
  }
});

test('papel: reconhece o caminho do Windows, as outras ferramentas de edição e maiúsculas trocadas', { skip: pular }, () => {
  const casos = [
    [editar(`${RAIZ_WINDOWS}\\vercel.json`), RAIZ_WINDOWS],
    [editar(`${RAIZ_WINDOWS}\\src\\lib\\oficial.ts`, 'Write'), RAIZ_WINDOWS],
    [editar('c:\\users\\pessoa\\IMPULSOGOV.ORG\\.github\\workflows\\ci.yml'), RAIZ_WINDOWS],
    [editar('C:/Users/Pessoa/impulsogov.org/claude.md'), '/c/Users/Pessoa/impulsogov.org'],
    [editar(`${RAIZ_WINDOWS}\\Package.JSON`, 'MultiEdit'), `${RAIZ_WINDOWS}\\`],
    [JSON.stringify({ tool_name: 'NotebookEdit', tool_input: { notebook_path: `${RAIZ_LINUX}/testes/caderno.ipynb` } }), RAIZ_LINUX],
    [JSON.stringify({ tool_name: 'Write', tool_input: { file_path: `${RAIZ_LINUX}/CLAUDE.md`, content: 'cita "file_path": "x" e\nquebra de linha' } }, null, 2), RAIZ_LINUX],
    [editar(`${RAIZ_LINUX}/src/content/../lib/oficial.ts`), RAIZ_LINUX],
    [editar('vercel.json'), RAIZ_LINUX],
  ];
  for (const [entrada, raiz] of casos) {
    assert.equal(rodar('trava', 'false', { entrada, raiz }).saida, 2, entrada);
    assert.equal(rodar('trava', 'true', { entrada, raiz }).saida, 0, entrada);
  }
  assert.equal(rodar('trava', 'false', { entrada: editar(`${RAIZ_WINDOWS}\\src\\content\\pt\\inicio.yaml`), raiz: RAIZ_WINDOWS }).saida, 0);
});

test('papel: adicionar, atualizar ou remover biblioteca só passa para quem tem permissão de manutenção', { skip: pular }, () => {
  const barrados = ['pnpm add astro', 'pnpm add -D oxlint@1.0.0', 'pnpm update', 'pnpm up astro', 'pnpm remove yaml', 'pnpm rm yaml', 'pnpm uninstall yaml', 'cd site && pnpm  add x', 'git status\npnpm add x', 'git status;pnpm remove x'];
  for (const texto of barrados) {
    const r = rodar('trava', 'false', { entrada: comando(texto) });
    assert.equal(r.saida, 2, texto);
    assert.match(r.erro, /adicionar, atualizar ou remover biblioteca/);
    assert.equal(rodar('trava', 'true', { entrada: comando(texto) }).saida, 0, texto);
    assert.equal(rodar('trava', 'falha', { entrada: comando(texto) }).saida, 2, texto);
  }
});

test('papel: os outros comandos passam sem consultar o GitHub', { skip: pular }, () => {
  const livres = ['pnpm test', 'pnpm run build', 'pnpm install --frozen-lockfile', 'pnpm lint', 'pnpm run test:site', 'git status', 'git add src/content/pt/inicio.yaml', 'gh pr create --base main', 'node ferramentas/conferir-links.mjs', 'pnpm run update-fotos', 'ls node_modules/.pnpm/add'];
  for (const texto of livres) {
    const r = rodar('trava', 'false', { entrada: comando(texto) });
    assert.equal(r.saida, 0, texto);
    assert.deepEqual(r.consultas, [], texto);
  }
  const vazio = rodar('trava', 'false', { entrada: '' });
  assert.equal(vazio.saida, 0);
  assert.deepEqual(vazio.consultas, []);
});

test('papel: chamado sem modo, o script avisa e não consulta nada', { skip: pular }, () => {
  const r = rodar('', 'true');
  assert.equal(r.saida, 1);
  assert.match(r.erro, /^uso: /);
  assert.deepEqual(r.consultas, []);
});
