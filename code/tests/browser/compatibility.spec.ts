import { test, expect } from '@playwright/test';

test('armazenamento bloqueado não impede inicialização, troca de idioma e navegação', async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ['localStorage', 'sessionStorage'] as const) {
      Object.defineProperty(window, key, {
        configurable: true,
        get() {
          throw new DOMException('Storage access is blocked', 'SecurityError');
        },
      });
    }
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Transformar ciência');
  const storageAccess = await page.evaluate(() => {
    const result: Record<string, boolean> = {};
    for (const key of ['localStorage', 'sessionStorage'] as const) {
      try {
        void window[key];
        result[key] = false;
      } catch {
        result[key] = true;
      }
    }
    return result;
  });
  expect(storageAccess).toEqual({ localStorage: true, sessionStorage: true });

  await page.locator('.language-control').click();
  await page.getByRole('button', { name: 'Español (España)' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
  await page.getByRole('navigation').locator('a[href$="/parceiros"]').click();
  await expect(page).toHaveURL(/\/parceiros$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});

test('HTML antigo e versão atualizada mostram atualização voluntária sem recarregar', async ({
  page,
}) => {
  await page.route('**/version.json', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ version: 'new-version' }),
    }),
  );
  let reloads = 0;
  let versionRequests = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('/version.json')) versionRequests += 1;
  });
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) reloads += 1;
  });

  await page.goto('./pesquisa?fonte=teste#areas-de-pesquisa');
  await expect(page.getByRole('status', { name: 'Atualização disponível' })).toBeVisible();
  const navigationsAfterInitialLoad = reloads;
  await page.waitForTimeout(1200);
  expect(versionRequests).toBe(1);
  expect(reloads).toBe(navigationsAfterInitialLoad);
  await expect(page).toHaveURL(/pesquisa\?fonte=teste#areas-de-pesquisa$/);
  await page.getByRole('button', { name: 'Agora não' }).click();
  await expect(page.getByRole('status', { name: 'Atualização disponível' })).toHaveCount(0);
});

test('falha e JSON inválido na versão não interrompem navegação', async ({ page }) => {
  await page.route('**/version.json', (route) =>
    route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }),
  );
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Transformar ciência');

  await page.unroute('**/version.json');
  await page.route('**/version.json', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{invalid' }),
  );
  await page.goto('./pesquisa');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Atualização disponível' })).toHaveCount(0);
});

test('fallback sem JavaScript informa como prosseguir', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Estamos preparando o portal' })).toBeVisible();
  await expect(page.getByText(/Ative o JavaScript no navegador/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'tente carregar novamente' })).toHaveAttribute(
    'href',
    process.env.VITE_BASE_PATH || '/',
  );
  await context.close();
});

test('JavaScript principal indisponível mantém o fallback HTML visível', async ({ page }) => {
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Estamos preparando o portal' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'tente carregar novamente' })).toBeVisible();
});

test('falha de importação dinâmica apresenta Error Boundary com tentativa e início', async ({
  page,
}) => {
  await page.route(/\/assets\/[^/]*Publications[^/]*\.js(?:\?.*)?$/, (route) => route.abort());
  await page.goto('./');
  const mobileMenu = page.getByRole('button', { name: 'Abrir menu' });
  if (await mobileMenu.isVisible()) await mobileMenu.click();
  const newsMenu = page
    .getByRole('navigation', { name: 'Navegação principal' })
    .locator('details.nav-dropdown')
    .filter({ hasText: 'Notícias e histórias' });
  await newsMenu.locator('summary').click();
  await newsMenu.getByRole('link', { name: 'Notícias e histórias', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível exibir esta página.');
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Voltar ao início' })).toBeVisible();
});
