/* Cabeçalho: menu do celular, submenus, troca de idioma, link "pular para o conteúdo" e escala da página. */
import { expect, test } from '@playwright/test';
import { falhasDeAcessibilidade } from './apoio.mjs';

test.describe('no celular', () => {
  test.skip(({ isMobile }) => !isMobile, 'só no celular');

  test('o menu abre pelo botão, trava a rolagem da página e fecha com Esc, devolvendo o foco ao botão', async ({ page }) => {
    await page.goto('/');
    const botao = page.locator('[data-menu-celular]');
    const menu = page.locator('#menu');
    await expect(menu).toBeHidden();
    await botao.click();
    await expect(menu).toBeVisible();
    await expect(botao).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('html')).toHaveClass(/menu-aberto/);
    expect(await falhasDeAcessibilidade(page), 'acessibilidade com o menu aberto').toEqual([]);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(botao).toHaveAttribute('aria-expanded', 'false');
    await expect(botao).toBeFocused();
    await expect(page.locator('html')).not.toHaveClass(/menu-aberto/);
  });

  test('um link do menu leva à página; "Contato" fecha o menu e vai para o rodapé', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-menu-celular]').click();
    await page.locator('#menu a[href="#contato"]').click();
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page).toHaveURL(/#contato$/);
    await expect(page.locator('#contato')).toBeInViewport();
    await page.locator('[data-menu-celular]').click();
    await page.locator('#menu a[href="/apoie/"]').click();
    await expect(page).toHaveURL(/\/apoie\/$/);
    await expect(page.locator('#menu a[href="/apoie/"]')).toHaveAttribute('aria-current', 'page');
  });

  test('troca de idioma pelo menu vai para a mesma página no outro idioma', async ({ page }) => {
    await page.goto('/sobre-nos/');
    await page.locator('[data-menu-celular]').click();
    await page.locator('.idioma > button').click();
    await page.locator('#submenu-idioma a').click();
    await expect(page).toHaveURL(/\/en\/sobre-nos\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('no computador', () => {
  test.skip(({ isMobile }) => isMobile, 'só no computador');

  test('"Soluções" abre pelo botão e fecha com Esc, devolvendo o foco ao botão', async ({ page }) => {
    await page.goto('/');
    const botao = page.locator('[aria-controls="submenu-solucoes"]');
    const lista = page.locator('#submenu-solucoes');
    await expect(lista).toBeHidden();
    await botao.focus();
    await page.keyboard.press('Enter');
    await expect(lista).toBeVisible();
    await expect(botao).toHaveAttribute('aria-expanded', 'true');
    expect(await falhasDeAcessibilidade(page), 'acessibilidade com o submenu aberto').toEqual([]);
    await page.keyboard.press('Escape');
    await expect(lista).toBeHidden();
    await expect(botao).toHaveAttribute('aria-expanded', 'false');
    await expect(botao).toBeFocused();
  });

  test('troca de idioma vai para a mesma página no outro idioma, e volta', async ({ page }) => {
    await page.goto('/apoie/');
    await page.locator('.idioma > button').click();
    await page.locator('#submenu-idioma a').click();
    await expect(page).toHaveURL(/\/en\/apoie\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('.idioma > button').click();
    await page.locator('#submenu-idioma a').click();
    await expect(page).toHaveURL(/\/apoie\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  });

  test('primeiro Tab para no link "pular para o conteúdo", que leva o foco ao conteúdo', async ({ page }) => {
    await page.goto('/transparencia/');
    await page.keyboard.press('Tab');
    const pular = page.locator('.pular-conteudo');
    await expect(pular).toBeFocused();
    await expect(pular).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('#conteudo')).toBeFocused();
  });

  for (const largura of [1200, 1366, 1440, 1728, 1920]) {
    test(`em ${largura}px de largura, o cabeçalho inteiro cabe na tela e a escala da página é a esperada`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 900 });
      await page.goto('/');
      const escala = await page.evaluate(() => document.documentElement.style.zoom);
      if (largura < 1728) expect(Number(escala)).toBeCloseTo(largura / 1728, 3);
      else expect(escala).toBe('');
      for (const seletor of ['.cabecalho__logo', '.menu__principal', '.menu__direita']) {
        const caixa = await page.locator(seletor).boundingBox();
        expect(caixa.x, `${seletor} começa fora da tela`).toBeGreaterThanOrEqual(0);
        expect(caixa.x + caixa.width, `${seletor} termina fora da tela`).toBeLessThanOrEqual(largura);
      }
    });
  }
});
