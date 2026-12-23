import { cookies } from "next/headers";
import { backend, local, session, records, save } from "./store";
import { safeMedia, slugify, agency, type Entry, type Kind } from "./model";
export const can = (role: string, k: string) =>
  role === "owner" ||
  (role === "editor" &&
    ["posts", "properties", "videos", "media"].includes(k)) ||
  (role === "lead_manager" && k === "enquiries");
export async function setAuth(
  access: string,
  refresh: string,
  expires: number,
) {
  const c = await cookies(),
    opt = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
  c.set("cja_access", access, { ...opt, maxAge: expires });
  c.set("cja_refresh", refresh, { ...opt, maxAge: 60 * 60 * 24 * 7 });
}
export function goodSource(s: string) {
  if (s === "/media/plot-journal.mp4") return true;
  try {
    const u = new URL(s);
    return (
      u.protocol === "https:" &&
      (((u.hostname === "www.youtube.com" || u.hostname === "youtube.com") &&
        u.pathname === "/watch" &&
        /^[\w-]{11}$/.test(u.searchParams.get("v") || "")) ||
        (u.hostname === "youtu.be" && /^\/[\w-]{11}$/.test(u.pathname)))
    );
  } catch {
    return false;
  }
}
export function verifyEntry(kind: Kind, raw: Entry, old?: Entry): Entry {
  if (!raw || typeof raw !== "object" || !/^[-\w]{1,80}$/.test(raw.id))
    throw Error("Invalid record ID.");
  const e: Entry = {
    id: raw.id,
    slug: slugify(String(raw.slug || raw.title || "")),
    title: String(raw.title || "")
      .trim()
      .slice(0, 240),
    cover: "",
    status: raw.status,
    demo: local,
    updatedAt: new Date().toISOString(),
  };
  if (
    !e.slug ||
    e.slug.length > 160 ||
    !e.title ||
    !["draft", "published", "archived"].includes(e.status)
  )
    throw Error("Enter a title, a unique slug and a valid status.");
  if (!local && (raw.demo || /^CJ-\d\d$/.test(e.id)))
    throw Error("Sample records cannot become live inventory.");
  for (const k of [
    "category",
    "excerpt",
    "body",
    "author",
    "nextLabel",
    "seoTitle",
    "seoDescription",
    "location",
    "type",
    "basis",
    "intent",
    "possession",
    "availability",
    "furnishing",
    "date",
    "checked",
    "source",
    "rights",
    "caption",
    "projectRegistration",
    "frontage",
    "facing",
    "units",
  ] as const)
    if (typeof raw[k] === "string")
      e[k] = raw[k].slice(0, k === "body" ? 100000 : 2000);
  for (const k of [
    "price",
    "area",
    "bhk",
    "deposit",
    "maintenance",
    "duration",
    "sortOrder",
  ] as const)
    if (raw[k] !== undefined) {
      if (!Number.isFinite(raw[k]) || raw[k]! < 0)
        throw Error("Enter valid positive amounts.");
      e[k] = raw[k];
    }
  for (const k of ["relatedIds", "questions", "features", "captions"] as const)
    if (Array.isArray(raw[k]))
      e[k] = raw[k]
        .filter((x) => typeof x === "string")
        .map((x) => x.slice(0, 1000))
        .slice(0, 70);
  for (const k of ["cover", "socialImage", "floorplan"] as const)
    if (raw[k]) {
      e[k] = safeMedia(raw[k]);
      if (!e[k]) throw Error("Use an image from the media library.");
    }
  if (raw.map) {
    try {
      const u = new URL(raw.map);
      if (
        u.protocol !== "https:" ||
        !["maps.app.goo.gl", "www.google.com", "maps.google.com"].includes(
          u.hostname,
        )
      )
        throw Error();
      e.map = u.href;
    } catch {
      throw Error("Use an approved public Google Maps link.");
    }
  }
  if (raw.brochure) {
    try {
      const u = new URL(raw.brochure);
      if (u.protocol !== "https:" || !u.pathname.toLowerCase().endsWith(".pdf"))
        throw Error();
      e.brochure = u.href;
    } catch {
      throw Error("Use an approved HTTPS brochure PDF URL.");
    }
  }
  if (raw.nextUrl && /^\/[\w/?=&-]*$/.test(raw.nextUrl))
    e.nextUrl = raw.nextUrl;
  e.gallery = (raw.gallery || []).map(safeMedia).filter(Boolean).slice(0, 60);
  e.featured = raw.featured === true;
  e.approved = raw.approved === true;
  e.publishedAt =
    old?.publishedAt || (e.status === "published" ? e.updatedAt : undefined);
  if (kind === "settings") {
    e.contact = {};
    const src = raw.contact || {};
    for (const [k, v] of Object.entries(agency.defaults)) {
      const value = src[k as keyof typeof src];
      if (value !== undefined && typeof value === typeof v)
        Object.assign(e.contact, { [k]: value });
    }
    const s = { ...agency.defaults, ...e.contact };
    if (
      !/^\+[1-9]\d{6,14}$/.test(s.tel) ||
      !/^\S+@\S+\.\S+$/.test(s.email) ||
      (s.whatsapp && !/^\+?\d{7,15}$/.test(s.whatsapp)) ||
      (s.adityaMap &&
        (!/^https:\/\/(maps\.app\.goo\.gl\/|www\.google\.com\/maps\/)/.test(
          s.adityaMap,
        ) ||
          [agency.directions, agency.pin].includes(s.adityaMap)))
    )
      throw Error("Check phone, email, WhatsApp and separate map destination.");
    if (s.startYear < 1900 || s.startYear > new Date().getFullYear())
      throw Error("Enter a valid start year.");
    if (!safeMedia(s.logo)) throw Error("Select a valid logo asset.");
  }
  if (e.status === "published" && kind !== "settings") {
    if (!e.cover) throw Error("Choose a cover before publishing.");
    if (kind === "posts" && (!e.body || !e.author || !e.category || !e.excerpt))
      throw Error("Complete the article, byline, category and introduction.");
    if (
      kind === "properties" &&
      (!e.price ||
        !e.area ||
        !e.basis ||
        !e.type ||
        !e.location ||
        !e.checked ||
        !["buy", "rent"].includes(e.intent || "") ||
        (!local && !e.approved))
    )
      throw Error(
        "Complete the price, area, basis, intent, locality, type, last-checked date and publication approval.",
      );
    if (kind === "videos" && (!goodSource(e.source || "") || !e.body))
      throw Error("Add a supported YouTube URL and viewing notes.");
    if (kind === "media" && !e.rights)
      throw Error("Record permission and credit before publishing media.");
  }
  return e;
}
