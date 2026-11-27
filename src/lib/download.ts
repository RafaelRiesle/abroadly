/**
 * Dateien an die Nutzerin/den Nutzer übergeben.
 * - Normaler Browser: klassischer Download über einen temporären Link.
 * - Eingebettete Claude-Vorschau: über die dort vorgesehene Download-Schnittstelle (mit Bestätigung).
 */
type DownloadsApi = { save(req: { filename: string; data: Blob | string }): Promise<{ status: string }> };
type EmbedHost = { use: (name: string) => Promise<unknown> };

function host(): EmbedHost | null {
  const h = (window as unknown as { claude?: EmbedHost }).claude;
  return h && typeof h.use === 'function' ? h : null;
}

async function embeddedDownloads(): Promise<DownloadsApi | null> {
  const h = host();
  if (!h) return null;
  try {
    const api = await Promise.race([h.use('downloads'), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
    return (api as DownloadsApi | null) ?? null;
  } catch {
    return null;
  }
}

export const isEmbedded = () => host() !== null;

export async function saveFile(filename: string, data: Blob): Promise<'saved' | 'declined' | 'failed'> {
  const api = await embeddedDownloads();
  if (api) {
    try {
      await api.save({ filename, data });
      return 'saved';
    } catch (e) {
      return (e as { code?: string })?.code === 'declined' ? 'declined' : 'failed';
    }
  }
  if (isEmbedded()) return 'failed';
  try {
    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'saved';
  } catch {
    return 'failed';
  }
}

/** Öffnet eine Datei-URL in neuem Tab bzw. übergibt sie in der Vorschau als Download. */
export async function openFile(url: string, filename: string): Promise<'saved' | 'declined' | 'failed'> {
  if (isEmbedded()) {
    try {
      const blob = await (await fetch(url)).blob();
      return saveFile(filename, blob);
    } catch {
      return 'failed';
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'saved';
}
