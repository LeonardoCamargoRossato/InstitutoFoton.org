import { test, expect } from '@playwright/test';

test('Spanish locale switches, persists, and serves translated pages', async ({ page }) => {
  await page.goto('./');
  await page.locator('.language-selector .language-control').click();
  await page.getByRole('button', { name: 'Español (España)' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Transformar la ciencia');
  await page.locator('a[href$="/pesquisa/computacao-quantica"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Computación cuántica');
  await page.goto('./noticias/fundacao-instituto-foton');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('El día en que nació');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('.language-control').click();
  await page.getByRole('button', { name: 'Português (Brasil)' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});
