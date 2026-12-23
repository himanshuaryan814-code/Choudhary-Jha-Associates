import { ArrowUpRight, MapPin } from "lucide-react";
import {
  agency,
  areas,
  slugify,
  price,
  size,
  type Entry,
  type AgencySettings,
} from "@/lib/model";
import {
  Hero,
  Gallery,
  Collections,
  ReviewSlider,
  JournalCards,
  VideoPlayer,
  FAQs,
} from "./editorial";
import { SearchBand, Card, Sample, NoStock, Difference } from "./catalogue";
import { ArrowLink, Offices } from "./chrome";
import { Enquiry } from "./forms";
import { EMI } from "./calculators";
import guides from "@/content/guides.json";
export function Heading({
  tag,
  title,
  href,
  label,
}: {
  tag: string;
  title: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className="sectionHeading">
      <div>
        <p className="kicker">{tag}</p>
        <h2>{title}</h2>
      </div>
      {href && <ArrowLink href={href}>{label}</ArrowLink>}
    </div>
  );
}
export function AreaCards({
  all = false,
  demo,
}: {
  all?: boolean;
  demo: boolean;
}) {
  return (
    <div className="areaCards">
      {areas.slice(0, all ? 4 : 3).map((a, i) => (
        <a key={a} href={"/localities/" + slugify(a)}>
          <img
            src={"/media/locality-" + slugify(a) + ".webp"}
            alt={
              i <= 1
                ? "Illustrative neighbourhood architecture"
                : "Neighbourhood view in " + a
            }
            loading="lazy"
          />
          <div>
            <small>{i <= 1 ? "ILLUSTRATIVE IMAGE" : "AREA GUIDE"}</small>
            <h3>
              {a} <ArrowUpRight size={22} />
            </h3>
          </div>
        </a>
      ))}
    </div>
  );
}
export const steps = [
  [
    "Share requirements",
    "Tell us your budget, daily commute and preferred move-in date.",
  ],
  [
    "Compare a shortlist",
    "Put the price, usable area and timing side by side.",
  ],
  [
    "Inspect the property",
    "Check light, access and the details you use every day.",
  ],
  [
    "Review the cost sheet",
    "Agree on the figures and the next step in writing.",
  ],
];
export function homePhotos(items: Entry[], media: Entry[], demo: boolean) {
  return [
    ...media
      .filter((m) => m.cover)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
      .map((m) => ({
        src: m.cover,
        category: m.category || "Property",
        caption: m.caption || m.title,
      })),
    ...items
      .filter((x) => x.cover)
      .map((x) => ({
        src: x.cover,
        category: x.type === "Residential plot" ? "Plots" : "Property",
        caption: (x.demo ? "Illustrative image · " : "") + x.title,
      })),
    ...(demo
      ? [
          {
            src: "/media/desk.webp",
            caption: "Illustrative image · planning a viewing",
            category: "Advisory",
          },
          {
            src: "/media/locality-indirapuram.webp",
            caption: "Neighbourhood view · Indirapuram",
            category: "Neighbourhoods",
          },
        ]
      : []),
  ];
}
export function Home({
  items,
  posts,
  videos,
  media,
  s,
  demo,
}: {
  items: Entry[];
  posts: Entry[];
  videos: Entry[];
  media: Entry[];
  s: AgencySettings;
  demo: boolean;
}) {
  const selected = [
      ...new Set([
        ...s.featuredIds,
        ...items.filter((p) => p.featured).map((p) => p.id),
      ]),
    ]
      .map((id) => items.find((p) => p.id === id))
      .filter((p): p is Entry => !!p)
      .slice(0, 3),
    [a, b] = demo
      ? ["CJ-01", "CJ-02"].map((id) => items.find((p) => p.id === id))
      : items
          .filter(
            (p) =>
              p.featured && p.approved && p.bhk === 3 && p.intent === "buy",
          )
          .slice(0, 2);
  return (
    <>
      <link
        rel="preload"
        as="image"
        href={agency.mobileHero}
        media="(max-width:700px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href={agency.hero}
        media="(min-width:701px)"
        fetchPriority="high"
      />
      <Hero />
      <div id="discover">
        <SearchBand items={items} />
      </div>
      <div className="wrap">
        <section className="section featured">
          <Heading
            tag="THE PROPERTY EDIT"
            title="Featured properties"
            href="/properties"
            label="View all properties"
          />
          {selected.length ? (
            <div className="featuredGrid">
              <Card p={selected[0]} />
              <div className="featureAlternatives">
                {selected.slice(1).map((p) => (
                  <Card p={p} key={p.id} compact />
                ))}
              </div>
            </div>
          ) : (
            <NoStock />
          )}
          <Sample demo={demo} />
        </section>
        {a &&
          b &&
          a.bhk === 3 &&
          b.bhk === 3 &&
          a.basis === b.basis &&
          a.intent === "buy" &&
          b.intent === "buy" &&
          Math.abs(a.price! - b.price!) <=
            Math.min(a.price!, b.price!) * 0.1 && (
            <section className="comparisonBand">
              <div>
                <p className="kicker">SIDE BY SIDE</p>
                <h2>
                  Two 3 BHK homes.
                  <br />
                  <em>One budget.</em>
                </h2>
                <Difference a={a} b={b} />
                <ArrowLink
                  light
                  href={"/compare?ids=" + [a.id, b.id].join(",")}
                >
                  Compare these homes
                </ArrowLink>
              </div>
              <div className="pair">
                {[a, b].map((p) => (
                  <a href={"/properties/" + p.slug} key={p.id}>
                    <img loading="lazy" src={p.cover} alt={p.title} />
                    <small>
                      {p.demo ? "Demo listing · " : ""}
                      {p.id}
                    </small>
                    <h3>{p.title}</h3>
                    <strong>{price(p)}</strong>
                    <p>
                      {size(p)}
                      <br />
                      {p.possession} {p.date}
                    </p>
                  </a>
                ))}
              </div>
            </section>
          )}
        <section className="section">
          <Collections items={items} />
          <Sample demo={demo} />
        </section>
        <section className="section">
          <Heading
            tag="AREA GUIDES"
            title="Explore the neighbourhoods"
            href="/localities"
            label="All localities"
          />
          <AreaCards demo={demo} />
        </section>
        <section className="storyBlock">
          <figure>
            <img
              loading="lazy"
              src="/media/desk.webp"
              alt="Illustrative desk with architectural drawings"
            />
            <figcaption>Illustrative image · the planning desk</figcaption>
          </figure>
          <div>
            <p className="kicker">
              {s.historyApproved || demo
                ? "Serving Delhi NCR since " + s.startYear
                : "Local property advisors in Ghaziabad"}
            </p>
            <h2>
              A local perspective
              <br />
              on your next move.
            </h2>
            <p>
              From a flat in Aditya World City to a residential plot in Wave
              City, the right choice depends on what you need the property to
              do.
            </p>
            {(demo || s.ownerApproved) && (
              <p>
                <b>{s.owner}</b>
                <br />
                Owner, {agency.name}
              </p>
            )}
            <ArrowLink href="/team">Meet the team</ArrowLink>
          </div>
        </section>
        <div className="factStrip">
          {[
            "Wave City office",
            "Sales & rentals",
            s.proofApproved ? s.proofText : "Residential & commercial",
          ].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <section className="section">
          <Heading
            tag="OUR APPROACH"
            title="From first call to site visit"
            href="/how-we-work"
            label="How we work"
          />
          <div className="steps">
            {steps.map(([h, p], i) => (
              <div key={h}>
                <small>0{i + 1}</small>
                <h3>{h}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
          <ArrowLink href="/sell-or-rent-out">
            Offer a property privately
          </ArrowLink>
        </section>
        <section className="section">
          <Heading
            tag="BUYER TOOLS"
            title="Plan your monthly payment"
            href="/emi-calculator"
            label="Open EMI calculator"
          />
          <EMI compact />
        </section>
        <section className="section">
          <Heading
            tag="IN PICTURES"
            title="Through the lens"
            href="/gallery"
            label="Open gallery"
          />
          <Gallery photos={homePhotos(items, media, demo)} strip />
        </section>
        <ReviewSlider demo={demo} excerpts={s.reviewExcerptsApproved} />
        <section className="section">
          <Heading
            tag="THE PROPERTY JOURNAL"
            title="Notes from the neighbourhood"
            href="/blog"
            label="Visit the blog"
          />
          {posts.length ? (
            <JournalCards posts={posts.slice(0, 3)} />
          ) : (
            <ArrowLink href="/buyers-guide">Read the buyer’s guide</ArrowLink>
          )}
        </section>
        {videos[0] && (
          <section className="section">
            <Heading
              tag="VIDEO JOURNAL"
              title={videos[0].title}
              href={"/videos/" + videos[0].slug}
              label="Viewing notes"
            />
            <VideoPlayer v={videos[0]} />
          </section>
        )}
        <section className="section">
          <Heading
            tag="BEFORE YOU VISIT"
            title="Questions, answered."
            href="/faq"
            label="All FAQs"
          />
          <FAQs list={guides.faq.faqs.slice(0, 5)} />
        </section>
        <section className="section">
          <Offices s={s} />
          <details>
            <summary>Arrange a visit to the office</summary>
            <Enquiry
              kind="visit"
              demo={demo}
              phone={s.phone}
              source="/"
              initialArea="Wave City"
            />
          </details>
        </section>
      </div>
    </>
  );
}
