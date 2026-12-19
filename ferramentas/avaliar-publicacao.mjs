/* Alerta de publicação que falhou: lê o aviso que a Vercel deixa em cada commit (status "Vercel") e decide
 * se abre ou fecha a issue de alerta.
 *
 * Quem chama: .github/workflows/publicacao.yml. A decisão (função decidir) e o texto do alerta (função textoDoAlerta)
 * são puros e têm testes em testes/publicacao.test.mjs. */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Nome do aviso (status) e a conta que o escreve. Outro aviso com o mesmo nome, vindo de outra conta, não conta. */
export const AVISO_DA_VERCEL = { contexto: 'Vercel', conta: 'vercel[bot]' };

/** O que fazer com um aviso: 'abrir' (a publicação da main falhou), 'fechar' (a main foi publicada) ou 'nada'.
 *  Só vale o aviso do commit que está na ponta da main: prévia de PR e commit antigo são ignorados, para um
 *  aviso atrasado de um commit anterior não fechar o alerta do commit atual. */
export function decidir(evento, shaDaMain) {
  if (evento?.context !== AVISO_DA_VERCEL.contexto || evento.sender?.login !== AVISO_DA_VERCEL.conta) return 'nada';
  if (!/^[0-9a-f]{40}$/.test(shaDaMain ?? '') || evento.sha !== shaDaMain) return 'nada';
  if (evento.state === 'failure' || evento.state === 'error') return 'abrir';
  if (evento.state === 'success') return 'fechar';
  return 'nada';
}

/** Texto vindo do aviso, sem o que o GitHub interpretaria: menção, código, HTML e quebra de linha. */
const limpar = (texto, max = 200) => String(texto ?? '').replace(/[@`<>[\]\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** Texto da issue (ou do comentário) de alerta. "avisar" é quem recebe a menção, ex.: @organizacao/time. */
export function textoDoAlerta(evento, repositorio, avisar) {
  const linhas = [
    `A publicação do site falhou no commit ${evento.sha.slice(0, 7)} da \`main\`. A versão anterior continua no ar, e nada novo é publicado até o conserto.`,
    '',
    `- Commit: https://github.com/${repositorio}/commit/${evento.sha}`,
  ];
  // Só link da própria Vercel: o endereço vem do aviso e vai para uma issue pública.
  if (/^https:\/\/vercel\.com\/[\w./-]+$/.test(evento.target_url ?? '')) linhas.push(`- Registro do build na Vercel: ${evento.target_url}`);
  const descricao = limpar(evento.description);
  if (descricao) linhas.push(`- Mensagem da Vercel: ${descricao}`);
  linhas.push('', 'O erro costuma ser um teste ou o build: o registro da Vercel mostra qual. Como voltar atrás uma publicação: `docs/manutencao.md`.');
  if (/^@[\w-]+(\/[\w-]+)?$/.test(avisar ?? '')) linhas.push('', `Aviso para ${avisar}.`);
  return linhas.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const evento = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const acao = decidir(evento, process.env.SHA_DA_MAIN);
  console.log(`${evento.context} ${evento.state} em ${evento.sha}: ${acao}`);
  if (acao === 'abrir') writeFileSync('corpo.md', textoDoAlerta(evento, process.env.GITHUB_REPOSITORY, process.env.AVISAR));
  if (acao === 'fechar') writeFileSync('corpo.md', `A \`main\` voltou a ser publicada: https://github.com/${process.env.GITHUB_REPOSITORY}/commit/${evento.sha}`);
  appendFileSync(process.env.GITHUB_OUTPUT, `acao=${acao}\n`);
}
