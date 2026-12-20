"use client";

import { useEffect, useRef, useState } from "react";

import { cx } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import type { ResumeDocument, TemplateId } from "@/lib/resume/schema";
import { TEMPLATES } from "@/templates/registry";

const MM_TO_PX = 96 / 25.4;

function paperPx(paper: ResumeDocument["settings"]["paper"]): { width: number; height: number } {
  return paper === "letter"
    ? { width: 215.9 * MM_TO_PX, height: 279.4 * MM_TO_PX }
    : { width: 210 * MM_TO_PX, height: 297 * MM_TO_PX };
}

/**
 * Live preview. Renders the real template with CSS `transform: scale()` so the
 * paper keeps its true A4/Letter layout while fitting the pane. Page count is
 * measured from layout height (transforms do not affect layout metrics).
 */
export function PreviewPane({
  doc,
  locale,
  templateId,
  onPagesChange,
}: {
  doc: ResumeDocument;
  locale: Locale;
  templateId: TemplateId;
  onPagesChange?: (pages: number) => void;
}) {
  const { Component } = TEMPLATES[templateId];
  const wrapRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const { width: pageWidth, height: pageHeight } = paperPx(doc.settings.paper);
  const [zoom, setZoom] = useState(0.75);
  const [naturalHeight, setNaturalHeight] = useState(pageHeight);

  // Fit the paper to the pane width.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const update = () => {
      const available = wrap.clientWidth - 32;
      setZoom(Math.max(0.3, Math.min(1, available / pageWidth)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [pageWidth]);

  // Measure content height → page count.
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const measure = () => {
      const height = page.offsetHeight;
      setNaturalHeight(height);
      const count = Math.max(1, Math.ceil(height / pageHeight - 0.02));
      onPagesChange?.(count);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    return () => observer.disconnect();
  }, [doc, templateId, pageHeight, onPagesChange]);

  const scaledHeight = Math.max(pageHeight, naturalHeight) * zoom;

  return (
    <div
      ref={wrapRef}
      className="overflow-auto rounded-xl border border-line bg-[#e9e7e2] p-4"
    >
      <div
        className="relative mx-auto"
        style={{ width: pageWidth * zoom, height: scaledHeight }}
      >
        <div
          ref={pageRef}
          className={cx("cv-shadow absolute top-0 left-0 w-max", doc.settings.paper === "a4" && "cv-guides")}
          style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
        >
          <Component doc={doc} locale={locale} />
        </div>
      </div>
    </div>
  );
}
