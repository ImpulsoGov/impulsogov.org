/* Merge automático de PRs de conteúdo: decide, PR por PR, se ele pode entrar sem revisão humana.
 *
 * Também põe o rótulo "layout" nos PRs que mexem em componentes ou estilos (e tira quando deixam de mexer).
 *
 * Quem chama: .github/workflows/merge-automatico.yml, sempre a partir da main (nunca roda código do PR).
 * A decisão (função avaliar) é pura e tem testes em testes/merge.test.mjs.
 * As regras, em português, estão em docs/manutencao.md ("Merge automático"). */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Pastas que entram sozinhas e as extensões aceitas em cada uma.
 *  Precisa bater com as linhas sem dono do .github/CODEOWNERS, uma por pasta e extensão (testes/merge.test.mjs confere).
 *  Componentes e estilos ficam de fora: têm código que roda no build e no navegador. */
export const PERMITIDOS = {
  'src/content/': ['.yaml'],
  'src/assets/': ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg'],
  'public/documentos/': ['.pdf'],
  'public/animacoes/': ['.mp4', '.webm'],
};

/** Rótulo dos PRs que mexem no desenho das páginas ou na identidade visual. */
export const ROTULO_LAYOUT = 'layout';
const PASTAS_LAYOUT = ['src/components/', 'src/styles/'];

/** O PR mexe em layout? Vale para qualquer autor(a) e qualquer nome de branch. */
export const mexeEmLayout = (arquivos) => arquivos.some((a) => PASTAS_LAYOUT.some((p) => a.startsWith(p)));

/** O robô do GitHub Actions, que aprova e liga o merge. */
export const ROBO = 'github-actions[bot]';

const extensao = (arquivo) => (arquivo.includes('.') ? arquivo.slice(arquivo.lastIndexOf('.')) : '');

/** Por que um arquivo não pode entrar sozinho (null = pode). */
export function erroArquivo(arquivo) {
  if (arquivo.includes('..') || arquivo.startsWith('/')) return `caminho estranho: ${arquivo}`;
  const pasta = Object.keys(PERMITIDOS).find((p) => arquivo.startsWith(p));
  if (!pasta) return `${arquivo} pede revisão técnica`;
  const ext = extensao(arquivo);
  // O CODEOWNERS diferencia maiúsculas de minúsculas: "X.PDF" teria dono e o PR ficaria esperando os mantenedores.
  if (ext !== ext.toLowerCase() && PERMITIDOS[pasta].includes(ext.toLowerCase())) return `${arquivo}: a extensão precisa estar em minúsculas (${ext.toLowerCase()})`;
  if (!PERMITIDOS[pasta].includes(ext)) return `${arquivo}: tipo de arquivo não aceito em ${pasta}`;
  return null;
}

/** Devolve o motivo para NÃO fazer o merge automático ('' = pode).
 *  pr: { autor, rascunho, deFork, base, commits: [{ sha, autor, quem, verificado }], envios: [login], arquivos: [caminho] } */
export function avaliar(pr, autoras) {
  const naLista = (login) => autoras.includes(login);
  if (pr.base !== 'main') return `PR aponta para ${pr.base}, não para a main`;
  if (pr.deFork) return 'PR vem de um fork';
  if (!naLista(pr.autor)) return `autor(a) do PR ${pr.autor} fora da lista de merge automático`;
  if (pr.rascunho) return 'PR em rascunho';
  if (pr.commits.length === 0) return 'PR sem commits';
  for (const c of pr.commits) {
    // Assinatura verificada pelo GitHub: sem ela, o autor do commit pode ser qualquer nome.
    if (c.verificado !== true) return `commit ${c.sha.slice(0, 7)} sem assinatura verificada (veja "Assinatura de commits" no CLAUDE.md)`;
    // Commits do Claude Code na web: autor "claude".
    if (c.autor === 'claude' && c.quem === 'claude') continue;
    if (!naLista(c.autor)) return `commit ${c.sha.slice(0, 7)} de ${c.autor ?? 'autor desconhecido'}, fora da lista`;
    // "web-flow" é o próprio GitHub (ex.: botão "Update branch").
    if (c.quem !== 'web-flow' && !naLista(c.quem)) return `commit ${c.sha.slice(0, 7)} enviado por ${c.quem ?? 'desconhecido'}, fora da lista`;
  }
  // Autor de commit pode ser forjado; quem enviou cada push (quem disparou o CI daquele commit), não.
  for (const quem of pr.envios) {
    if (!naLista(quem)) return `branch recebeu envio de ${quem}, fora da lista`;
  }
  if (pr.arquivos.length === 0) return 'PR sem arquivos alterados';
  for (const arquivo of pr.arquivos) {
    const erro = erroArquivo(arquivo);
    if (erro) return erro;
  }
  return '';
}

