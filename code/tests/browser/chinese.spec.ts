import { test, expect } from '@playwright/test';

test('compact picker enables Chinese and preserves the language across routes', async ({
  page,
}) => {
  await page.goto('./');
  if (await page.getByRole('button', { name: 'Abrir menu' }).isVisible()) {
    await page.getByRole('button', { name: 'Abrir menu' }).click();
  }
  await page.locator('.language-control').click();
  await expect(page.locator('.language-menu button')).toHaveCount(4);
  await page.getByRole('button', { name: '简体中文' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('将前沿科学转化为');
  const navigation = page.getByRole('navigation', { name: 'Navegação principal' });
  const researchMenu = navigation.locator('details.nav-dropdown').nth(1);
  await researchMenu.locator('summary').click();
  await researchMenu.locator('a[href$="/pesquisa#areas-de-pesquisa"]').click();
  await page.locator('a[href$="/pesquisa/computacao-quantica"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('量子计算');
  const newsMenu = navigation.locator('details.nav-dropdown').nth(2);
  await newsMenu.locator('summary').click();
  await newsMenu.locator('a[href$="/noticias"]').click();
  const foundationStory = page.locator('a[href$="/noticias/fundacao-instituto-foton"]');
  await foundationStory.waitFor({ state: 'visible' });
  await foundationStory.click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Foton 研究院成立之日');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('.language-control').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.language-control')).toHaveAttribute('aria-expanded', 'false');
});
