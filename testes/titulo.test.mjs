/* Formato do título de PR (ferramentas/conferir-titulo.mjs): mudança técnica, mudança de conteúdo e reversão.
 * Roda sem gerar o site:  pnpm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caminho } from './util.mjs';
import { erroTitulo } from '../ferramentas/conferir-titulo.mjs';

test('título técnico: tipo do Conventional Commits, com ou sem escopo', () => {
  for (const titulo of ['fix: corrige o link do rodapé', 'feat(telemetria): conta cliques', 'docs: ajusta o README', 'build!: troca o Node', 'build: bump astro from 7.5.2 to 7.5.3']) {
    assert.equal(erroTitulo(titulo), '', titulo);
  }
});

test('título de conteúdo: "Página: o que mudou"', () => {
  for (const titulo of ['Sobre nós: fotos de 3 pessoas novas do time', 'Home (EN): espaço entre as linhas do título', 'Transparência: relatório anual de 2026']) {
    assert.equal(erroTitulo(titulo), '', titulo);
  }
});

test('título criado pelo botão "Revert" do GitHub', () => {
  assert.equal(erroTitulo('Revert "fix: corrige o link do rodapé"'), '');
});

test('recusa título vazio, sem os dois-pontos, sem descrição e com tipo desconhecido', () => {
  for (const titulo of ['', '   ', 'Animações novas do designer', 'fix:', 'fix:sem espaço', 'feature: tipo que não existe']) {
    assert.notEqual(erroTitulo(titulo), '', `"${titulo}" deveria ser recusado`);
  }
});

test('o workflow passa o título por variável de ambiente, nunca dentro do comando', () => {
  // Título de PR é texto de quem abre o PR: interpolado no "run", viraria comando no runner.
  const yml = readFileSync(caminho('.github/workflows/titulo-pr.yml'), 'utf8').replace(/^\s*#.*$/gm, '');
  const comandos = [...yml.matchAll(/^\s*run:\s*(.+)$/gm)].map((m) => m[1]);
  assert.ok(comandos.length > 0);
  assert.ok(comandos.every((c) => !c.includes('${{')), 'nenhum "run" pode ter ${{ ... }}');
  assert.match(yml, /TITULO:\s*\$\{\{\s*github\.event\.pull_request\.title\s*\}\}/);
  assert.doesNotMatch(yml, /pull_request_target/);
});
