export class ExporterUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExporterUnavailableError";
  }
}

export function exporterConfigured(): boolean {
  return Boolean(process.env.EXPORTER_URL?.trim());
}

/**
 * Sends self-contained HTML to the Chromium export service and returns PDF
 * bytes. The service is a separate container because headless Chromium does
 * not fit comfortably in a serverless function.
 */
export async function renderPdf(html: string): Promise<Uint8Array> {
  const base = process.env.EXPORTER_URL?.trim();
  if (!base) {
    throw new ExporterUnavailableError("EXPORTER_URL is not configured");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch(`${base.replace(/\/+$/, "")}/render`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-export-secret": process.env.EXPORTER_SECRET ?? "",
      },
      body: JSON.stringify({ html }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Exporter responded ${response.status}: ${detail.slice(0, 300)}`);
    }

    return new Uint8Array(await response.arrayBuffer());
  } finally {
    clearTimeout(timeout);
  }
}
