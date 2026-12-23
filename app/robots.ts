import { demo, base } from "@/lib/store";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules:
      demo || !base
        ? { userAgent: "*", disallow: "/" }
        : {
            userAgent: "*",
            allow: "/",
            disallow: ["/admin", "/api", "/saved", "/compare", "/*?*"],
          },
    sitemap: !demo && base ? base + "/sitemap.xml" : undefined,
  };
}
