import ReactMarkdown from "react-markdown";
import {
  agency,
  available,
  price,
  size,
  slugify,
  areas,
  rupees,
  type Entry,
  type AgencySettings,
} from "@/lib/model";
import { ArrowLink, Share, Toggle } from "./chrome";
import { MediaGallery, Related, Card, BackToResults } from "./catalogue";
import { VideoPlayer, JournalCards, ArticleVideo } from "./editorial";
import { Enquiry } from "./forms";
export function Markdown({ body }: { body: string }) {
  return (
    <ReactMarkdown
      components={{
        a: ({ href, children }) =>
          href &&
          String(children) === "Watch video" &&
          /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(href) ? (
            <ArticleVideo url={href} />
          ) : (
            <a href={href}>{children}</a>
          ),
        h2: ({ children }) => (
          <h2 id={slugify(String(children))}>{children}</h2>
        ),
        img: ({ src, alt }) =>
          typeof src === "string" &&
          (/^\/(media|api\/media)\//.test(src) ||
            /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//.test(
              src,
            )) ? (
            <span className="articleFigure">
              <img src={src} alt={alt || ""} />
              {alt && (
                <small>
                  {src.includes("illustrative-plan")
                    ? "Illustrative layout · "
                    : ""}
                  {alt}
                </small>
              )}
            </span>
          ) : null,
      }}
    >
      {body}
    </ReactMarkdown>
  );
}
export function PropertyDetail({
  p,
  items,
  s,
}: {
  p: Entry;
  items: Entry[];
  s: AgencySettings;
}) {
  const href = "/book-a-visit?listing=" + encodeURIComponent(p.id);
  return (
    <>
      <BackToResults/>
      <MediaGallery
        mosaic
        title={p.title}
        photos={[...new Set([p.cover, ...(p.gallery || [])])]
          .filter(Boolean)
          .map((src, i) => ({
            src,
            caption:
              (p.demo ? "Illustrative image · " : "") +
              (p.captions?.[i] || p.title + " · view " + (i + 1)),
          }))}
      />
      <div className="detailLayout">
        <div>
          <p className="kicker">
            {p.demo ? "Demo listing · " : ""}
            {p.id} / {p.location}
          </p>
          <h1>{p.title}</h1>
          <div className="detailFacts">
            <strong>{price(p)}</strong>
            <span>
              {p.bhk ? p.bhk + " BHK " : ""}
              {p.type}
            </span>
            <span>{size(p)}</span>
          </div>
          <p>
            {available(p) ? p.possession : p.availability} {p.date} · Last
            checked {p.checked || p.updatedAt.slice(0, 10)}
          </p>
          <div className="actions inlineControls">
            <Toggle id={p.id} />
            <Toggle id={p.id} kind="compare" />
            <Share />
          </div>
          <div className="prose">
            <h2>Inside the property</h2>
            <p>{p.body}</p>
            {p.features?.length && (
              <ul>
                {p.features.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
            <h3>What to check on your visit</h3>
            <ul>
              {(p.questions?.length
                ? p.questions
                : [
                    "Which costs are included in the written quote?",
                    "When can we inspect the unit?",
                  ]
              ).map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <h3>Cost breakdown</h3>
            <dl>
              <dt>{p.intent === "rent" ? "Monthly rent" : "Purchase price"}</dt>
              <dd>{price(p)}</dd>
              {p.furnishing && (
                <>
                  <dt>Furnishing</dt>
                  <dd>{p.furnishing}</dd>
                </>
              )}
              {p.intent === "rent" && (
                <>
                  <dt>Security deposit</dt>
                  <dd>
                    {p.deposit !== undefined
                      ? rupees(p.deposit)
                      : "Confirm with the owner"}
                  </dd>
                </>
              )}
              <dt>Maintenance</dt>
              <dd>
                {p.maintenance !== undefined
                  ? rupees(p.maintenance)
                  : "Request an itemised quote"}
              </dd>
            </dl>
            {p.basis === "sq yd land" && (
              <p>
                {p.area} sq yd of land equals{" "}
                {((p.area || 0) * 9 * 0.09290304).toFixed(2)} sq m.
              </p>
            )}
            {[p.frontage, p.facing, p.units, p.projectRegistration]
              .filter(Boolean)
              .map((x) => (
                <p key={x}>{x}</p>
              ))}
            {p.map && (
              <p>
                <ArrowLink href={p.map}>Approved property directions</ArrowLink>
              </p>
            )}
            {p.brochure && (
              <p>
                <ArrowLink href={p.brochure}>Read the brochure (PDF)</ArrowLink>
              </p>
            )}
            {p.floorplan && (
              <figure>
                <img src={p.floorplan} alt="Property layout" />
                <figcaption>
                  {p.demo
                    ? "Illustrative layout"
                    : "Layout supplied by the agency"}
                </figcaption>
              </figure>
            )}
            <div className="actions">
              {p.intent === "buy" && (
                <ArrowLink href={"/emi-calculator?listing=" + p.id}>
                  Estimate your EMI
                </ArrowLink>
              )}
              {areas.slice(0, 4).includes(p.location || "") && (
                <ArrowLink href={"/localities/" + slugify(p.location!)}>
                  Read the locality guide
                </ArrowLink>
              )}
            </div>
          </div>
        </div>
        <aside className="enquiryPanel">
          <p className="kicker">LOCAL ADVISORY</p>
          <h3>
            {p.demo
              ? "Ask about similar properties"
              : "Ask about this property"}
          </h3>
          <p>
            {p.demo
              ? "Share your requirements for a comparable property in " +
                p.location +
                "."
              : "Discuss the property and its current availability with our office."}
          </p>
          {available(p) && (
            <a href={href} className="btn green">
              {p.demo ? "Plan a similar-property visit" : "Request a visit"} ↗
            </a>
          )}
          <a href={"tel:" + s.tel} className="phoneLink">
            {s.phone}
          </a>
          {s.whatsapp && (
            <ArrowLink
              href={
                "https://wa.me/" +
                s.whatsapp.replace(/\D/g, "") +
                "?text=" +
                encodeURIComponent(
                  p.demo
                    ? "Hello " +
                        agency.name +
                        ", I would like to ask about similar properties in " +
                        p.location +
                        "."
                    : "Hello " +
                        agency.name +
                        ", I’m interested in " +
                        p.title +
                        " in " +
                        p.location +
                        " (" +
                        p.id +
                        "). Could you confirm the current price and a suitable time to visit? " +
                        (process.env.APPROVED_BASE_URL || "") +
                        "/properties/" +
                        p.slug,
                )
              }
            >
              WhatsApp
            </ArrowLink>
          )}
        </aside>
      </div>
      <Related items={items} p={p} />
    </>
  );
}
export function ArticleDetail({
  p,
  items,
  posts,
}: {
  p: Entry;
  items: Entry[];
  posts: Entry[];
}) {
  const heads = (p.body || "")
    .split("\n")
    .filter((s) => s.startsWith("## "))
    .map((s) => s.slice(3));
  return (
    <>
      <div className="articleHead">
        <p className="kicker">
          {p.category} · {p.demo ? "Preview edition" : "The property journal"}
        </p>
        <h1>{p.title}</h1>
        <p>{p.excerpt}</p>
        <small>
          {p.author} · Published {p.publishedAt?.slice(0, 10)} · Updated{" "}
          {p.updatedAt.slice(0, 10)}
        </small>
      </div>
      <figure className="articleCover">
        <img src={p.cover} alt={p.title} />
        {p.demo && <figcaption>Illustrative image</figcaption>}
      </figure>
      <article className="prose reading">
        {heads.length > 2 && (
          <details>
            <summary>In this article</summary>
            {heads.map((h) => (
              <a key={h} href={"#" + slugify(h)}>
                {h}
              </a>
            ))}
          </details>
        )}
        <Markdown body={p.body || ""} />
        {p.nextUrl && <ArrowLink href={p.nextUrl}>{p.nextLabel}</ArrowLink>}
        <p>
          <Share label="Share article" />
        </p>
      </article>
      {items.some((x) => p.relatedIds?.includes(x.id)) && (
        <section className="section">
          <h2>Related properties</h2>
          <div className="cards">
            {items
              .filter((x) => p.relatedIds?.includes(x.id))
              .map((x) => (
                <Card key={x.id} p={x} />
              ))}
          </div>
        </section>
      )}
      <section className="section">
        <h2>Read next</h2>
        <JournalCards posts={posts.filter((x) => x.id !== p.id).slice(0, 1)} />
      </section>
    </>
  );
}
