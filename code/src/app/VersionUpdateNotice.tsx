import { useEffect, useState } from 'react';
import './VersionUpdateNotice.css';

let versionCheck: Promise<boolean> | undefined;

function checkForUpdate(): Promise<boolean> {
  if (!versionCheck) {
    versionCheck = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3000);
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}version.json`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return false;
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== 'object' || !('version' in payload)) return false;
        const latest = (payload as { version?: unknown }).version;
        const embedded = document.querySelector<HTMLMetaElement>(
          'meta[name="foton-version"]',
        )?.content;
        return (
          typeof latest === 'string' &&
          latest.length > 0 &&
          Boolean(embedded) &&
          embedded !== latest
        );
      } catch {
        return false;
      } finally {
        window.clearTimeout(timeout);
      }
    })();
  }
  return versionCheck;
}

export function VersionUpdateNotice() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let mounted = true;
    void checkForUpdate().then((isAvailable) => {
      if (mounted) setAvailable(isAvailable);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (!available) return null;

  return (
    <aside className="version-update" role="status" aria-label="Atualização disponível">
      <p>Uma nova versão do Instituto Foton está disponível.</p>
      <div>
        <button type="button" onClick={() => window.location.reload()}>
          Atualizar agora
        </button>
        <button
          type="button"
          className="version-update__dismiss"
          onClick={() => setAvailable(false)}
        >
          Agora não
        </button>
      </div>
    </aside>
  );
}
