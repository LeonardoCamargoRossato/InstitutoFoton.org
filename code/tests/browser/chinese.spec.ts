import { test, expect } from '@playwright/test';

test('compact picker enables Chinese and preserves the language across SPA routes', async ({
  page,
}) => {
  await page.goto('./');
  await page.locator('.language-selector .language-control').click();
  await expect(page.locator('.language-menu button')).toHaveCount(4);
  await page.getByRole('button', { name: '简体中文' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('将前沿科学转化为');

  await page.locator('footer a[href$="/pesquisa"]').click();
  await page.locator('a[href$="/pesquisa/computacao-quantica"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('量子计算');
  await page.locator('footer a[href$="/noticias"]').click();
  await page.locator('a[href$="/noticias/fundacao-instituto-foton"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Foton 研究院成立之日');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.locator('.language-selector .language-control').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.language-control')).toHaveAttribute('aria-expanded', 'false');
});
