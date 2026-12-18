/* Cada página, nos dois idiomas, no computador e no celular: abre sem erro e sem falha de acessibilidade. */
import { expect, test } from '@playwright/test';
import { PAGINAS_DO_SITE, falhasDeAcessibilidade, observar, rolarAteOFim } from './apoio.mjs';

for (const { endereco, lang } of PAGINAS_DO_SITE) {
  test(`${endereco} abre sem erro, sem pedir nada a outro site e sem rolagem lateral`, async ({ page, baseURL }) => {
    const { erros, externos } = observar(page, baseURL);
    await page.goto(endereco);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toHaveCount(1);
    await rolarAteOFim(page);
    expect(erros, 'erros da página (script, console, Content-Security-Policy, arquivo que não carregou)').toEqual([]);
    expect(externos, 'antes de qualquer clique, a página só pode buscar arquivos do próprio site').toEqual([]);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, 'conteúdo mais largo que a tela (rolagem lateral)').toBeLessThanOrEqual(1);
  });

  test(`${endereco} sem falhas de acessibilidade`, async ({ page }) => {
    await page.goto(endereco);
    await rolarAteOFim(page);
    expect(await falhasDeAcessibilidade(page)).toEqual([]);
  });
}

for (const [endereco, lang] of [['/endereco-que-nao-existe/', 'pt-BR'], ['/en/404/', 'en']]) {
  test(`página de erro ${endereco} sem falhas de acessibilidade`, async ({ page }) => {
    await page.goto(endereco);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    expect(await falhasDeAcessibilidade(page)).toEqual([]);
  });
}
