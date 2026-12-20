import type { Locale } from "@/lib/i18n/config";

import { emptyItem, createSection } from "./presets";
import type { ResumeDocument, ResumeItem, ResumeSection } from "./schema";

function item(partial: Partial<ResumeItem>): ResumeItem {
  return { ...emptyItem(), ...partial };
}

function section(
  type: ResumeSection["type"],
  locale: Locale,
  items: ResumeItem[],
): ResumeSection {
  return { ...createSection(type, locale), items };
}

function base(locale: Locale): Pick<ResumeDocument, "summary" | "settings"> {
  return {
    summary: "",
    settings: {
      paper: "a4",
      accent: "#1f2937",
      fontScale: 1,
      showPhoto: false,
      dateStyle: "numeric",
    },
  };
}

function frenchSample(): ResumeDocument {
  return {
    ...base("fr"),
    personal: {
      fullName: "Yasmine Benali",
      headline: "Étudiante en M2 Data Science · recherche une alternance",
      email: "yasmine.benali@example.com",
      phone: "+212 6 61 23 45 67",
      city: "Rabat",
      country: "Maroc",
      links: [
        { id: "l1", kind: "linkedin", label: "LinkedIn", url: "linkedin.com/in/ybenali" },
        { id: "l2", kind: "github", label: "GitHub", url: "github.com/ybenali" },
      ],
    },
    summary:
      "Étudiante en master de science des données, à l'aise avec Python, SQL et la visualisation. J'ai mené trois projets de bout en bout, du nettoyage des données à la mise en production d'un tableau de bord. Je cherche une alternance en analyse de données à partir de septembre 2025.",
    sections: [
      section("education", "fr", [
        item({
          title: "Master MIAGE, spécialité Data Science",
          organization: "Université Mohammed V",
          location: "Rabat",
          start: "2024-09",
          end: "2026-06",
          current: true,
          bullets: [
            "Moyenne 15,8/20 au premier semestre, major de promotion.",
            "Cours : apprentissage automatique, bases de données, statistiques appliquées.",
          ],
        }),
        item({
          title: "Licence Mathématiques et informatique",
          organization: "Université Mohammed V",
          location: "Rabat",
          start: "2021-09",
          end: "2024-06",
          summary: "Mention bien.",
        }),
      ]),
      section("experience", "fr", [
        item({
          title: "Stage — Analyste de données",
          organization: "Attijariwafa Bank",
          location: "Casablanca",
          start: "2024-06",
          end: "2024-08",
          bullets: [
            "Automatisé un rapport mensuel de 40 pages avec Python et Power BI : délai de production ramené de 3 jours à 4 heures.",
            "Consolidé 12 sources de données clients, soit environ 800 000 lignes.",
          ],
        }),
      ]),
      section("projects", "fr", [
        item({
          title: "Prédiction du désabonnement client",
          subtitle: "Python · scikit-learn · Streamlit",
          start: "2025-01",
          end: "2025-04",
          url: "github.com/ybenali/churn",
          bullets: [
            "Modèle de classification (AUC 0,87) entraîné sur 50 000 clients.",
            "Interface Streamlit pour tester un profil client en direct.",
          ],
        }),
        item({
          title: "Tableau de bord des dépenses publiques",
          subtitle: "dbt · PostgreSQL · Metabase",
          start: "2024-10",
          end: "2024-12",
          bullets: [
            "Modélisé 6 ans de données budgétaires ouvertes en 4 tables analytiques.",
            "Publié un tableau de bord utilisé par 200 étudiants en économie.",
          ],
        }),
      ]),
      section("skills", "fr", [
        item({
          tags: [
            "Python",
            "SQL",
            "pandas",
            "scikit-learn",
            "Power BI",
            "Git",
            "Statistiques",
            "Excel avancé",
          ],
        }),
      ]),
      section("languages", "fr", [
        item({ title: "Arabe", subtitle: "Langue maternelle" }),
        item({ title: "Français", subtitle: "Courant (C1)" }),
        item({ title: "Anglais", subtitle: "Professionnel (B2)" }),
      ]),
      section("certifications", "fr", [
        item({
          title: "Google Data Analytics",
          organization: "Coursera",
          end: "2024-03",
        }),
      ]),
      section("awards", "fr", [
        item({
          title: "Bourse d'excellence",
          organization: "Fondation Mohammed V",
          end: "2023-09",
        }),
      ]),
    ],
  };
}

