import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import {
  agency,
  routes,
  areas,
  slugify,
  type Kind,
  type Entry,
} from "@/lib/model";
import { records, settings, demo, base, oldSlug } from "@/lib/store";
import {
  Header,
  Footer,
  BottomBar,
  ArrowLink,
  Offices,
  Share,
} from "@/components/chrome";
import { Home, AreaCards, homePhotos } from "@/components/home";
import {
  Card,
  Sample,
  NoStock,
  Catalogue,
  CompareSaved,
} from "@/components/catalogue";
import {
  BlogIndex,
  Gallery,
  FAQs,
  Checklist,
  ReviewSlider,
  VideoPlayer,
} from "@/components/editorial";
import { PropertyDetail, ArticleDetail } from "@/components/detail";
import { EMI, CostPlanner, Converter } from "@/components/calculators";
import { Enquiry } from "@/components/forms";
import guides from "@/content/guides.json";
export const dynamic = "force-dynamic";
type Input = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const read = cache(records),
  kindMap: Record<string, Kind> = {
    properties: "properties",
    blog: "posts",
    videos: "videos",
  };
const descriptions: Record<string, string> = {
  properties:
    "Search by locality, usable area, budget and possession. Save homes and compare them before you visit.",
  blog: "Practical reading for your next viewing, handover or sale.",
  videos:
    "Watch property viewing notes, neighbourhood films and the agency introduction.",
  compare:
    "See price, usable area and timing together. Add up to three properties.",
  saved:
    "Your shortlist stays on this device. Select homes to compare or share.",
  "emi-calculator":
    "Estimate a monthly instalment and inspect the full repayment schedule.",
  "cost-planner":
    "Separate the purchase price, upfront cash and monthly costs.",
  "area-converter": "Convert a plot or floor area into units you can compare.",
  "book-a-visit":
    "Tell us where you would like to visit and when you are available.",
  contact:
    "Find the Wave City and Aditya World City offices and arrange a callback.",
  reviews: "Five-star highlights from the Wave Galleria Google Maps profile.",
  gallery: "Explore photographs by subject and open a larger view.",
};
async function info(params: Input["params"]) {
  const parts = (await params).path || [],
    key = parts.join("/"),
    kind = parts.length === 2 ? kindMap[parts[0]] : undefined,
    entry = kind
      ? (await read(kind)).find((p) => p.slug === parts[1])
      : undefined,
    g = guides[key as keyof typeof guides];
  return {
    parts,
    key,
    kind,
    entry,
    g,
    title: entry?.title || routes[key],
    desc:
      entry?.seoDescription ||
      entry?.excerpt ||
      entry?.body?.slice(0, 150) ||
      g?.intro ||
      descriptions[key] ||
      agency.description,
  };
}
export async function generateMetadata({
  params,
  searchParams,
}: Input): Promise<Metadata> {
  const { key, entry, title, desc } = await info(params);
  const no =
    demo ||
    !base ||
    ["saved", "compare"].includes(key) ||
    Object.keys(await searchParams).length > 0 ||
    !title;
  return {
    title: key
      ? (entry?.seoTitle || title || "Page not found") + " | " + agency.name
      : agency.title,
    description: desc,
    robots: { index: !no, follow: !demo },
    alternates: base && !no ? { canonical: base + "/" + key } : undefined,
    openGraph: {
      title: title || agency.title,
      description: desc,
      images: base
        ? [
            new URL(entry?.socialImage || entry?.cover || agency.hero, base)
              .href,
          ]
        : [],
    },
  };
}
export default async function Page({ params, searchParams }: Input) {
  const { key, parts, kind, entry, g, title, desc } = await info(params);
  if (!title) {
    if (kind) {
      const id = await oldSlug(kind, parts[1]),
        target = id && (await read(kind)).find((p) => p.id === id);
      if (target && typeof target === "object")
        redirect("/" + parts[0] + "/" + target.slug);
    }
    notFound();
  }
  const [items, ps, videos, media, s, query] = await Promise.all([
    read("properties"),
    read("posts"),
    read("videos"),
    read("media"),
    settings(),
    searchParams,
  ]);
  const posts = [...ps].sort((a, b) =>
    (b.publishedAt || "").localeCompare(a.publishedAt || ""),
  );
  const f = Object.fromEntries(
    Object.entries(query).filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  if (f.locality && !f.location) f.location = f.locality;
  const listing = items.find((x) => x.id === f.listing),
    visitHref =
      entry && kind === "properties"
        ? "/book-a-visit?listing=" + entry.id
        : "/book-a-visit";
  const intakeDemo = demo || process.env.LEAD_INTAKE_APPROVED !== "true";
  const links = g?.links?.length ? (
    <div className="guideLinks">
      {g.links.map((l) => (
        <ArrowLink key={l.href + l.label} href={l.href}>
          {l.label}
        </ArrowLink>
      ))}
    </div>
  ) : null;
  const sections = g && (
    <div className="guideSections">
      {g.sections.map((sec) => (
        <section key={sec.heading}>
          <h3>{sec.heading}</h3>
          <p>{sec.text}</p>
          {sec.items.length > 0 && (
            <ul>
              {sec.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
  const guideList = items.filter((p) =>
    key.startsWith("localities/")
      ? slugify(p.location || "") === parts[1]
      : key === "buy"
        ? p.intent === "buy"
        : key === "rent"
          ? p.intent === "rent"
          : key === "plots"
            ? p.type === "Residential plot"
            : key === "industrial"
              ? p.type === "Warehouse"
              : key === "commercial"
                ? ["Retail shop", "Office"].includes(p.type || "")
                : key === "new-launches"
                  ? p.possession === "New launch"
                  : key === "ready-to-move"
                    ? p.possession === "Ready to move"
                    : false,
  );
  const form = (k: string) => (
    <Enquiry
      kind={k}
      demo={intakeDemo}
      phone={s.phone}
      items={items}
      source={"/" + key}
      listing={listing}
      initialArea={f.location || ""}
    />
  );
  const areaPage = key.startsWith("localities/"),
    collection =
      areaPage ||
      [
        "buy",
        "rent",
        "plots",
        "industrial",
        "commercial",
        "new-launches",
        "ready-to-move",
      ].includes(key);
  let content: React.ReactNode;
  if (key === "")
    content = (
      <Home
        items={items}
        posts={posts}
        videos={videos}
        media={media}
        s={s}
        demo={demo}
      />
    );
  else if (entry && kind === "properties")
    content = <PropertyDetail p={entry} items={items} s={s} />;
  else if (entry && kind === "posts")
    content = <ArticleDetail p={entry} posts={posts} items={items} />;
  else if (entry && kind === "videos")
    content = (
      <>
        <VideoPlayer v={entry} />
        <div className="reading prose">
          <p>{entry.body}</p>
          {entry.source?.startsWith("https:") && (
            <ArrowLink href={entry.source}>Watch on YouTube</ArrowLink>
          )}
          <p>
            <Share />
          </p>
        </div>
        <div className="cards">
          {items
            .filter((p) => entry.relatedIds?.includes(p.id))
            .map((p) => (
              <Card p={p} key={p.id} />
            ))}
        </div>
      </>
    );
  else if (collection)
    content = (
      <>
        {areaPage && (
          <figure className="areaCover">
            <img
              src={"/media/locality-" + parts[1] + ".webp"}
              alt={"Area guide for " + title}
            />
            <figcaption>
              Neighbourhood guide · illustrative photography
            </figcaption>
          </figure>
        )}
        <Sample demo={demo} />
        {guideList.length ? (
          <div className="cards">
            {guideList.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <NoStock />
        )}
        {sections}
        {links}
        {["buy", "rent", "industrial"].includes(key) && (
          <section className="formBlock" id="requirements">
            <h2>Share your requirements</h2>
            {form("requirement")}
          </section>
        )}
      </>
    );
  else
    switch (key) {
      case "properties":
        content = <Catalogue initial={f} items={items} demo={demo} />;
        break;
      case "localities":
        content = (
          <>
            <AreaCards all demo={demo} />
            {sections}
            {links}
          </>
        );
        break;
      case "sell-or-rent-out":
        content = (
          <>
            <div className="formBlock">
              <h2>Your private property brief</h2>
              {form("owner")}
            </div>
            {sections}
            {links}
          </>
        );
        break;
      case "about":
      case "team":
        content = (
          <>
            <div className="storyBlock">
              <figure>
                <img src="/media/desk.webp" alt="Illustrative planning desk" />
                <figcaption>Illustrative image</figcaption>
              </figure>
              <div>
                <h2>
                  {key === "team" && (demo || s.ownerApproved)
                    ? s.owner
                    : key === "about" && (demo || s.historyApproved)
                      ? Math.floor(
                          (new Date().getFullYear() - s.startYear) / 10,
                        ) *
                          10 +
                        "+ years in real estate"
                      : "Local property advisors in Ghaziabad"}
                </h2>
                <p>
                  {key === "team" && (demo || s.ownerApproved)
                    ? "Owner, " + agency.name
                    : "Tell us your budget, daily commute and preferred move-in date. We’ll help you decide which places are worth a visit."}
                </p>
                <ArrowLink href="/contact">Contact the office</ArrowLink>
              </div>
            </div>
            {sections}
            {links}
            <Offices s={s} />
          </>
        );
        break;
      case "reviews":
        content = (
          <>
            <ReviewSlider excerpts={s.reviewExcerptsApproved} demo={demo} />
            <LiveReviews />
            <div className="guideLinks">
              <ArrowLink href={agency.pin}>
                Wave Galleria on Google Maps
              </ArrowLink>
            </div>
          </>
        );
        break;
      case "gallery":
        content = <Gallery photos={homePhotos(items, media, demo)} />;
        break;
      case "blog":
        content = <BlogIndex posts={posts} />;
        break;
      case "videos":
        content = (
          <div className="journalCards">
            {videos.map((v) => (
              <a key={v.id} href={"/videos/" + v.slug}>
                <img src={v.cover} alt={v.caption || v.title} />
                <p className="kicker">{v.category}</p>
                <h3>{v.title}</h3>
                <p>{v.excerpt}</p>
              </a>
            ))}
            {!videos.length && (
              <p>
                For a walkthrough of a particular property,{" "}
                <a href="/book-a-visit">arrange a viewing</a>.
              </p>
            )}
          </div>
        );
        break;
      case "emi-calculator":
        content = (
          <EMI
            initial={listing?.intent === "buy" ? String(listing.price) : ""}
            sample={listing?.demo}
          />
        );
        break;
      case "cost-planner":
        content = <CostPlanner />;
        break;
      case "area-converter":
        content = <Converter />;
        break;
      case "compare":
      case "saved":
        content = <CompareSaved items={items} mode={key} shared={f.ids} />;
        break;
      case "faq":
        content = <FAQs list={guides.faq.faqs} search />;
        break;
      case "buyers-guide":
        content = (
          <>
            {sections}
            <Checklist
              items={guides["buyers-guide"].sections.flatMap(
                (sec) => sec.items,
              )}
            />
            {links}
          </>
        );
        break;
      case "book-a-visit":
        content = (
          <div className="formBlock">
            {listing?.demo && (
              <p>
                Demo listing · Ask about similar properties in{" "}
                {listing.location}.
              </p>
            )}
            {form("visit")}
          </div>
        );
        break;
      case "contact":
        content = (
          <>
            <Offices s={s} />
            <section className="guideSections">
              <section>
                <h3>Aditya World City office</h3>
                <p>{s.adityaAddress}</p>
                <p>Call the Wave City office to arrange an appointment.</p>
                {s.adityaMap && (
                  <ArrowLink href={s.adityaMap}>
                    Aditya World City directions
                  </ArrowLink>
                )}
              </section>
              <section>
                <h3>Request a callback</h3>
                {form("callback")}
              </section>
            </section>
          </>
        );
        break;
      default:
        content = (
          <>
            {sections}
            {links}
          </>
        );
    }
  const crumbs = [
    { name: "Home", url: "/" },
    ...(parts.length > 1
      ? [{ name: routes[parts[0]], url: "/" + parts[0] }]
      : []),
    ...(key ? [{ name: title, url: "/" + key }] : []),
  ];
  const schema =
    !demo && base
      ? [
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              item: base + c.url,
            })),
          },
          ...(key === ""
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "RealEstateAgent",
                  name: agency.name,
                  url: base,
                  telephone: s.tel,
                  address: s.waveAddress,
                  hasMap: agency.pin,
                },
              ]
            : []),
          ...(kind === "posts" && entry
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "Article",
                  headline: entry.title,
                  image: entry.cover,
                  datePublished: entry.publishedAt,
                  dateModified: entry.updatedAt,
                  author: { "@type": "Organization", name: entry.author },
                },
              ]
            : []),
          ...(kind === "videos" && entry
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "VideoObject",
                  name: entry.title,
                  description: entry.excerpt,
                  thumbnailUrl: entry.cover,
                  uploadDate: entry.publishedAt,
                  contentUrl: entry.source,
                },
              ]
            : []),
        ]
      : null;
  return (
    <>
      <Header home={!key} logo={s.logo} />
      <main id="main" data-page={key} className={key ? "interior wrap" : ""}>
        {!!key && (
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <span key={c.url}>
                {i > 0 && " / "}
                {i === crumbs.length - 1 ? (
                  c.name
                ) : (
                  <a href={c.url}>{c.name}</a>
                )}
              </span>
            ))}
          </nav>
        )}
        {!!key && !(entry && ["posts", "properties"].includes(kind!)) && (
          <div className="pageHead">
            <p className="kicker">
              {areaPage
                ? "LOCALITY GUIDE"
                : kind === "videos"
                  ? "VIDEO JOURNAL"
                  : "CHOUDHARY & JHA ASSOCIATES"}
            </p>
            <h1>{title}</h1>
            <p>{desc}</p>
          </div>
        )}
        {content}
      </main>
      <Footer s={s} />
      {!["contact", "book-a-visit", "sell-or-rent-out"].includes(key) && (
        <BottomBar
          s={s}
          home={!key}
          visitHref={visitHref}
          allowVisit={
            !entry || !["sold", "let"].includes(entry.availability || "")
          }
          demo={!!entry?.demo && kind === "properties"}
        />
      )}{" "}
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replaceAll("<", "\\u003c"),
          }}
        />
      )}
    </>
  );
}
async function LiveReviews() {
  if (
    demo ||
    process.env.GOOGLE_REVIEWS_MODE !== "live" ||
    !process.env.GOOGLE_PLACES_API_KEY
  )
    return null;
  const data = await (async () => {
    try {
      const res = await fetch(
        "https://places.googleapis.com/v1/places/" + agency.placeId,
        {
          cache: "no-store",
          headers: {
            "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!,
            "X-Goog-FieldMask":
              "reviews,rating,userRatingCount,googleMapsUri,attributions",
          },
          signal: AbortSignal.timeout(4000),
        },
      );
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  })();
  if (!data) return null;
  return (
    <section className="section">
      <h2>Google Maps</h2>
      <p>
        Current rating {data.rating}/5 from {data.userRatingCount} reviews.
        Google selects and orders this set by relevance.
      </p>
      {(data.reviews || []).map(
        (r: {
          name: string;
          authorAttribution: {
            displayName: string;
            uri: string;
            photoUri?: string;
          };
          rating: number;
          text?: { text: string };
          publishTime: string;
          googleMapsUri?: string;
        }) => (
          <article key={r.name}>
            <a href={r.authorAttribution.uri}>
              {r.authorAttribution.photoUri && (
                <img
                  width="32"
                  height="32"
                  alt=""
                  src={r.authorAttribution.photoUri}
                />
              )}{" "}
              {r.authorAttribution.displayName}
            </a>{" "}
            · {r.rating}/5 · {r.publishTime.slice(0, 10)}
            <p>{r.text?.text}</p>
            <a href={r.googleMapsUri || data.googleMapsUri}>
              Read on Google Maps
            </a>
          </article>
        ),
      )}
      {(data.attributions || []).map(
        (a: { provider: string; providerUri: string }) => (
          <a key={a.provider} href={a.providerUri}>
            {a.provider}
          </a>
        ),
      )}
    </section>
  );
}
