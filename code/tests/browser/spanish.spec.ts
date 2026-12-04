import { test, expect } from '@playwright/test';

test('Spanish locale switches, persists across SPA routes, and serves translated pages', async ({
  page,
}) => {
  await page.goto('./');
  await page.locator('.language-selector .language-control').click();
  await page.getByRole('button', { name: 'Español (España)' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Transformar la ciencia');

  await page.locator('footer a[href$="/pesquisa"]').click();
  await page.locator('a[href$="/pesquisa/computacao-quantica"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Computación cuántica');
  await page.locator('footer a[href$="/noticias"]').click();
  await page.locator('a[href$="/noticias/fundacao-instituto-foton"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('El día en que nació');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('.language-selector .language-control').click();
  await page.locator('.language-menu button[lang="pt-BR"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});
