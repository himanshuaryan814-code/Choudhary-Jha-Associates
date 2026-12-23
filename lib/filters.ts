import type { Entry } from "./model";
export type Filters = Record<string, string>;
export function filtered(all: Entry[], f: Filters) {
  const query = (f.q || "").trim().toLowerCase(),
    rent = f.intent === "rent";
  const n = (k: string) =>
    f[k] && Number.isFinite(Number(f[k])) && Number(f[k]) >= 0
      ? Number(f[k])
      : undefined;
  const out = all.filter(
    (p) =>
      p.intent === (rent ? "rent" : "buy") &&
      (!query ||
        [p.title, p.location, p.type, p.id].some((s) =>
          s?.toLowerCase().includes(query),
        )) &&
      (!f.location || p.location === f.location) &&
      (!f.type || p.type === f.type) &&
      (!n("bhk") || p.bhk === n("bhk")) &&
      (!f.status || f.status === p.possession) &&
      (!rent || !f.furnishing || p.furnishing === f.furnishing) &&
      (!f.basis || p.basis === f.basis) &&
      (n("min") === undefined || p.price! >= n("min")!) &&
      (n("max") === undefined || p.price! <= n("max")!) &&
      (n("area") === undefined || p.area! >= n("area")!),
  );
  return out.sort((a, b) =>
    f.sort === "low"
      ? a.price! - b.price!
      : f.sort === "high"
        ? b.price! - a.price!
        : b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id),
  );
}
