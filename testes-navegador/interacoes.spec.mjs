/* O que só funciona com script: copiar o Pix, animações, carrossel de depoimentos e vídeo do YouTube. */
import { expect, test } from '@playwright/test';

test('Pix: o botão copia o código e avisa quem usa leitor de tela', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/apoie/');
  const botao = page.locator('[data-copiar-pix]');
  const aviso = page.locator('[data-aviso-pix]');
  const codigo = await botao.getAttribute('data-pix');
  await expect(aviso).toHaveAttribute('role', 'status');
  await expect(aviso).toBeEmpty();
  await botao.click();
  if (!codigo) {
    // Sem código cadastrado no conteúdo, o botão avisa em vez de copiar um texto vazio.
    await expect(aviso).toHaveText((await botao.getAttribute('data-sem-codigo')) ?? '');
    return;
  }
  await expect(aviso).toHaveText((await botao.getAttribute('data-copiado')) ?? '');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(codigo);
});

test('Pix: se o navegador não deixa copiar, o código aparece na tela', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('bloqueado')) } });
  });
  await page.goto('/apoie/');
  const botao = page.locator('[data-copiar-pix]');
  const codigo = await botao.getAttribute('data-pix');
  test.skip(!codigo, 'sem código Pix cadastrado no conteúdo');
  await botao.click();
  await expect(page.locator('[data-aviso-pix]')).toHaveText(codigo);
});

test('animação: toca sozinha e o botão pausa e volta a tocar, trocando o nome lido pelo leitor de tela', async ({ page }) => {
  await page.goto('/');
  const caixa = page.locator('[data-animacao]').first();
  const video = caixa.locator('video');
  const botao = caixa.locator('[data-controle]');
  const pausado = () => video.evaluate((v) => v.paused);
  await expect(botao).toBeVisible();
  await expect.poll(pausado, 'a animação do topo começa a tocar depois de a página carregar').toBe(false);
  await expect(botao).toHaveAttribute('aria-label', (await botao.getAttribute('data-rotulo-pausar')) ?? '');
  await botao.click();
  await expect.poll(pausado).toBe(true);
  await expect(botao).toHaveAttribute('aria-label', (await botao.getAttribute('data-rotulo-tocar')) ?? '');
  await botao.click();
  await expect.poll(pausado).toBe(false);
});

test('animação: quem pediu menos movimento ao sistema vê a imagem parada, até mandar tocar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const caixa = page.locator('[data-animacao]').first();
  const video = caixa.locator('video');
  const botao = caixa.locator('[data-controle]');
  await expect(botao).toBeVisible();
  await page.waitForLoadState('load');
  await page.waitForTimeout(1000);
  expect(await video.evaluate((v) => v.paused)).toBe(true);
  await expect(botao).toHaveAttribute('aria-label', (await botao.getAttribute('data-rotulo-tocar')) ?? '');
  await botao.click();
  await expect.poll(() => video.evaluate((v) => v.paused)).toBe(false);
});

test('depoimentos: as setas andam pela lista e desligam no começo e no fim', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/apoie/');
  const trilho = page.locator('[data-trilho]');
  const anterior = page.locator('[data-anterior]');
  const proximo = page.locator('[data-proximo]');
  await trilho.scrollIntoViewIfNeeded();
  test.skip(!(await proximo.isVisible()), 'nesta largura a lista anda com o dedo, sem setas');
  await expect(anterior).toBeDisabled();
  await expect(proximo).toBeEnabled();
  await proximo.click();
  await expect.poll(() => trilho.evaluate((t) => t.scrollLeft)).toBeGreaterThan(0);
  await expect(anterior).toBeEnabled();
  // Vai ao fim pela rolagem, não por cliques seguidos: a seta desliga sozinha no fim e um clique a mais ficaria esperando por ela.
  await trilho.evaluate((t) => t.scrollTo({ left: t.scrollWidth }));
  await expect(proximo).toBeDisabled();
  await anterior.click();
  await expect(proximo).toBeEnabled();
});

for (const endereco of ['/apoie/', '/saude-mental/']) {
  test(`${endereco}: o vídeo do YouTube só é buscado depois do clique, na versão sem cookies`, async ({ page }) => {
    const pedidos = [];
    await page.route(/youtube|ytimg|google/, (rota) => {
      pedidos.push(rota.request().url());
      return rota.fulfill({ contentType: 'text/html', body: '<!doctype html><title>vídeo</title>' });
    });
    await page.goto(endereco);
    const capa = page.locator('a[data-youtube]');
    await capa.scrollIntoViewIfNeeded();
    expect(pedidos, 'nada do YouTube antes do clique').toEqual([]);
    await capa.click();
    const quadro = page.locator('.video-youtube iframe');
    await expect(quadro).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+\?autoplay=1/);
    await expect(quadro).toHaveAttribute('title', /.+/);
    await expect(quadro).toBeFocused();
    await expect(capa).toHaveCount(0);
    expect(pedidos.every((u) => u.startsWith('https://www.youtube-nocookie.com/')), `pedidos: ${pedidos.join(', ')}`).toBe(true);
    expect(page.context().pages().length, 'o vídeo toca na própria página, sem abrir outra aba').toBe(1);
  });
}
