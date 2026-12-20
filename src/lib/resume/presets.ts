import type { Locale } from "@/lib/i18n/config";

import { newId } from "./ids";
import {
  type ResumeDocument,
  type ResumeItem,
  type ResumeSection,
  type SectionLayout,
  type SectionPreset,
  type SectionType,
} from "./schema";

/** Fields the editor renders for a given section type. */
export type ItemField =
  | "title"
  | "subtitle"
  | "organization"
  | "location"
  | "dates"
  | "summary"
  | "bullets"
  | "tags"
  | "url";

type SectionMeta = {
  layout: SectionLayout;
  titles: Record<Locale, string>;
  fields: ItemField[];
  /** Short hint shown under the section title in the editor. */
  hint?: Record<Locale, string>;
};

export const SECTION_META: Record<SectionType, SectionMeta> = {
  experience: {
    layout: "entries",
    titles: {
      en: "Work experience",
      fr: "Expérience professionnelle",
      ar: "الخبرة المهنية",
    },
    fields: ["title", "organization", "location", "dates", "bullets"],
  },
  education: {
    layout: "entries",
    titles: { en: "Education", fr: "Formation", ar: "التعليم" },
    fields: ["title", "organization", "location", "dates", "summary", "bullets"],
  },
  projects: {
    layout: "entries",
    titles: { en: "Projects", fr: "Projets", ar: "المشاريع" },
    fields: ["title", "subtitle", "dates", "url", "bullets"],
  },
  skills: {
    layout: "tags",
    titles: { en: "Skills", fr: "Compétences", ar: "المهارات" },
    fields: ["tags"],
  },
  languages: {
    layout: "inline",
    titles: { en: "Languages", fr: "Langues", ar: "اللغات" },
    fields: ["title", "subtitle"],
  },
  certifications: {
    layout: "entries",
    titles: { en: "Certifications", fr: "Certifications", ar: "الشهادات" },
    fields: ["title", "organization", "dates", "url"],
  },
  publications: {
    layout: "entries",
    titles: { en: "Publications", fr: "Publications", ar: "المنشورات" },
    fields: ["title", "subtitle", "organization", "dates", "url"],
  },
  awards: {
    layout: "entries",
    titles: { en: "Awards", fr: "Distinctions", ar: "الجوائز" },
    fields: ["title", "organization", "dates"],
  },
  volunteering: {
    layout: "entries",
    titles: { en: "Volunteering", fr: "Bénévolat", ar: "العمل التطوعي" },
    fields: ["title", "organization", "location", "dates", "bullets"],
  },
  interests: {
    layout: "tags",
    titles: { en: "Interests", fr: "Centres d'intérêt", ar: "الاهتمامات" },
    fields: ["tags"],
  },
  custom: {
    layout: "entries",
    titles: { en: "Additional information", fr: "Informations complémentaires", ar: "معلومات إضافية" },
    fields: ["title", "subtitle", "dates", "summary", "bullets"],
  },
};

/**
 * Section sets per audience. The academic preset mirrors the reference CV
 * (education, experience, publications, awards), the student preset leads
 * with education and projects because there is little work history yet.
 */
export const PRESET_SECTIONS: Record<SectionPreset, SectionType[]> = {
  student: [
    "education",
    "experience",
    "projects",
    "skills",
    "languages",
    "certifications",
    "awards",
  ],
  junior: [
    "experience",
    "education",
    "projects",
    "skills",
    "languages",
    "certifications",
  ],
  academic: ["education", "experience", "publications", "awards", "skills", "languages"],
};

export function emptyItem(): ResumeItem {
  return {
    id: newId("item"),
    title: "",
    subtitle: "",
    organization: "",
    location: "",
    start: "",
    end: "",
    current: false,
    summary: "",
    bullets: [],
    tags: [],
    url: "",
  };
}

export function createSection(type: SectionType, locale: Locale): ResumeSection {
  const meta = SECTION_META[type];
  return {
    id: newId("sec"),
    type,
    title: meta.titles[locale],
    visible: true,
    layout: meta.layout,
    items: [emptyItem()],
  };
}

export function createDocument(options: {
  locale: Locale;
  preset?: SectionPreset;
}): ResumeDocument {
  const preset = options.preset ?? "student";
  return {
    personal: {
      fullName: "",
      headline: "",
      email: "",
      phone: "",
      city: "",
      country: "",
      links: [],
    },
    summary: "",
    sections: PRESET_SECTIONS[preset].map((type) => createSection(type, options.locale)),
    settings: {
      paper: "a4",
      accent: "#1f2937",
      fontScale: 1,
      showPhoto: false,
      dateStyle: "numeric",
    },
  };
}

/** Deep clone through structuredClone — documents are plain JSON by design. */
export function cloneDocument(document: ResumeDocument): ResumeDocument {
  return structuredClone(document);
}
