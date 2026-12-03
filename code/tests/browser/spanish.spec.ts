import { test, expect } from '@playwright/test';

test('Spanish locale switches, persists, and serves translated pages', async ({ page }) => {
  await page.goto('./');
  if (await page.getByRole('button', { name: 'Abrir menu' }).isVisible()) {
    await page.getByRole('button', { name: 'Abrir menu' }).click();
  }
  await page.locator('.language-control').click();
  await page.getByRole('button', { name: 'Español (España)' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Transformar la ciencia');
  const navigation = page.getByRole('navigation', { name: 'Navegação principal' });
  const researchMenu = navigation.locator('details.nav-dropdown').nth(1);
  await researchMenu.locator('summary').click();
  await researchMenu.locator('a[href$="/pesquisa#areas-de-pesquisa"]').click();
  await page.locator('a[href$="/pesquisa/computacao-quantica"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Computación cuántica');
  const newsMenu = navigation.locator('details.nav-dropdown').nth(2);
  await newsMenu.locator('summary').click();
  await newsMenu.locator('a[href$="/noticias"]').click();
  const foundationStory = page.locator('a[href$="/noticias/fundacao-instituto-foton"]');
  await foundationStory.waitFor({ state: 'visible' });
  await foundationStory.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('El día en que nació');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('.language-control').click();
  await page.getByRole('button', { name: 'Português (Brasil)' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});
