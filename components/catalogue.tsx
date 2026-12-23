"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  SlidersHorizontal,
  Search,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Heart,
  RotateCcw,
} from "lucide-react";
import {
  areas,
  types,
  price,
  size,
  available,
  slugify,
  rupees,
  type Entry,
} from "@/lib/model";
import { filtered, type Filters } from "@/lib/filters";
import { ArrowLink, Dialog, Toggle, Share, useIds, writeIds } from "./chrome";
export function Marker({ p }: { p: Entry }) {
  return <span className="marker">{p.demo ? "Demo listing" : p.id}</span>;
}
export function Card({ p, compact = false }: { p: Entry; compact?: boolean }) {
  return (
    <article className={"property " + (compact ? "compact" : "")}>
      <div className="propPhoto">
        <a href={"/properties/" + p.slug} aria-label={"View " + p.title}>
          <img
            loading="lazy"
            width="800"
            height="530"
            src={p.cover}
            alt={
              (p.demo ? "Illustrative view for " : "Photograph of ") + p.title
            }
          />
        </a>
        <Marker p={p} />
        <Toggle id={p.id} />
      </div>
      <div className="propInfo">
        <div className="propMeta">
          <span className="statusDot" />
          {available(p) ? p.possession : p.availability} <span> / </span>
          {p.location}
        </div>
        <div className="propTitle">
          <a href={"/properties/" + p.slug}>
            <h3>{p.title}</h3>
          </a>
          <strong>{price(p)}</strong>
        </div>
        <p>
          {p.bhk ? p.bhk + " BHK " : ""}
          {p.type} <span>·</span> {size(p)}
        </p>
        <div className="cardFoot">
          <Toggle id={p.id} kind="compare" />
          <a href={"/properties/" + p.slug}>
            View details <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </article>
  );
}
export function NoStock() {
  return (
    <div className="empty">
      <h3>Tell us what you’re looking for.</h3>
      <p>
        Share your preferred locality, budget and move-in date. An advisor can
        help you plan a shortlist.
      </p>
      <ArrowLink href="/buy#requirements">Share your requirements</ArrowLink>
    </div>
  );
}
export function Sample({ demo }: { demo: boolean }) {
  return demo ? (
    <p className="sample">Sample properties and prices for demonstration</p>
  ) : null;
}
const distinct = (xs: (string | undefined)[]) =>
  Array.from(new Set(xs.filter((x): x is string => !!x)));
