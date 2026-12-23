import "server-only";
import fs from "node:fs";
import path from "node:path";

import { cookies, headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { agency, type Entry, type Kind, type AgencySettings } from "./model";
export const local =
  process.env.NODE_ENV === "development" &&
  process.env.CONTENT_MODE !== "live" &&
  !process.env.VERCEL;
export const demo = local;
export const base = process.env.APPROVED_BASE_URL?.replace(/\/$/, "") || "";
const root = path.join(
  process.cwd(),
  process.env.CJA_QA === "1" ? ".local/qa" : ".local",
);
let database: import("node:sqlite").DatabaseSync | undefined;
export function db() {
  if (!local) throw Error("Local editing is disabled.");
  if (!database) {
    fs.mkdirSync(root, { recursive: true });
    const { DatabaseSync } = process.getBuiltinModule(
      "node:sqlite",
    ) as typeof import("node:sqlite");
    database = new DatabaseSync(path.join(root, "sandbox.sqlite"));
    database.exec(
      "PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS records(kind TEXT,id TEXT,slug TEXT,data TEXT,PRIMARY KEY(kind,id),UNIQUE(kind,slug));CREATE TABLE IF NOT EXISTS redirects(kind TEXT,slug TEXT,id TEXT,PRIMARY KEY(kind,slug));CREATE TABLE IF NOT EXISTS revisions(id INTEGER PRIMARY KEY,record_id TEXT,data TEXT);CREATE TABLE IF NOT EXISTS flags(name TEXT PRIMARY KEY);",
    );
    if (!database.prepare("SELECT name FROM flags WHERE name='seed'").get()) {
      database.exec("BEGIN IMMEDIATE");
      try {
        for (const [kind, file] of [
          ["properties", "preview-properties"],
          ["posts", "editorial"],
          ["videos", "preview-videos"],
        ]) {
          const p = path.join(process.cwd(), "content", file + ".json");
          if (fs.existsSync(p))
            for (const e of JSON.parse(fs.readFileSync(p, "utf8"))) {
              const record = { ...e, status: "published", demo: true };
              database
                .prepare("INSERT OR IGNORE INTO records VALUES(?,?,?,?)")
                .run(kind, e.id, e.slug, JSON.stringify(record));
            }
        }
        database.exec("INSERT INTO flags VALUES('seed');COMMIT");
      } catch (e) {
        database.exec("ROLLBACK");
        throw e;
      }
    }
  }
  return database;
}
export function backend(token?: string, service = false) {
  const url = process.env.SUPABASE_URL,
    key = service
      ? process.env.SUPABASE_SERVICE_ROLE_KEY
      : process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: token ? { Authorization: "Bearer " + token } : {},
      fetch: (url, opts) => fetch(url, { ...opts, cache: "no-store" }),
    },
  });
}
export async function session() {
  const h = await headers(),
    c = await cookies();
  if (
    local &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h.get("host") || "") &&
    c.get("cja_sandbox")?.value === "open"
  )
    return { role: "owner", token: "local", id: "local-editor" };
  const token = c.get("cja_access")?.value;
  if (!token) return null;
  const b = backend(token);
  if (!b) return null;
  const {
    data: { user },
  } = await b.auth.getUser(token);
  if (!user) return null;
  const { data } = await b
    .from("cja_profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return data ? { role: data.role as string, token, id: user.id } : null;
}
export async function records(
  kind: Kind,
  privateToken?: string,
): Promise<Entry[]> {
  if (local) {
    return db()
      .prepare("SELECT data FROM records WHERE kind=? ORDER BY rowid")
      .all(kind)
      .map((r) => JSON.parse(String(r.data)) as Entry)
      .filter((e) => privateToken || e.status === "published");
  }
  const b = backend(privateToken);
  if (!b) return [];
  const q = b
    .from("cja_records")
    .select("payload")
    .eq("kind", kind)
    .eq("demo", false);
  if (!privateToken) q.eq("status", "published");
  const { data, error } = await q.order("updated_at", { ascending: false });
  if (error) throw Error("The catalogue is temporarily unavailable.");
  return (data ?? []).map((r) => r.payload as Entry);
}
export async function settings(privateToken?: string) {
  const defaults: AgencySettings = {
    ...agency.defaults,
    owner: "Mr. Purushottam Roy",
    startYear: 1994,
    proofText: "500+ happy customers",
  };
  let configured: Partial<typeof defaults> = {};
  if (local || privateToken) {
    const [r] = await records("settings", privateToken);
    configured = r?.contact || {};
  } else {
    const b = backend();
    if (b) {
      const r = await b.rpc("cja_public_settings");
      if (r.error) throw Error("Office settings are temporarily unavailable.");
      configured = r.data || {};
    }
  }
  const s = { ...defaults, ...configured };
  if (!privateToken) {
    if (!s.proofApproved) s.proofText = "";
    if (!demo && !s.ownerApproved) s.owner = "";
    if (!demo && !s.historyApproved) s.startYear = 0;
    if (!demo)
      s.featuredIds = s.featuredIds.filter((id) => !/^CJ-\d{2}$/.test(id));
  }
  return s;
}
export async function oldSlug(kind: Kind, slug: string) {
  if (local)
    return db()
      .prepare("SELECT id FROM redirects WHERE kind=? AND slug=?")
      .get(kind, slug)?.id;
  const b = backend();
  return b
    ? (
        await b
          .from("cja_redirects")
          .select("record_id")
          .eq("kind", kind)
          .eq("slug", slug)
          .maybeSingle()
      ).data?.record_id
    : null;
}
export async function save(
  kind: Kind,
  e: Entry,
  token: string,
  expected?: string,
) {
  if (local) {
    const d = db();
    d.exec("BEGIN IMMEDIATE");
    try {
      const old = d
        .prepare("SELECT data,slug FROM records WHERE kind=? AND id=?")
        .get(kind, e.id);
      if (
        expected &&
        (!old || JSON.parse(String(old.data)).updatedAt !== expected)
      )
        throw Error(
          "Another editor saved this record. Reload before continuing.",
        );
      if (old) {
        d.prepare("INSERT INTO revisions(record_id,data) VALUES(?,?)").run(
          e.id,
          old.data,
        );
        if (old.slug !== e.slug)
          d.prepare("INSERT OR REPLACE INTO redirects VALUES(?,?,?)").run(
            kind,
            old.slug,
            e.id,
          );
      }
      d.prepare(
        "INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET slug=excluded.slug,data=excluded.data",
      ).run(kind, e.id, e.slug, JSON.stringify({ ...e, demo: true }));
      d.exec("COMMIT");
    } catch (err) {
      d.exec("ROLLBACK");
      throw err;
    }
    return;
  }
  const b = backend(token);
  if (!b) throw Error("Database unavailable.");
  const row = {
    kind,
    id: e.id,
    slug: e.slug,
    status: e.status,
    demo: false,
    payload: { ...e, demo: false },
    updated_at: e.updatedAt,
  };
  const table = b.from("cja_records");
  const { data, error } = expected
    ? await table
        .update(row)
        .eq("kind", kind)
        .eq("id", e.id)
        .eq("payload->>updatedAt", expected)
        .select("id")
    : await table.upsert(row, { onConflict: "kind,id" }).select("id");
  if (!error && expected && !data?.length)
    throw Error("Another editor saved this record. Reload before continuing.");
  if (error)
    throw Error(
      error.code === "23505"
        ? "That slug is in use."
        : "The record could not be saved.",
    );
}
