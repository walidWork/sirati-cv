import { NextResponse } from "next/server";

import { renderStandaloneHtml } from "@/lib/export/standalone";
import { exportRequestSchema } from "@/lib/resume/schema";

export const runtime = "nodejs";

/**
 * Returns the standalone HTML for a document — the exact same bytes the PDF
 * exporter prints. Used by the "Print" button so printing keeps working even
 * when the Chromium service is down.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = exportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid document", issues: parsed.error.issues.slice(0, 5) },
      { status: 400 },
    );
  }

  const html = renderStandaloneHtml({
    doc: parsed.data.document,
    locale: parsed.data.locale,
    templateId: parsed.data.templateId,
  });

  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
