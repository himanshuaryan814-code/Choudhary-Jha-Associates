"use client";
import { useState, useEffect, useRef } from "react";
import {
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Search,
  MapPin,
  Star,
} from "lucide-react";
import { agency, reviews, type Entry } from "@/lib/model";
import { Card, MediaGallery, NoStock } from "./catalogue";
import { ArrowLink } from "./chrome";
type YouTubePlayer = {
  getIframe: () => HTMLIFrameElement;
  mute: () => void;
  pauseVideo: () => void;
  playVideo: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
};
type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      playerVars: Record<string, number | string>;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: () => void;
      };
    },
  ) => YouTubePlayer;
  PlayerState: { PLAYING: number };
};
declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}
export function Hero() {
  const playerContainer = useRef<HTMLDivElement>(null),
    playerNode = useRef<HTMLDivElement>(null),
    player = useRef<YouTubePlayer | null>(null),
    startPlayer = useRef<() => void>(() => {}),
    [moving, M] = useState(false),
    [failed, F] = useState(false),
    manual = useRef(false),
    [tick, T] = useState(0);
  useEffect(() => {
    const node = playerNode.current!,
      container = playerContainer.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)"),
      data = (navigator as Navigator & { connection?: { saveData: boolean } })
        .connection?.saveData;
    let visible = true;
    let active = true;
    let apiRequested = false;
    let progressTimer: number | undefined;
    const resizePlayer = () => {
      const iframe = player.current?.getIframe();
      if (!iframe) return;
      const { width, height } = container.getBoundingClientRect();
      const playerWidth = Math.max(width, height * (16 / 9));
      iframe.style.width = `${playerWidth}px`;
      iframe.style.height = `${playerWidth * (9 / 16)}px`;
      iframe.style.left = "50%";
      iframe.style.top = "50%";
      iframe.style.transform = "translate(-50%, -50%)";
    };
    const createPlayer = () => {
      const YT = window.YT;
      if (!active || !YT || player.current) return;
      player.current = new YT.Player(node, {
        videoId: "ljMy0fV4C2s",
        playerVars: {
          autoplay: 1,
          controls: 0,
          loop: 1,
          mute: 1,
          playsinline: 1,
          playlist: "ljMy0fV4C2s",
          rel: 0,
        },
        events: {
          onReady: () => {
            if (!active || !player.current) return;
            player.current.mute();
            resizePlayer();
            if (manual.current || !visible || document.hidden) {
              player.current.pauseVideo();
            } else {
              player.current.playVideo();
            }
          },
          onStateChange: (event) => {
            if (!active) return;
            const playing = event.data === window.YT?.PlayerState.PLAYING;
            M(playing);
            if (playing && progressTimer === undefined) {
              progressTimer = window.setInterval(() => {
                const current = player.current;
                if (!current) return;
                const duration = current.getDuration();
                if (duration) T(current.getCurrentTime() / duration);
              }, 500);
            } else if (progressTimer !== undefined) {
              window.clearInterval(progressTimer);
              progressTimer = undefined;
            }
          },
          onError: () => {
            if (!active) return;
            F(true);
            M(false);
          },
        },
      });
    };
    const loadApi = () => {
      if (player.current) {
        player.current.mute();
        player.current.playVideo();
        return;
      }
      if (window.YT?.Player) {
        createPlayer();
        return;
      }
      if (apiRequested) return;
      apiRequested = true;
      const previousCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previousCallback?.();
        createPlayer();
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        if (active) F(true);
      };
      document.head.appendChild(script);
    };
    startPlayer.current = loadApi;
    const sync = () => {
      if (
        !visible ||
        document.hidden ||
        manual.current ||
        motion.matches ||
        data
      ) {
        player.current?.pauseVideo();
        return;
      }
      loadApi();
    };
    const ob = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      sync();
    });
    ob.observe(container);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    const resize = new ResizeObserver(resizePlayer);
    resize.observe(container);
    return () => {
      active = false;
      startPlayer.current = () => {};
      resize.disconnect();
      ob.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      if (progressTimer !== undefined) window.clearInterval(progressTimer);
      player.current?.pauseVideo();
    };
  }, []);
  return (
    <section className="hero">
      <picture>
        <source media="(max-width:700px)" srcSet={agency.mobileHero} />
        <img
          className="heroPoster"
          src={agency.hero}
          alt="Illustrative residential architecture in warm daylight"
          fetchPriority="high"
        />
      </picture>
      <div
        className="heroVideo"
        ref={playerContainer}
        aria-hidden="true"
        data-playing={moving && !failed}
      >
        <div ref={playerNode} />
      </div>
      <div className="heroShade" />
      <div className="heroContent wrap">
        <p className="eyebrow">
          <i /> WAVE CITY <b>/</b> GHAZIABAD
        </p>
        <h1>
          Find your place
          <br />
          in <em>Ghaziabad.</em>
        </h1>
        <p className="heroSupport">
          Compare homes, plots and commercial spaces with a local advisor before
          you visit.
        </p>
        <div className="actions">
          <a className="btn ivory" href="/properties">
            Explore properties <ArrowRight size={17} />
          </a>
          <a className="btn glass" href="/book-a-visit">
            Book a site visit <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
      <div className="heroBase wrap">
        <a href="#discover">
          <ArrowDown size={14} /> DISCOVER
        </a>
        <div>
          <span className="filmLabel">ILLUSTRATIVE ARCHITECTURAL FILM</span>
          <span className="filmProgress">
            <i style={{ width: Math.max(6, tick * 100) + "%" }} />
          </span>
          <button
            aria-label={moving ? "Pause film" : "Play film"}
            disabled={failed}
            onClick={() => {
              manual.current = moving;
              if (moving) player.current?.pauseVideo();
              else {
                F(false);
                startPlayer.current();
              }
            }}
          >
            {moving ? <Pause size={13} /> : <Play size={13} />}
          </button>
        </div>
      </div>
    </section>
  );
}
export function Collections({ items }: { items: Entry[] }) {
  const [index, I] = useState(0);
  const matches = items.filter(
    (p) =>
      [
        p.possession === "Ready to move",
        p.possession === "New launch",
        p.type === "Residential plot",
        p.intent === "rent",
      ][index],
  );
  const titles = ["Ready to move", "New launches", "Plots", "Rentals"],
    urls = ["ready-to-move", "new-launches", "plots", "rent"];
  return (
    <>
      <div className="sectionHeading">
        <div>
          <p className="kicker">PROPERTY COLLECTIONS</p>
          <h2>Find your starting point.</h2>
        </div>
        <ArrowLink href={"/" + urls[index]}>
          View all {titles[index].toLowerCase()}
        </ArrowLink>
      </div>
      <div className="filterTabs">
        {titles.map((s, i) => (
          <button
            className={i === index ? "active" : ""}
            key={s}
            onClick={() => I(i)}
          >
            {s}
          </button>
        ))}
      </div>
      {matches.length ? (
        <div className="cards four">
          {matches.slice(0, 4).map((p) => (
            <Card p={p} key={p.id} />
          ))}
        </div>
      ) : (
        <NoStock />
      )}
    </>
  );
}
export function ReviewSlider({
  excerpts,
  demo,
}: {
  excerpts: boolean;
  demo: boolean;
}) {
  const [i, I] = useState(0),
    [paused, P] = useState(false),
    [hover, H] = useState(false),
    [focus, A] = useState(false),
    [visible, V] = useState(false),
    [hidden, B] = useState(true),
    [reduced, R] = useState(true);
  const ref = useRef<HTMLElement>(null),
    touch = useRef(0);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)"),
      sync = () => {
        R(q.matches);
        B(document.hidden);
      };
    sync();
    const ob = new IntersectionObserver((e) => V(e[0].isIntersecting), {
      threshold: 0.15,
    });
    ob.observe(ref.current!);
    q.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      ob.disconnect();
      q.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  const run = visible && !paused && !hover && !focus && !hidden && !reduced;
  useEffect(() => {
    if (run) {
      const t = setInterval(() => I((n) => (n + 1) % 4), 6000);
      return () => clearInterval(t);
    }
  }, [run]);
  const step = (d: number) => {
    P(true);
    I((i + d + 4) % 4);
  };
  const [name, topic, quote, url] = reviews[i];
  return (
    <section
      ref={ref}
      className="reviewPanel"
      aria-label="Five-star highlights"
      onMouseEnter={() => H(true)}
      onMouseLeave={() => H(false)}
      onFocus={() => A(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) A(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(d) > 40) step(d < 0 ? 1 : -1);
      }}
    >
      <p className="kicker">FIVE-STAR HIGHLIGHTS</p>
      <h2>Selected Google reviews</h2>
      <div aria-label="5 out of 5" className="stars">
        ★★★★★
      </div>
      <div className="reviewSlide">
        {excerpts || demo ? (
          <blockquote>“{quote}”</blockquote>
        ) : (
          <h3>{topic}</h3>
        )}
        <p>{name} · 5/5</p>
        <a href={"https://maps.app.goo.gl/" + url}>
          Read original on Google Maps ↗
        </a>
      </div>
      <div className="reviewNav">
        <button aria-label="Previous review" onClick={() => step(-1)}>
          <ChevronLeft size={18} />
        </button>
        <span>0{i + 1} / 04</span>
        <button aria-label="Next review" onClick={() => step(1)}>
          <ChevronRight size={18} />
        </button>
        <button
          aria-label={paused ? "Resume reviews" : "Pause reviews"}
          onClick={() => P(!paused)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <div className="reviewProgress">
          <i style={{ width: (i + 1) * 25 + "%" }} />
        </div>
      </div>
      <p className="ratingSnapshot">
        Google Maps snapshot · 4.8/5 from 30 reviews · 22 December 2026{" "}
        <a href={agency.pin}>View all reviews ↗</a>
      </p>
    </section>
  );
}
export function JournalCards({ posts }: { posts: Entry[] }) {
  return (
    <div className="journalCards">
      {posts.map((p) => (
        <a key={p.id} href={"/blog/" + p.slug}>
          <img
            width="640"
            height="420"
            loading="lazy"
            src={p.cover}
            alt={"Cover for " + p.title}
          />
          <p className="kicker">
            {p.category} ·{" "}
            {Math.max(1, Math.ceil((p.body || "").split(/\s+/).length / 200))}{" "}
            MIN READ
          </p>
          <h3>{p.title}</h3>
          <p>{p.excerpt}</p>
        </a>
      ))}
    </div>
  );
}
export function BlogIndex({ posts }: { posts: Entry[] }) {
  const [q, Q] = useState(""),
    [cat, C] = useState(""),
    [page, P] = useState(1);
  const filtered = posts.filter(
      (p) =>
        (!cat || p.category === cat) &&
        [p.title, p.excerpt, p.body]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    ),
    feature = filtered[0],
    rest = filtered.slice(1),
    per = 3;
  return (
    <>
      <div className="catalogBar">
        <label className="searchbox">
          <Search size={18} />
          <input
            aria-label="Search articles"
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              P(1);
            }}
            placeholder="Search the journal"
          />
        </label>
        <select
          aria-label="Article topic"
          value={cat}
          onChange={(e) => {
            C(e.target.value);
            P(1);
          }}
        >
          <option value="">All topics</option>
          {[...new Set(posts.map((p) => p.category))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {feature ? (
        <>
          <a className="articleFeature" href={"/blog/" + feature.slug}>
            <img src={feature.cover} alt={feature.title} />
            <div>
              <p className="kicker">
                {feature.category} ·{" "}
                {Math.ceil((feature.body || "").split(/\s+/).length / 200)} MIN
                READ
              </p>
              <h2>{feature.title}</h2>
              <p>{feature.excerpt}</p>
              <span className="arrowlink">
                Read article <ArrowUpRight size={15} />
              </span>
            </div>
          </a>
          <JournalCards posts={rest.slice((page - 1) * per, page * per)} />
          {rest.length > per && (
            <div className="pagination">
              {Array.from({ length: Math.ceil(rest.length / per) }, (_, i) => (
                <button
                  aria-current={page === i + 1 ? "page" : undefined}
                  key={i}
                  onClick={() => P(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <p>
          No matching articles.{" "}
          <a href="/buyers-guide">Open the buyer’s guide.</a>
        </p>
      )}
    </>
  );
}
export function Gallery({
  photos,
  strip = false,
}: {
  photos: { src: string; caption: string; category: string }[];
  strip?: boolean;
}) {
  const [cat, C] = useState(""),
    [i, I] = useState(0);
  const filtered = photos.filter((x) => !cat || x.category === cat);
  if (!photos.length)
    return (
      <p>
        For property photographs and an in-person viewing,{" "}
        <a href="/contact">contact our advisors</a>.
      </p>
    );
  return (
    <>
      {!strip && (
        <div className="filterTabs">
          {["", ...new Set(photos.map((p) => p.category))].map((c) => (
            <button
              key={c}
              className={cat === c ? "active" : ""}
              onClick={() => {
                C(c);
                I(0);
              }}
            >
              {c || "All photos"}
            </button>
          ))}
        </div>
      )}
      {strip ? (
        <div className="galleryStrip">
          <img src={filtered[i].src} loading="lazy" alt={filtered[i].caption} />
          <div>
            <span>{filtered[i].caption}</span>
            <div className="actions">
              <button
                aria-label="Previous photograph"
                onClick={() => I((i - 1 + filtered.length) % filtered.length)}
              >
                <ChevronLeft />
              </button>
              {i + 1} / {filtered.length}
              <button
                aria-label="Next photograph"
                onClick={() => I((i + 1) % filtered.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <p>{filtered.length} photographs</p>
          <MediaGallery photos={filtered} />
        </>
      )}
    </>
  );
}
export function VideoPlayer({ v }: { v: Entry }) {
  const [play, P] = useState(false);
  return (
    <div className="videoPlayer">
      {play ? (
        v.source?.startsWith("/media/") ? (
          <video autoPlay controls playsInline poster={v.cover}>
            <source src={v.source} />
            <track
              kind="captions"
              src="/media/plot-journal.vtt"
              srcLang="en"
              label="English"
              default
            />
          </video>
        ) : (
          <iframe
            allow="autoplay; fullscreen"
            title={v.title}
            src={
              "https://www.youtube-nocookie.com/embed/" +
              youtubeId(v.source || "") +
              "?autoplay=1&cc_load_policy=1"
            }
            allowFullScreen
          />
        )
      ) : (
        <button onClick={() => P(true)} aria-label={"Play " + v.title}>
          <img src={v.cover} alt={v.caption || v.title} />
          <span>
            <Play fill="currentColor" size={16} /> Play video
            {v.duration
              ? " · " +
                Math.floor(v.duration / 60) +
                ":" +
                String(v.duration % 60).padStart(2, "0")
              : ""}
          </span>
        </button>
      )}
    </div>
  );
}
export function youtubeId(source: string) {
  try {
    const u = new URL(source);
    const id =
      u.hostname === "youtu.be"
        ? u.pathname.slice(1)
        : ["www.youtube.com", "youtube.com"].includes(u.hostname)
          ? u.searchParams.get("v")
          : "";
    return id && /^[\w-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}
type Faq = { slug: string; topic: string; question: string; answer: string };
export function FAQs({
  list,
  search = false,
}: {
  list: Faq[];
  search?: boolean;
}) {
  const [q, Q] = useState(""),
    [topic, T] = useState(""),
    [hash, H] = useState("");
  useEffect(() => {
    const sync = () => H(location.hash.slice(1));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const matching = list.filter(
    (x) =>
      (!topic || x.topic === topic) &&
      (x.question + " " + x.answer).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      {search && (
        <div className="catalogBar">
          <input
            aria-label="Search answers"
            placeholder="Search answers"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            aria-label="FAQ topic"
            value={topic}
            onChange={(e) => T(e.target.value)}
          >
            <option value="">All topics</option>
            {[...new Set(list.map((f) => f.topic))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      )}
      {matching.map((f) => (
        <details id={f.slug} key={f.slug} open={hash === f.slug || undefined}>
          <summary>{f.question}</summary>
          <p>{f.answer}</p>
          <a className="text-action" href={"/faq#" + f.slug}>
            Link to answer ↗
          </a>
        </details>
      ))}
      {!matching.length && (
        <p>
          No answers matched. <a href="/contact">Ask an advisor</a>.
        </p>
      )}
    </>
  );
}
export function Checklist({ items }: { items: string[] }) {
  const [checked, C] = useState<string[]>([]);
  useEffect(() => {
    try {
      C(JSON.parse(localStorage.getItem("cja-checklist") || "[]"));
    } catch {}
  }, []);
  return (
    <div className="toolBox">
      <h3>My first-visit checklist</h3>
      {items.map((t) => (
        <label className="check" key={t}>
          <input
            type="checkbox"
            checked={checked.includes(t)}
            onChange={() => {
              const next = checked.includes(t)
                ? checked.filter((x) => x !== t)
                : [...checked, t];
              C(next);
              localStorage.setItem("cja-checklist", JSON.stringify(next));
            }}
          />
          {t}
        </label>
      ))}
      <button onClick={() => print()} className="btn line">
        Print checklist
      </button>
    </div>
  );
}

export function ArticleVideo({ url }: { url: string }) {
  const [loaded, L] = useState(false);
  const id = youtubeId(url);
  if (!id) return <a href={url}>Watch video</a>;
  return (
    <span className="embeddedVideo">
      {loaded ? (
        <iframe
          allowFullScreen
          title="Article video"
          src={
            "https://www.youtube-nocookie.com/embed/" + id + "?cc_load_policy=1"
          }
        />
      ) : (
        <button className="btn line" onClick={() => L(true)}>
          Load article video
        </button>
      )}{" "}
      <a href={url}>Watch on YouTube</a>
    </span>
  );
}
