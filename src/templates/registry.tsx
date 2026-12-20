import type { ComponentType } from "react";

import type { MessageKey } from "@/lib/i18n/dictionaries";
import type { TemplateId } from "@/lib/resume/schema";

import { ClassicTemplate } from "./ClassicTemplate";
import { CompactTemplate } from "./CompactTemplate";
import { ModernTemplate } from "./ModernTemplate";
import type { TemplateProps } from "./primitives";

export type { TemplateProps };

export type TemplateDefinition = {
  id: TemplateId;
  nameKey: MessageKey;
  descriptionKey: MessageKey;
  Component: ComponentType<TemplateProps>;
  /** Default accent suggested when switching to this template. */
  defaultAccent: string;
};

/** Templates are code, not database rows: shipping one is a deploy. */
export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  classic: {
    id: "classic",
    nameKey: "templates.classic",
    descriptionKey: "templates.classicDesc",
    Component: ClassicTemplate,
    defaultAccent: "#1f2937",
  },
  compact: {
    id: "compact",
    nameKey: "templates.compact",
    descriptionKey: "templates.compactDesc",
    Component: CompactTemplate,
    defaultAccent: "#1f2937",
  },
  modern: {
    id: "modern",
    nameKey: "templates.modern",
    descriptionKey: "templates.modernDesc",
    Component: ModernTemplate,
    defaultAccent: "#0f766e",
  },
};

export const TEMPLATE_LIST: TemplateDefinition[] = Object.values(TEMPLATES);
