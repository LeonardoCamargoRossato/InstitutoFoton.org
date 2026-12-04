import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('Separação documental de Safety & Security', () => {
  it('não publica pastas internas no checkout', () => {
    for (const path of ['privado', 'documentation/private', 'Documentation']) {
      expect(existsSync(resolve(root, path)), path).toBe(false);
    }
  });

  it('rejeita caminhos internos versionados no Git', () => {
    const tracked = execFileSync('git', ['ls-files', '--cached', '-z'], {
      cwd: root,
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean);
    const leaked = tracked.filter(
      (path) =>
        path.startsWith('privado/') ||
        path.startsWith('documentation/private/') ||
        path.startsWith('Documentation/'),
    );
    expect(leaked).toEqual([]);
  });

  it('preserva os guardrails públicos e a proteção preventiva do Git', () => {
    expect(read('.gitignore')).toContain('/privado/');
    expect(read('AGENTS.md')).toContain('GUARDRAILS.md');
    expect(read('AGENTS.md')).toContain('prompt injection');
    expect(read('documentation/README.md')).toContain('outside GitHub');
    expect(existsSync(resolve(root, 'documentation/security/README.md'))).toBe(true);
  });

  it('mantém verificações de segurança, E2E no CI e smoke test no deploy', () => {
    const ci = read('.github/workflows/ci.yml');
    const deploy = read('.github/workflows/deploy-pages.yml');
    const auditTask = 'npm run audit:ci';

    for (const workflow of [ci, deploy]) {
      for (const task of [
        auditTask,
        'npm run scan:secrets',
        'npm run docs:check',
        'npm run format:check',
        'npm run check',
        'npm run assets:verify',
        'npm run artifact:check',
      ]) {
        expect(workflow).toContain(task);
      }
    }

    expect(ci).toContain('VITE_BASE_PATH: /InstitutoFoton.org/');
    expect(ci).toContain('npm run test:e2e');
    expect(deploy).toContain('npm run smoke:pages');
    expect(deploy).toContain('actions/upload-pages-artifact@v3');

    // A exceção de desenvolvimento não pode eliminar a auditoria de produção.
    const audit = read('code/scripts/audit-dependencies.mjs');
    expect(audit).toContain("'--omit=dev'");
    expect(audit).toContain('GHSA-fc5q-39xc-vjpf');
    expect(audit).toContain('2026-12-17T00:00:00Z');
    expect(audit).toContain("new Set(['high', 'critical'])");
    expect(read('code/package.json')).toContain('audit:ci');
  });
});
