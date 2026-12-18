/* Testes de navegador (testes-navegador/): abrem o site gerado (dist/) num navegador de verdade.
 * Rodar:  pnpm run build && pnpm run test:navegador
 * - URL_BASE=https://...  testa um site já publicado (ex.: a prévia da Vercel) em vez do dist/ local.
 * - CANAL_NAVEGADOR=chrome (ou msedge)  usa o navegador instalado na máquina, sem baixar o do Playwright. */
import { defineConfig, devices } from '@playwright/test';

const URL_BASE = process.env.URL_BASE;
const PORTA = 4321;
const noCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'testes-navegador',
  fullyParallel: true,
  forbidOnly: noCI,
  retries: noCI ? 1 : 0,
  // A conferência de acessibilidade de uma página inteira leva de 5 a 15 s; com os testes em paralelo, o padrão de 30 s estoura.
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: noCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: URL_BASE ?? `http://127.0.0.1:${PORTA}`,
    trace: 'retain-on-failure',
    ...(process.env.CANAL_NAVEGADOR ? { channel: process.env.CANAL_NAVEGADOR } : {}),
  },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: URL_BASE
    ? undefined
    : { command: `pnpm exec astro preview --host 127.0.0.1 --port ${PORTA}`, url: `http://127.0.0.1:${PORTA}/`, reuseExistingServer: !noCI, timeout: 60_000 },
});
