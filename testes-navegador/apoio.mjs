/* Apoio dos testes de navegador: lista de páginas, conferência de acessibilidade e erros da página. */
import AxeBuilder from '@axe-core/playwright';
import { CODIGO_HTML, IDIOMAS, PAGINAS, link } from '../src/lib/idiomas.ts';

/** Todas as páginas do site, nos dois idiomas. */
export const PAGINAS_DO_SITE = IDIOMAS.flatMap((idioma) =>
  Object.keys(PAGINAS).map((pagina) => ({ idioma, pagina, endereco: link(idioma, pagina), lang: CODIGO_HTML[idioma] })),
);

/** WCAG 2.2 níveis A e AA, mais as boas práticas do axe. */
const REGRAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Falhas de acessibilidade da página como está agora (com menu aberto, por exemplo), uma linha por regra. */
export async function falhasDeAcessibilidade(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `    ${n.target.join(' ')}`).join('\n')}`);
}

/** Passa a registrar erros de script, erros no console, arquivos que não carregam e pedidos a outros sites. */
export function observar(page, baseURL) {
  const origem = new URL(baseURL).origin;
  const erros = [];
  const externos = [];
  page.on('pageerror', (e) => erros.push(`erro de script: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(`console: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) erros.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origem) externos.push(r.url()); });
  return { erros, externos };
}

/** Rola a página até o fim e volta ao topo: faz imagens, capas de vídeo e animações fora da primeira tela carregarem. */
export async function rolarAteOFim(page) {
  await page.evaluate(async () => {
    const passo = window.innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
}
