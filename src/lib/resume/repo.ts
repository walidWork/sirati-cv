"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Locale } from "@/lib/i18n/config";
import { getSupabaseBrowser } from "@/lib/supabase/client";

import { newId } from "./ids";
import { sampleDocument } from "./sample";
import {
  SCHEMA_VERSION,
  parseDocument,
  resumeRecordSchema,
  type ResumeDocument,
  type ResumeRecord,
  type ResumeSummary,
  type TemplateId,
} from "./schema";

export type CreateResumeInput = {
  title: string;
  locale: Locale;
  templateId: TemplateId;
  document: ResumeDocument;
};

export type SaveResumePatch = {
  title?: string;
  locale?: Locale;
  templateId?: TemplateId;
  document?: ResumeDocument;
};

export interface ResumeRepo {
  list(): Promise<ResumeSummary[]>;
  get(id: string): Promise<ResumeRecord | null>;
  create(input: CreateResumeInput): Promise<ResumeRecord>;
  save(id: string, patch: SaveResumePatch): Promise<ResumeRecord>;
  remove(id: string): Promise<void>;
  duplicate(id: string): Promise<ResumeRecord | null>;
}

function toSummary(record: ResumeRecord): ResumeSummary {
  return {
    id: record.id,
    title: record.title,
    locale: record.locale,
    templateId: record.templateId,
    updatedAt: record.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// Local draft adapter — used when Supabase is not configured (development,
// demos, offline). Data never leaves the browser.
// ---------------------------------------------------------------------------

const LOCAL_KEY = "sirati.resumes.v1";

function localRead(): ResumeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      const result = resumeRecordSchema.safeParse(entry);
      return result.success ? [result.data] : [];
    });
  } catch {
    return [];
  }
}

function localWrite(rows: ResumeRecord[]): void {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
}

const SAMPLE_TITLES: Record<Locale, string> = {
  fr: "Mon premier CV",
  en: "My first CV",
  ar: "سيرتي الأولى",
};

function createLocalRepo(uiLocale: Locale): ResumeRepo {
  function ensureSeeded(): ResumeRecord[] {
    if (typeof window === "undefined") return [];
    if (window.localStorage.getItem(LOCAL_KEY) === null) {
      const now = new Date().toISOString();
      const seed: ResumeRecord = {
        id: newId("cv"),
        title: SAMPLE_TITLES[uiLocale],
        locale: uiLocale,
        templateId: "classic",
        document: sampleDocument(uiLocale),
        schemaVersion: SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
      };
      localWrite([seed]);
      return [seed];
    }
    return localRead();
  }

  return {
    async list() {
      return ensureSeeded()
        .map(toSummary)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async get(id) {
      return ensureSeeded().find((row) => row.id === id) ?? null;
    },
    async create(input) {
      const now = new Date().toISOString();
      const record: ResumeRecord = {
        id: newId("cv"),
        title: input.title,
        locale: input.locale,
        templateId: input.templateId,
        document: input.document,
        schemaVersion: SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
      };
      const rows = ensureSeeded();
      rows.unshift(record);
      localWrite(rows);
      return record;
    },
    async save(id, patch) {
      const rows = ensureSeeded();
      const index = rows.findIndex((row) => row.id === id);
      if (index === -1) throw new Error("Resume not found");
      const next: ResumeRecord = {
        ...rows[index],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      rows[index] = next;
      localWrite(rows);
      return next;
    },
    async remove(id) {
      localWrite(ensureSeeded().filter((row) => row.id !== id));
    },
    async duplicate(id) {
      const rows = ensureSeeded();
      const source = rows.find((row) => row.id === id);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: ResumeRecord = {
        ...structuredClone(source),
        id: newId("cv"),
        title: `${source.title} (copy)`,
        createdAt: now,
        updatedAt: now,
      };
      rows.unshift(copy);
      localWrite(rows);
      return copy;
    },
  };
}

// ---------------------------------------------------------------------------
// Supabase adapter — RLS scopes every query to auth.uid().
// ---------------------------------------------------------------------------

type ResumeRow = {
  id: string;
  title: string;
  locale: string;
  template_id: string;
  document: unknown;
  schema_version: number;
  created_at: string;
  updated_at: string;
};

const SELECT_COLUMNS =
  "id,title,locale,template_id,document,schema_version,created_at,updated_at";

function rowToRecord(row: ResumeRow): ResumeRecord | null {
  const document = parseDocument(row.document);
  if (!document) return null;
  const parsed = resumeRecordSchema.safeParse({
    id: row.id,
    title: row.title,
    locale: row.locale,
    templateId: row.template_id,
    document,
    schemaVersion: row.schema_version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
  return parsed.success ? parsed.data : null;
}

function createSupabaseRepo(supabase: SupabaseClient): ResumeRepo {
  async function currentUserId(): Promise<string> {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw new Error("Not authenticated");
    return data.user.id;
  }

  const repo: ResumeRepo = {
    async list() {
      const { data, error } = await supabase
        .from("resumes")
        .select("id,title,locale,template_id,updated_at")
        .eq("is_archived", false)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id as string,
        title: row.title as string,
        locale: row.locale as Locale,
        templateId: row.template_id as TemplateId,
        updatedAt: row.updated_at as string,
      }));
    },

    async get(id) {
      const { data, error } = await supabase
        .from("resumes")
        .select(SELECT_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? rowToRecord(data as ResumeRow) : null;
    },

    async create(input) {
      const userId = await currentUserId();
      const { data, error } = await supabase
        .from("resumes")
        .insert({
          user_id: userId,
          title: input.title,
          locale: input.locale,
          template_id: input.templateId,
          document: input.document,
          schema_version: SCHEMA_VERSION,
        })
        .select(SELECT_COLUMNS)
        .single();
      if (error) throw error;
      const record = rowToRecord(data as ResumeRow);
      if (!record) throw new Error("Invalid record returned by database");
      return record;
    },

    async save(id, patch) {
      const update: Record<string, unknown> = {};
      if (patch.title !== undefined) update.title = patch.title;
      if (patch.locale !== undefined) update.locale = patch.locale;
      if (patch.templateId !== undefined) update.template_id = patch.templateId;
      if (patch.document !== undefined) update.document = patch.document;

      const { data, error } = await supabase
        .from("resumes")
        .update(update)
        .eq("id", id)
        .select(SELECT_COLUMNS)
        .single();
      if (error) throw error;
      const record = rowToRecord(data as ResumeRow);
      if (!record) throw new Error("Invalid record returned by database");
      return record;
    },

    async remove(id) {
      const { error } = await supabase.from("resumes").delete().eq("id", id);
      if (error) throw error;
    },

    async duplicate(id) {
      const source = await repo.get(id);
      if (!source) return null;
      const userId = await currentUserId();
      const { data, error } = await supabase
        .from("resumes")
        .insert({
          user_id: userId,
          title: `${source.title} (copy)`,
          locale: source.locale,
          template_id: source.templateId,
          document: source.document,
          schema_version: source.schemaVersion,
        })
        .select(SELECT_COLUMNS)
        .single();
      if (error) throw error;
      return data ? rowToRecord(data as ResumeRow) : null;
    },
  };

  return repo;
}

/** Supabase when configured, local drafts otherwise. */
export function getResumeRepo(uiLocale: Locale): ResumeRepo {
  const supabase = getSupabaseBrowser();
  return supabase ? createSupabaseRepo(supabase) : createLocalRepo(uiLocale);
}

export function isLocalDraftMode(): boolean {
  return getSupabaseBrowser() === null;
}