export function Catalogue({
  items,
  initial,
  demo,
}: {
  items: Entry[];
  initial: Filters;
  demo: boolean;
}) {
  const [f, F] = useState(initial),
    [draft, D] = useState(initial),
    [sheet, S] = useState(false),
    [list, L] = useState(false);
  useEffect(() => {
    const restore = () => {
      try {
        const state = JSON.parse(
          sessionStorage.getItem("cja-results") || "null",
        );
        if (
          state?.restore &&
          state.url === location.pathname + location.search
        ) {
          window.scrollTo(0, state.y);
          sessionStorage.removeItem("cja-results");
        }
      } catch {}
    };
    restore();
    const remember = (event: MouseEvent) => {
      const target =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (target?.pathname.startsWith("/properties/"))
        sessionStorage.setItem(
          "cja-results",
          JSON.stringify({
            url: location.pathname + location.search,
            y: window.scrollY,
            restore: true,
          }),
        );
    };
    document.addEventListener("click", remember);
    return () => document.removeEventListener("click", remember);
  }, []);
  const out = filtered(items, f),
    page = Math.max(
      1,
      Math.min(Math.ceil(out.length / 6), parseInt(f.page) || 1),
    );
  const apply = (next: Filters) => {
    const normalized = Object.fromEntries(
      Object.entries(next).filter(([, v]) => v),
    );
    F(normalized);
    const qs = new URLSearchParams(normalized).toString();
    history.pushState({}, "", location.pathname + (qs ? "?" + qs : ""));
    S(false);
  };
  useEffect(() => {
    const pop = () =>
      F(Object.fromEntries(new URLSearchParams(location.search)));
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  const field = (
    key: string,
    label: string,
    opts: string[],
    data: Filters,
    set: (arg: Filters) => void,
  ) => (
    <label>
      {label}
      <select
        aria-label={label}
        value={data[key] || ""}
        onChange={(e) => set({ ...data, [key]: e.target.value, page: "1" })}
      >
        <option value="">Any {label.toLowerCase()}</option>
        {opts.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  const controls = (data: Filters, set: (arg: Filters) => void) => (
    <div className="fields">
      {field(
        "location",
        "Locality",
        distinct([...areas, ...items.map((p) => p.location)]),
        data,
        set,
      )}
      {field("type", "Property type", types, data, set)}
      {field("bhk", "BHK", ["1", "2", "3", "4", "5"], data, set)}
      {["min", "max", "area"].map((k, i) => (
        <label key={k}>
          {["Minimum ₹", "Maximum ₹", "Minimum area"][i]}
          <input
            type="number"
            min="0"
            value={data[k] || ""}
            onChange={(e) => set({ ...data, [k]: e.target.value, page: "1" })}
          />
        </label>
      ))}
      {field(
        "basis",
        "Area basis",
        distinct(items.map((p) => p.basis)),
        data,
        set,
      )}
      {field(
        "status",
        "Possession",
        distinct(items.map((p) => p.possession)),
        data,
        set,
      )}
      {data.intent === "rent" &&
        field(
          "furnishing",
          "Furnishing",
          distinct(items.map((p) => p.furnishing)),
          data,
          set,
        )}
    </div>
  );
  return (
    <>
      <div className="catalogBar">
        <div className="seg">
          {["buy", "rent"].map((k) => (
            <button
              key={k}
              className={(f.intent || "buy") === k ? "active" : ""}
              onClick={() =>
                apply({
                  ...f,
                  intent: k,
                  min: "",
                  max: "",
                  page: "1",
                  status: "",
                  furnishing: "",
                })
              }
            >
              {k === "buy" ? "Buy" : "Rent"}
            </button>
          ))}
        </div>
        <label className="searchbox">
          <Search size={17} />
          <input
            aria-label="Search properties"
            placeholder="Locality, project or listing ID"
            value={f.q || ""}
            onChange={(e) => apply({ ...f, q: e.target.value, page: "1" })}
          />
        </label>
        <button
          className="btn line"
          onClick={() => {
            D(f);
            S(true);
          }}
        >
          <SlidersHorizontal size={16} /> Filters
        </button>
      </div>
      <div className="chips">
        {Object.entries(f)
          .filter(([k, v]) => !["sort", "page", "intent"].includes(k) && v)
          .map(([k, v]) => (
            <button key={k} onClick={() => apply({ ...f, [k]: "", page: "1" })}>
              {k} · {v} ×
            </button>
          ))}
        {Object.keys(f).length > 0 && (
          <button onClick={() => apply({})}>Reset</button>
        )}
      </div>
      <div className="resultBar">
        <span>
          <b>{out.length}</b> properties ·{" "}
          {f.intent === "rent" ? "Monthly rent" : "Purchase price"}
        </span>
        <div>
          <select
            aria-label="Sort results"
            value={f.sort || "new"}
            onChange={(e) => apply({ ...f, sort: e.target.value, page: "1" })}
          >
            <option value="new">Newest first</option>
            <option value="low">Price ↑</option>
            <option value="high">Price ↓</option>
          </select>
          <button
            className="icon"
            aria-label="Gallery view"
            aria-pressed={!list}
            onClick={() => L(false)}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            className="icon"
            aria-label="List view"
            aria-pressed={list}
            onClick={() => L(true)}
          >
            <List size={18} />
          </button>
        </div>
      </div>
      <Sample demo={demo} />
      {out.length ? (
        <div className={list ? "listGrid" : "cards"}>
          {out.slice((page - 1) * 6, page * 6).map((p) => (
            <Card key={p.id} p={p} compact={list} />
          ))}
        </div>
      ) : (
        <>
          <p>No matching properties. Try another locality or a wider budget.</p>
          <NoStock />
        </>
      )}
      {out.length > 6 && (
        <div className="pagination">
          {Array.from({ length: Math.ceil(out.length / 6) }, (_, i) => (
            <button
              key={i}
              aria-current={page === i + 1 ? "page" : undefined}
              onClick={() => {
                apply({ ...f, page: String(i + 1) });
                window.scrollTo(0, 0);
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
      <Dialog open={sheet} onClose={() => S(false)} title="Filter properties">
        {controls(draft, D)}
        <div className="sheetActions">
          <button className="btn line" onClick={() => S(false)}>
            Cancel
          </button>
          <button className="btn green" onClick={() => apply(draft)}>
            Show {filtered(items, draft).length} properties
          </button>
        </div>
      </Dialog>
    </>
  );
}
export function SearchBand({ items }: { items: Entry[] }) {
  const router = useRouter();
  const [intent, I] = useState("buy"),
    [sheet, S] = useState(false),
    [type, T] = useState(""),
    [budget, B] = useState(""),
    [q, Q] = useState(""),
    [bhk, H] = useState("");
  function submit() {
    const params = new URLSearchParams({
      intent,
      ...(areas.includes(q) ? { location: q } : { q }),
      type,
      max: budget,
      bhk,
    });
    router.push("/properties?" + params);
  }
  const selectors = (
    <>
      <label>
        Property type
        <select value={type} onChange={(e) => T(e.target.value)}>
          <option value="">All property types</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Budget
        <select value={budget} onChange={(e) => B(e.target.value)}>
          <option value="">Any budget</option>
          {(intent === "rent"
            ? [
                [25000, "₹25,000/month"],
                [50000, "₹50,000/month"],
                [100000, "₹1 lakh/month"],
              ]
            : [
                [8500000, "₹85 lakh"],
                [12500000, "₹1.25 crore"],
                [20000000, "₹2 crore"],
              ]
          ).map(([n, s]) => (
            <option key={n} value={n}>
              Up to {s}
            </option>
          ))}
        </select>
      </label>
    </>
  );
  return (
    <section className="searchBand">
      <div className="wrap">
        <div className="searchTop">
          <div className="tabs">
            {["buy", "rent"].map((t) => (
              <button
                className={intent === t ? "selected" : ""}
                key={t}
                onClick={() => {
                  I(t);
                  B("");
                }}
              >
                {t === "buy" ? "Buy" : "Rent"}
              </button>
            ))}
          </div>
          <a href="/sell-or-rent-out">
            Own a property? <b>List it with us</b> ↗
          </a>
        </div>
        <form
          className="homeSearch"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label className="where">
            Locality or project
            <div>
              <MapPin size={17} />
              <input
                value={q}
                onChange={(e) => Q(e.target.value)}
                list="home-areas"
                placeholder="Where would you like to look?"
              />
            </div>
            <datalist id="home-areas">
              {distinct([...areas, ...items.map((p) => p.title)]).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </datalist>
          </label>
          <div className="desktopFields">{selectors}</div>
          <button
            type="button"
            className="mobileFilter btn line"
            onClick={() => S(true)}
          >
            <SlidersHorizontal size={17} /> Filters
          </button>
          <button className="btn green">
            <Search size={16} /> Search
          </button>
        </form>
      </div>
      <Dialog open={sheet} onClose={() => S(false)} title="Search filters">
        <div className="fields">
          {selectors}
          <label>
            Bedrooms
            <select value={bhk} onChange={(e) => H(e.target.value)}>
              <option value="">Any BHK</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn green sheetActions" onClick={submit}>
          Show {filtered(items, { intent, q, type, max: budget, bhk }).length}{" "}
          properties
        </button>
      </Dialog>
    </section>
  );
}
export function MediaGallery({
  photos,
  title = "Photo gallery",
  mosaic = false,
}: {
  photos: { src: string; caption: string }[];
  title?: string;
  mosaic?: boolean;
}) {
  const [i, I] = useState(-1),
    [zoom, Z] = useState(false);
  const touch = useRef(0);
  const step = (n: number) => {
    I((i + n + photos.length) % photos.length);
    Z(false);
  };
  return (
    <>
      <div className={mosaic ? "mosaic" : "photoGrid"}>
        {photos.slice(0, mosaic ? 3 : photos.length).map((p, j) => (
          <button
            key={p.src + j}
            onClick={() => I(j)}
            aria-label={"View photo " + (j + 1) + ": " + p.caption}
          >
            <img
              loading="lazy"
              src={p.src}
              alt={p.caption}
              width="800"
              height="550"
            />
            {!mosaic && <span>{p.caption}</span>}
          </button>
        ))}
      </div>
      {mosaic && (
        <button className="text-action" onClick={() => I(0)}>
          <Maximize2 size={16} /> View all {photos.length} photos
        </button>
      )}
      <Dialog
        open={i >= 0}
        onClose={() => {
          I(-1);
          Z(false);
        }}
        title={title}
      >
        {i >= 0 && (
          <div
            className="lightbox"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") step(1);
              if (e.key === "ArrowLeft") step(-1);
            }}
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const delta = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(delta) > 55) step(delta < 0 ? 1 : -1);
            }}
          >
            <div className={"lightImg " + (zoom ? "zoom" : "")}>
              <img
                src={photos[i].src}
                alt={photos[i].caption}
                onClick={() => Z(!zoom)}
              />
            </div>
            <p>{photos[i].caption}</p>
            <div className="actions">
              <button aria-label="Previous image" onClick={() => step(-1)}>
                <ChevronLeft />
              </button>
              <span>
                {i + 1} / {photos.length}
              </span>
              <button aria-label="Next image" onClick={() => step(1)}>
                <ChevronRight />
              </button>
              <button onClick={() => Z(!zoom)}>
                {zoom ? "Fit image" : "Zoom image"}
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
export function CompareSaved({
  items,
  shared,
  mode,
}: {
  items: Entry[];
  shared?: string;
  mode: "saved" | "compare";
}) {
  const mine = useIds(mode),
    [useShared, U] = useState(!!shared),
    [undo, V] = useState("");
  const valid = items.map((p) => p.id);
  const ids = Array.from(
    new Set(useShared ? (shared || "").split(",").slice(0, 3) : mine),
  ).filter((id) => valid.includes(id));
  const entries = ids.map((id) => items.find((p) => p.id === id)!);
  useEffect(() => {
    if (mine.some((id) => !valid.includes(id)))
      writeIds(
        mode,
        mine.filter((id) => valid.includes(id)),
      );
  }, [mine, mode, valid]);
  const change = (list: string[]) => {
    U(false);
    writeIds(mode, list);
  };
  return (
    <>
      <div className="actions">
        {entries.length > 0 && (
          <Share
            url={"/" + mode + "?ids=" + ids.slice(0, 3).join(",")}
            label="Share up to three properties"
          />
        )}
        {mode === "saved" && ids.length >= 2 && (
          <ArrowLink href={"/compare?ids=" + ids.slice(0, 3).join(",")}>
            Compare shortlist
          </ArrowLink>
        )}
        {useShared && (
          <button
            onClick={() =>
              change(
                [...new Set([...mine, ...ids])].slice(
                  0,
                  mode === "compare" ? 3 : 100,
                ),
              )
            }
          >
            Save shared selection
          </button>
        )}
        {undo && (
          <button
            onClick={() => {
              change([...ids, undo]);
              V("");
            }}
          >
            <RotateCcw size={15} /> Restore
          </button>
        )}
      </div>
      {mode === "compare" && ids.length < 3 && (
        <label className="narrow">
          Add a property
          <select value="" onChange={(e) => change([...ids, e.target.value])}>
            <option value="">Choose a property</option>
            {items
              .filter((p) => !ids.includes(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {price(p)}
                </option>
              ))}
          </select>
        </label>
      )}
      {entries.length === 0 ? (
        <div className="empty">
          <Heart />
          <h3>
            {mode === "saved"
              ? "Your shortlist starts here."
              : "Choose two homes to compare."}
          </h3>
          <ArrowLink href="/properties">Explore properties</ArrowLink>
        </div>
      ) : mode === "saved" ? (
        <div className="cards">
          {entries.map((p) => (
            <div key={p.id}>
              <Card p={p} />
              <button
                onClick={() => {
                  V(p.id);
                  change(ids.filter((id) => id !== p.id));
                }}
              >
                Remove from shortlist
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="tableScroll">
          <table>
            <thead>
              <tr>
                <th>Property</th>
                {entries.map((p) => (
                  <th key={p.id}>
                    <img src={p.cover} alt="" />
                    <a href={"/properties/" + p.slug}>{p.title}</a>
                    {p.demo && <small>Demo listing</small>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {["Locality", "Price", "Area", "Timing", "Type", ""].map(
                (s, i) => (
                  <tr key={s}>
                    <th>{s}</th>
                    {entries.map((p) => (
                      <td key={p.id}>
                        {
                          [
                            p.location,
                            price(p),
                            size(p),
                            [p.possession, p.date].filter(Boolean).join(" · "),
                            p.type,
                            <button
                              key="remove"
                              onClick={() =>
                                change(ids.filter((id) => id !== p.id))
                              }
                            >
                              Remove
                            </button>,
                          ][i]
                        }
                      </td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
          {entries.length === 2 && <Difference a={entries[0]} b={entries[1]} />}
        </div>
      )}
    </>
  );
}
export function Difference({ a, b }: { a: Entry; b: Entry }) {
  let [x, y] = [a, b].sort((a, b) => a.price! - b.price!);
  if (x.intent !== y.intent || x.basis !== y.basis) return null;
  const diff = y.price! - x.price!,
    area = y.area! - x.area!;
  return (
    <p className="difference">
      {diff > 0 && area > 0
        ? (diff % 100000 === 0 ? "₹" + diff / 100000 + " lakh" : rupees(diff)) +
          " more buys " +
          area.toLocaleString("en-IN") +
          " extra " +
          (x.basis === "sq ft carpet" ? "sq ft of carpet area" : x.basis) +
          "."
        : "Price difference: " +
          rupees(diff) +
          ". Area difference: " +
          Math.abs(area) +
          " " +
          x.basis +
          "."}{" "}
      {area > 0 && x.possession === "Ready to move"
        ? "The smaller home is ready now."
        : ""}
    </p>
  );
}
export function Related({ items, p }: { items: Entry[]; p: Entry }) {
  const score = (x: Entry) =>
    Number(x.type === p.type) * 3 +
    Number(x.location === p.location) * 2 +
    Number(Math.abs(x.price! - p.price!) < p.price! * 0.25);
  const list = items
    .filter((x) => x.id !== p.id && x.intent === p.intent && available(x))
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
  return list.length ? (
    <section className="section">
      <h2>Also worth a look</h2>
      <div className="cards">
        {list.map((x) => (
          <Card key={x.id} p={x} />
        ))}
      </div>
    </section>
  ) : null;
}

export function BackToResults() {
  const [href, setHref] = useState("/properties");
  useEffect(() => {
    try {
      const data = JSON.parse(sessionStorage.getItem("cja-results") || "null");
      if (/^\/properties(?:\?|$)/.test(data?.url)) setHref(data.url);
    } catch {}
  }, []);
  return (
    <a className="text-action" href={href}>
      ← Back to results
    </a>
  );
}