function englishSample(): ResumeDocument {
  return {
    ...base("en"),
    personal: {
      fullName: "Omar Haddad",
      headline: "Junior frontend developer",
      email: "omar.haddad@example.com",
      phone: "+212 6 12 98 44 21",
      city: "Casablanca",
      country: "Morocco",
      links: [
        { id: "l1", kind: "github", label: "GitHub", url: "github.com/ohaddad" },
        { id: "l2", kind: "portfolio", label: "Portfolio", url: "omarhaddad.dev" },
      ],
    },
    summary:
      "Frontend developer with two years of project work in React and TypeScript. I care about accessible interfaces, fast pages and code that other people can read. Looking for a first full-time role on a product team.",
    sections: [
      section("experience", "en", [
        item({
          title: "Frontend developer (part-time)",
          organization: "Dar Digital, remote",
          location: "Casablanca",
          start: "2024-03",
          current: true,
          bullets: [
            "Rebuilt the booking flow in React and TypeScript, cutting the drop-off rate by 18%.",
            "Set up a component library used across three client projects.",
          ],
        }),
        item({
          title: "Web development intern",
          organization: "Atlas Studio",
          location: "Casablanca",
          start: "2023-06",
          end: "2023-09",
          bullets: [
            "Delivered four responsive marketing sites from Figma to production.",
            "Improved Lighthouse performance scores from 62 to 94.",
          ],
        }),
      ]),
      section("education", "en", [
        item({
          title: "BSc Computer Science",
          organization: "Hassan II University",
          location: "Casablanca",
          start: "2021-09",
          end: "2024-06",
          summary: "Graduated with honours. Dissertation on accessible design systems.",
        }),
      ]),
      section("projects", "en", [
        item({
          title: "Prayer-time PWA",
          subtitle: "Next.js · TypeScript · Supabase",
          start: "2024-08",
          end: "2024-11",
          url: "github.com/ohaddad/prayer-pwa",
          bullets: [
            "Offline-first prayer times app with 3 000 monthly users.",
            "Server-rendered pages with a 98 Lighthouse accessibility score.",
          ],
        }),
      ]),
      section("skills", "en", [
        item({
          tags: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Supabase", "Git", "Figma"],
        }),
      ]),
      section("languages", "en", [
        item({ title: "Arabic", subtitle: "Native" }),
        item({ title: "French", subtitle: "Fluent (C1)" }),
        item({ title: "English", subtitle: "Professional (B2)" }),
      ]),
      section("certifications", "en", [
        item({ title: "Meta Front-End Developer", organization: "Coursera", end: "2024-01" }),
      ]),
    ],
  };
}

function arabicSample(): ResumeDocument {
  return {
    ...base("ar"),
    personal: {
      fullName: "سارة العلوي",
      headline: "طالبة هندسة معلوماتية · باحثة عن تدريب",
      email: "sara.alaoui@example.com",
      phone: "+212 6 55 71 08 33",
      city: "الرباط",
      country: "المغرب",
      links: [
        { id: "l1", kind: "linkedin", label: "LinkedIn", url: "linkedin.com/in/salaoui" },
        { id: "l2", kind: "github", label: "GitHub", url: "github.com/salaoui" },
      ],
    },
    summary:
      "طالبة في السنة الرابعة هندسة معلوماتية، أشتغل بـ Python وSQL وأحب تحويل البيانات إلى أدوات عملية. أنجزت ثلاثة مشاريع كاملة من جمع البيانات إلى الواجهة النهائية، وأبحث عن تدريب في هندسة البرمجيات صيف 2026.",
    sections: [
      section("education", "ar", [
        item({
          title: "دبلوم مهندس في المعلوماتية",
          organization: "المدرسة الوطنية العليا للمعلوميات وتحليل النظم",
          location: "الرباط",
          start: "2022-09",
          end: "2027-06",
          current: true,
          bullets: [
            "معدل 15,4 من 20 في السنة الثالثة.",
            "مواد أساسية: قواعد البيانات، الخوارزميات، هندسة البرمجيات.",
          ],
        }),
      ]),
      section("experience", "ar", [
        item({
          title: "تدريب — مطوّرة واجهات",
          organization: "شركة أطلس ديجيتال",
          location: "الدار البيضاء",
          start: "2025-07",
          end: "2025-08",
          bullets: [
            "طوّرت لوحة تحكم داخلية بـ React وTypeScript يستعملها 40 موظفاً.",
            "خفّضت زمن تحميل الصفحة الرئيسية من 4,2 إلى 1,6 ثانية.",
          ],
        }),
      ]),
      section("projects", "ar", [
        item({
          title: "منصة حجز مواعيد طبية",
          subtitle: "Next.js · Supabase · Tailwind",
          start: "2025-03",
          end: "2025-06",
          url: "github.com/salaoui/clinic",
          bullets: [
            "تطبيق كامل مع تسجيل دخول، تقويم مواعيد وإشعارات بريدية.",
            "واجهة عربية بالكامل مع دعم الاتجاه من اليمين إلى اليسار.",
          ],
        }),
      ]),
      section("skills", "ar", [
        item({
          tags: ["Python", "SQL", "React", "TypeScript", "Git", "Figma", "قواعد البيانات"],
        }),
      ]),
      section("languages", "ar", [
        item({ title: "العربية", subtitle: "اللغة الأم" }),
        item({ title: "الفرنسية", subtitle: "متقنة (C1)" }),
        item({ title: "الإنجليزية", subtitle: "مهنية (B2)" }),
      ]),
      section("certifications", "ar", [
        item({ title: "أساسيات تحليل البيانات", organization: "Coursera", end: "2024-05" }),
      ]),
    ],
  };
}

const SAMPLES: Record<Locale, () => ResumeDocument> = {
  fr: frenchSample,
  en: englishSample,
  ar: arabicSample,
};

/** A complete, realistic document used for previews and local-mode seeding. */
export function sampleDocument(locale: Locale): ResumeDocument {
  return SAMPLES[locale]();
}
