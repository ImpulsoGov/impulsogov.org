/* Resume os relatórios do Lighthouse (arquivos lhr-*.json) numa tabela: nota de cada categoria por página,
 * as medidas de velocidade e as auditorias reprovadas.
 *
 * Cada página é medida mais de uma vez e a tabela mostra a medição de desempenho mediano: a primeira medição
 * da execução sai mais lenta que as seguintes (o Chrome acabou de abrir pela primeira vez na máquina), e uma
 * medição só por página deixava a primeira da lista com nota mais baixa que a real.
 *
 * Quem chama: .github/workflows/lighthouse.yml, depois de medir o site gerado em dist/.
 * Uso: node ferramentas/resumir-lighthouse.mjs <pasta dos relatórios>   (padrão: .lighthouseci) */
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MEDIDAS = ['largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift'];

const nota = (categoria) => (categoria?.score == null ? '–' : String(Math.round(categoria.score * 100)));

/** Auditorias com nota abaixo de 1 que contam para a categoria (peso maior que zero). */
function reprovadas(relatorio, categoria) {
  return (relatorio.categories[categoria]?.auditRefs ?? [])
    .filter((ref) => ref.weight > 0 && relatorio.audits[ref.id]?.score != null && relatorio.audits[ref.id].score < 1)
    .map((ref) => relatorio.audits[ref.id].title);
}

/** De várias medições da mesma página, fica a de nota de desempenho mediana. */
export function medianas(relatorios) {
  const porPagina = Map.groupBy(relatorios, (r) => new URL(r.finalDisplayedUrl).pathname);
  return [...porPagina.values()].map((medicoes) => {
    const porNota = medicoes.toSorted((a, b) => (a.categories.performance?.score ?? 0) - (b.categories.performance?.score ?? 0));
    return porNota[Math.floor((porNota.length - 1) / 2)];
  });
}

/** Monta o resumo em Markdown a partir dos relatórios já lidos. */
export function resumir(relatorios) {
  if (!relatorios.length) return '### Lighthouse\nNenhum relatório encontrado.\n';
  const ordenados = medianas(relatorios).toSorted((a, b) => a.finalDisplayedUrl.localeCompare(b.finalDisplayedUrl));
  const categorias = Object.keys(ordenados[0].categories);
  const cabecalho = ['Página', ...categorias.map((c) => ordenados[0].categories[c].title), 'LCP', 'TBT', 'CLS'];
  const linhas = ordenados.map((r) => [
    new URL(r.finalDisplayedUrl).pathname,
    ...categorias.map((c) => nota(r.categories[c])),
    ...MEDIDAS.map((m) => r.audits[m]?.displayValue ?? '–'),
  ]);
  const tabela = [cabecalho, cabecalho.map(() => '---'), ...linhas].map((l) => `| ${l.join(' | ')} |`).join('\n');
  const detalhes = ordenados.flatMap((r) =>
    categorias
      .filter((c) => c !== 'performance')
      .flatMap((c) => reprovadas(r, c).map((titulo) => `- ${new URL(r.finalDisplayedUrl).pathname} (${r.categories[c].title}): ${titulo}`)),
  );
  const reprovacoes = detalhes.length ? `\n\n**Auditorias reprovadas**\n${detalhes.join('\n')}` : '';
  const vezes = Math.round(relatorios.length / ordenados.length);
  const titulo = vezes > 1 ? `mediana de ${vezes} medições por página` : 'uma medição por página';
  return `### Lighthouse (celular, site gerado em dist/, ${titulo})\n${tabela}${reprovacoes}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pasta = process.argv[2] ?? '.lighthouseci';
  const arquivos = existsSync(pasta) ? readdirSync(pasta).filter((a) => /^lhr-.*\.json$/.test(a)) : [];
  const resumo = resumir(arquivos.map((a) => JSON.parse(readFileSync(join(pasta, a), 'utf8'))));
  console.log(resumo);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo);
}
