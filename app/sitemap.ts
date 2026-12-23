import { demo, base, records } from "@/lib/store";
import { routes, type Kind } from "@/lib/model";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  if (!base || demo) return [];
  const pages = Object.keys(routes)
    .filter((k) => !["saved", "compare"].includes(k))
    .map((k) => ({ url: base + "/" + k }));
  for (const [kind, route] of [
    ["posts", "blog"],
    ["properties", "properties"],
    ["videos", "videos"],
  ])
    for (const p of await records(kind as Kind))
      pages.push({ url: base + "/" + route + "/" + p.slug });
  return pages;
}