// ---------- A partir daqui: conversa com o GitHub (só roda no workflow) ----------

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const api = (rota, ...args) => JSON.parse(gh('api', '--paginate', '--slurp', rota, ...args)).flat();

function dadosDoPr(repo, pr) {
  const commits = api(`repos/${repo}/pulls/${pr.number}/commits`).map((c) => ({
    sha: c.sha,
    autor: c.author?.login ?? null,
    quem: c.committer?.login ?? null,
    verificado: c.commit?.verification?.verified === true,
  }));
  const shas = new Set(commits.map((c) => c.sha));
  // Cada push dispara o CI: quem disparou a execução de um commit deste PR é quem enviou aquele commit.
  const envios = api(`repos/${repo}/actions/runs?event=pull_request&branch=${encodeURIComponent(pr.head.ref)}`)
    .flatMap((pagina) => pagina.workflow_runs ?? [])
    .filter((r) => shas.has(r.head_sha))
    .map((r) => r.actor?.login ?? 'desconhecido');
  const arquivos = api(`repos/${repo}/pulls/${pr.number}/files`).flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
  return {
    autor: pr.user.login,
    rascunho: pr.draft,
    deFork: pr.head.repo?.full_name !== repo,
    base: pr.base.ref,
    commits,
    envios: [...new Set(envios)],
    arquivos,
  };
}

function principal() {
  const repo = process.env.GH_REPO;
  const autoras = (process.env.AUTORAS ?? '').split(/\s+/).filter(Boolean);
  if (!repo || autoras.length === 0) throw new Error('Faltam as variáveis GH_REPO e AUTORAS.');
  const linhas = [];
  for (const pr of api(`repos/${repo}/pulls?state=open&base=main`)) {
    const estado = JSON.parse(gh('pr', 'view', String(pr.number), '--json', 'autoMergeRequest,reviews,headRefOid,labels'));
    const ligadoPeloRobo = estado.autoMergeRequest?.enabledBy?.login === ROBO.replace('[bot]', '') || estado.autoMergeRequest?.enabledBy?.login === ROBO;
    const aprovadoNesteCommit = estado.reviews.some(
      (r) => r.state === 'APPROVED' && r.author?.login === ROBO.replace('[bot]', '') && r.commit?.oid === estado.headRefOid,
    );
    let motivo;
    let dados = null;
    try {
      dados = dadosDoPr(repo, pr);
      motivo = avaliar(dados, autoras);
    } catch (erro) {
      motivo = `não foi possível conferir (${erro.message.split('\n')[0]})`;
    }
    // O rótulo acompanha os arquivos: entra quando o PR passa a mexer em layout e sai quando deixa de mexer.
    // Falha no rótulo não muda a decisão do merge.
    let rotulo = '';
    if (dados) {
      const temRotulo = estado.labels.some((l) => l.name === ROTULO_LAYOUT);
      const layout = mexeEmLayout(dados.arquivos);
      try {
        if (layout && !temRotulo) {
          gh('api', '--method', 'POST', `repos/${repo}/issues/${pr.number}/labels`, '-f', `labels[]=${ROTULO_LAYOUT}`);
          rotulo = ' Rótulo "layout" adicionado.';
        } else if (!layout && temRotulo) {
          gh('api', '--method', 'DELETE', `repos/${repo}/issues/${pr.number}/labels/${ROTULO_LAYOUT}`);
          rotulo = ' Rótulo "layout" removido.';
        }
      } catch (erro) {
        rotulo = ` Não foi possível mexer no rótulo "layout" (${erro.message.split('\n')[0]}).`;
      }
    }
    if (motivo === '') {
      if (!aprovadoNesteCommit) {
        gh('pr', 'review', String(pr.number), '--approve', '--body',
          'Aprovado automaticamente: PR só com conteúdo, imagens, PDFs ou vídeos. O merge acontece quando os testes passarem.');
      }
      if (!estado.autoMergeRequest) gh('pr', 'merge', String(pr.number), '--auto', '--squash');
      linhas.push(`- #${pr.number}: aprovado; entra quando os testes passarem.${rotulo}`);
    } else {
      // Só desliga o que o próprio robô ligou: merge automático ligado por uma pessoa não é assunto deste script.
      if (ligadoPeloRobo) gh('pr', 'merge', String(pr.number), '--disable-auto');
      linhas.push(`- #${pr.number}: sem merge automático (${motivo}).${rotulo}`);
    }
  }
  const resumo = linhas.length ? linhas.join('\n') : 'Nenhum PR aberto para a main.';
  console.log(resumo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
