import { chromium } from '@playwright/test';

const requestedUrl = process.argv[2];
if (!requestedUrl) {
  throw new Error('Informe a URL publicada do GitHub Pages.');
}

const siteUrl = new URL(requestedUrl);
if (siteUrl.protocol !== 'https:') {
  throw new Error('O smoke test aceita somente uma URL HTTPS.');
}
if (!siteUrl.pathname.endsWith('/')) {
  siteUrl.pathname += '/';
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const criticalResponses = [];

  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('response', (response) => {
    const type = response.request().resourceType();
    if (type === 'script' || type === 'stylesheet') {
      criticalResponses.push({ url: response.url(), status: response.status(), type });
    }
  });
  const versionResponsePromise = page.waitForResponse(
    (response) => new URL(response.url()).pathname.endsWith('/version.json'),
    { timeout: 8000 },
  );
  const response = await page.goto(siteUrl.href, { waitUntil: 'domcontentloaded' });
  if (response?.status() !== 200) {
    throw new Error(`Página inicial: HTTP ${response?.status()}.`);
  }

  await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 10000 });
  if (await page.locator('#root .startup-fallback').count()) {
    throw new Error(
      'O fallback inicial continua visível após a tentativa de renderização React.',
    );
  }

  const html = await page.content();
  const version = html.match(
    /<meta[^>]+name=["']foton-version["'][^>]+content=["']([^"']+)["']/i,
  )?.[1];
  const modulePath = html.match(
    /<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/i,
  )?.[1];
  const stylesheets = [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*>/gi)]
    .map(([tag]) => tag.match(/\bhref=["']([^"']+)["']/i)?.[1])
    .filter(Boolean);

  if (!version) {
    throw new Error('A versão não está incorporada ao HTML publicado.');
  }
  if (!modulePath) {
    throw new Error('O HTML não referencia o módulo JavaScript principal.');
  }
  if (stylesheets.length === 0) {
    throw new Error('O HTML não referencia uma folha de estilos.');
  }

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

  const runtimeManifestResponse = await page.request.get(
    new URL('runtime-assets.json', siteUrl).href,
  );
  if (!runtimeManifestResponse.ok()) {
    throw new Error(`runtime-assets.json: HTTP ${runtimeManifestResponse.status()}.`);
  }
  const runtimeManifest = await runtimeManifestResponse.json();
  if (!Array.isArray(runtimeManifest.files) || runtimeManifest.files.length === 0) {
    throw new Error('Manifesto de JavaScript/CSS ausente ou vazio.');
  }
  const runtimeFiles = [...new Set(runtimeManifest.files)];
  if (runtimeFiles.length !== runtimeManifest.files.length) {
    throw new Error('Manifesto contém bundles duplicados.');
  }
  await Promise.all(
    runtimeFiles.map(async (path) => {
      if (!/^assets\/[A-Za-z0-9._/-]+$/.test(path)) {
        throw new Error(`Caminho inseguro no manifesto: ${path}`);
      }
      const url = new URL(path, siteUrl);
      if (url.origin !== siteUrl.origin || !url.pathname.startsWith(siteUrl.pathname)) {
        throw new Error(`Bundle fora do caminho publicado: ${url.href}`);
      }
      const response = await page.request.get(url.href);
      const contentType = response.headers()['content-type'] || '';
      const isJavaScript = /\.(?:m?js)$/i.test(path);
      const hasExpectedType = isJavaScript
        ? /(?:java|ecma)script/i.test(contentType)
        : /text\/css/i.test(contentType);
      if (!response.ok() || !hasExpectedType) {
        throw new Error(
          `Bundle indisponível ou MIME inválido: ${path} HTTP ${response.status()} ${contentType}`,
        );
      }
      return path;
    }),
  );
  if (
    !runtimeFiles.some((path) => path.endsWith('.js')) ||
    !runtimeFiles.some((path) => path.endsWith('.css'))
  ) {
    throw new Error('Manifesto não contém JavaScript e CSS.');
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
  if (pageErrors.length) {
    throw new Error(`Erros críticos de JavaScript: ${pageErrors.join(' | ')}`);
  }
  if (consoleErrors.length) {
    throw new Error(`Erros no console: ${consoleErrors.join(' | ')}`);
  }
  console.log('Smoke test do GitHub Pages aprovado: HTML, assets, versão e renderização.');
} finally {
  await browser.close();
}
