import { chromium } from '@playwright/test';

const requestedUrl = process.argv[2];
if (!requestedUrl) throw new Error('Informe a URL publicada do GitHub Pages.');

const siteUrl = new URL(requestedUrl);
if (siteUrl.protocol !== 'https:') throw new Error('O smoke test aceita somente uma URL HTTPS.');
if (!siteUrl.pathname.endsWith('/')) siteUrl.pathname += '/';

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const criticalResponses = [];
  let navigations = 0;

  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('response', (response) => {
    const type = response.request().resourceType();
    if (type === 'script' || type === 'stylesheet') {
      criticalResponses.push({ url: response.url(), status: response.status(), type });
    }
  });
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations += 1;
  });

  const versionResponsePromise = page.waitForResponse(
    (response) => new URL(response.url()).pathname.endsWith('/version.json'),
    { timeout: 8000 },
  );
  const response = await page.goto(siteUrl.href, { waitUntil: 'domcontentloaded' });
  if (response?.status() !== 200) throw new Error(`Página inicial: HTTP ${response?.status()}.`);

  // Ignore a navegação inicial e detecte somente recargas inesperadas.
  const initialNavigations = navigations;
  await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 10000 });
  if (await page.locator('#root .startup-fallback').count()) {
    throw new Error('O fallback inicial continua visível após a tentativa de renderização React.');
  }

  const html = await page.content();
  const version = html.match(
    /<meta[^>]+name=["']foton-version["'][^>]+content=["']([^"']+)["']/i,
  )?.[1];
  const modulePath = html.match(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/i)?.[1];
  const stylesheets = [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*>/gi)]
    .map(([tag]) => tag.match(/\bhref=["']([^"']+)["']/i)?.[1])
    .filter(Boolean);

  if (!version) throw new Error('A versão não está incorporada ao HTML publicado.');
  if (!modulePath) throw new Error('O HTML não referencia o módulo JavaScript principal.');
  if (stylesheets.length === 0) throw new Error('O HTML não referencia uma folha de estilos.');

  const expectedResources = [
    { url: new URL(modulePath, siteUrl).href, type: 'script' },
    ...stylesheets.map((stylesheet) => ({
      url: new URL(stylesheet, siteUrl).href,
      type: 'stylesheet',
    })),
  ];
  for (const resource of expectedResources) {
    const response = criticalResponses.find((item) => item.url === resource.url);
    if (!response || response.status !== 200 || response.type !== resource.type) {
      throw new Error(`Falha ao carregar ${resource.type}: ${resource.url}`);
    }
  }

  const versionResponse = await versionResponsePromise;
  if (!versionResponse.ok()) {
    throw new Error(`version.json: HTTP ${versionResponse.status()}.`);
  }
  const versionJson = await versionResponse.json();
  if (versionJson.version !== version) {
    throw new Error('A versão incorporada ao HTML diverge de version.json.');
  }

  await page.waitForTimeout(500);
  if (navigations !== initialNavigations) {
    throw new Error(
      `Detectadas ${navigations - initialNavigations} navegações extras após carregar a página.`,
    );
  }
  if (pageErrors.length) throw new Error(`Erros críticos de JavaScript: ${pageErrors.join(' | ')}`);
  if (consoleErrors.length) throw new Error(`Erros no console: ${consoleErrors.join(' | ')}`);
  console.log('Smoke test do GitHub Pages aprovado: HTML, assets, versão e renderização.');
} finally {
  await browser.close();
}
