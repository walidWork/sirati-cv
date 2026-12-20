import { NextResponse } from "next/server";
import { buildDocx } from "@/lib/export/docx";
import { ExporterUnavailableError, renderPdf } from "@/lib/export/pdf";
import { renderStandaloneHtml } from "@/lib/export/standalone";
import { buildTxt } from "@/lib/export/txt";
import { exportRequestSchema } from "@/lib/resume/schema";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const FORMATS = ["pdf", "docx", "txt"] as const;

function safeFileName(raw: string, extension: string): string {
  const base =
    raw
      .trim()
      .replace(/[^\p{L}\p{N}._-]+/gu, "-")
      .replace(/-+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 60) || "cv";
  return `${base}.${extension}`;
}

/**
 * HTTP header values must be Latin-1, so a Unicode name (e.g. Arabic) cannot
 * go into `filename="…"` directly. Emit an ASCII fallback for old clients plus
 * the RFC 5987 `filename*` with the real UTF-8 name for modern browsers.
 */
function attachmentDisposition(raw: string, extension: string): string {
  const utf8Name = safeFileName(raw, extension);
  const asciiBase =
    utf8Name
      .slice(0, -(extension.length + 1))
      .replace(/[^\x20-\x7E]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 60) || "cv";
  const encoded = encodeURIComponent(utf8Name).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${asciiBase}.${extension}"; filename*=UTF-8''${encoded}`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ format: string }> },
) {
  const { format } = await context.params;
  if (!(FORMATS as readonly string[]).includes(format)) {
    return NextResponse.json({ error: "Unsupported format" }, { status: 404 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (!checkRateLimit(ip, 12)) {
    return NextResponse.json(
      { error: "Too many exports. Please try again in a minute." },
      { status: 429 },
    );
  }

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

  const input = {
    doc: parsed.data.document,
    locale: parsed.data.locale,
    templateId: parsed.data.templateId,
  };
  const fileNameSource =
    parsed.data.title ?? parsed.data.document.personal.fullName ?? "cv";

  if (format === "txt") {
    return new NextResponse(buildTxt(input), {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "content-disposition": attachmentDisposition(fileNameSource, "txt"),
      },
    });
  }

  if (format === "docx") {
    try {
      const buffer = await buildDocx(input);
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "content-type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "content-disposition": attachmentDisposition(fileNameSource, "docx"),
          "content-length": String(buffer.byteLength),
        },
      });
    } catch (error) {
      console.error("[export/docx]", error);
      return NextResponse.json({ error: "Export failed" }, { status: 500 });
    }
  }

  // PDF
  try {
    const html = renderStandaloneHtml(input);
    const pdf = await renderPdf(html);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": attachmentDisposition(fileNameSource, "pdf"),
        "content-length": String(pdf.byteLength),
      },
    });
  } catch (error) {
    if (error instanceof ExporterUnavailableError) {
      return NextResponse.json(
        { error: "EXPORTER_UNAVAILABLE" },
        { status: 503 },
      );
    }
    console.error("[export/pdf]", error);
    return NextResponse.json({ error: "Export failed" }, { status: 502 });
  }
}