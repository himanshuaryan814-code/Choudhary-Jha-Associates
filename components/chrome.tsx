"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Heart,
  Menu,
  X,
  Phone,
  Bookmark,
  ArrowRight,
  MapPin,
  Copy,
  Check,
  MessageCircle,
} from "lucide-react";
import { agency, groups, routes, type AgencySettings } from "@/lib/model";
export function readIds(key: string): string[] {
  try {
    const a = JSON.parse(localStorage.getItem("cja-" + key) || "[]");
    return Array.isArray(a) ? a.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function writeIds(key: string, ids: string[]) {
  localStorage.setItem("cja-" + key, JSON.stringify([...new Set(ids)]));
  window.dispatchEvent(new Event("cja-update"));
}
export function useIds(key: string) {
  const [ids, set] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => set(readIds(key));
    sync();
    window.addEventListener("cja-update", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("cja-update", sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);
  return ids;
}
export function Toggle({ id, kind = "saved" }: { id: string; kind?: string }) {
  const ids = useIds(kind),
    on = ids.includes(id);
  const [msg, set] = useState("");
  return (
    <>
      <button
        className={
          kind === "saved" ? "heart " + (on ? "on" : "") : "text-action"
        }
        aria-label={(on ? "Remove from " : "Add to ") + kind}
        aria-pressed={on}
        onClick={() => {
          const list = readIds(kind);
          if (kind === "compare" && !on && list.length >= 3) {
            set("Compare up to three properties.");
            return;
          }
          writeIds(kind, on ? list.filter((x) => x !== id) : [...list, id]);
          set("");
        }}
      >
        {kind === "saved" ? (
          <Heart size={18} fill={on ? "currentColor" : "none"} />
        ) : on ? (
          "✓ Comparing"
        ) : (
          "+ Compare"
        )}
      </button>
      {msg && (
        <small role="status">
          {msg} <a href="/compare">Open comparison</a>
        </small>
      )}
    </>
  );
}
export function Share({
  url,
  label = "Share",
}: {
  url?: string;
  label?: string;
}) {
  const [m, set] = useState("");
  return (
    <>
      <button
        className="text-action"
        onClick={async () => {
          const u = url ? new URL(url, location.origin).href : location.href;
          try {
            if (navigator.share) await navigator.share({ url: u });
            else {
              await navigator.clipboard.writeText(u);
              set("Link copied");
            }
          } catch (e) {
            if ((e as Error).name !== "AbortError") set(u);
          }
        }}
      >
        {label} <ArrowUpRight size={15} />
      </button>
      {m && <small role="status">{m}</small>}
    </>
  );
}
export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open) {
      d?.showModal();
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        d?.close();
        document.body.style.overflow = prev;
      };
    }
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-head">
        <strong>{title}</strong>
        <button className="icon" onClick={onClose} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Brand({
  light = false,
  logo,
}: {
  light?: boolean;
  logo?: string;
}) {
  const custom = logo && logo !== agency.defaults.logo;
  return (
    <a href="/" aria-label={agency.name + " home"} className="brand">
      <picture>
        {!custom && (
          <source
            media="(max-width:650px)"
            srcSet={"/media/cj-mobile-" + (light ? "light" : "dark") + ".svg"}
          />
        )}
        <img
          width="204"
          height="49"
          src={
            custom ? logo : "/media/cj-" + (light ? "light" : "dark") + ".svg"
          }
          alt={agency.name}
        />
      </picture>
    </a>
  );
}
export function Header({
  home = false,
  logo,
}: {
  home?: boolean;
  logo?: string;
}) {
  const [solid, S] = useState(false),
    [open, O] = useState(false),
    [drop, D] = useState(""),
    ids = useIds("saved");
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    document.documentElement.dataset.cjaReady = "true";
    const scroll = () => S(window.scrollY > 52);
    scroll();
    const hide = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) D("");
    };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("click", hide);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("click", hide);
    };
  }, []);
  return (
    <header
      ref={ref}
      className={"header " + (home && !solid ? "transparent" : "ink")}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          ref.current
            ?.querySelector<HTMLButtonElement>("button[aria-expanded=true]")
            ?.focus();
          D("");
        }
      }}
    >
      <div className="navwrap">
        <Brand light logo={logo} />
        <nav className="desktopnav" aria-label="Main navigation">
          {[
            ["Properties", "Properties"],
            ["Localities", "Localities"],
            ["About", "About"],
            ["Buyer tools", "Resources"],
          ].map(([name, g]) => (
            <div key={name}>
              <button
                aria-expanded={drop === g}
                onClick={() => D(drop === g ? "" : g)}
              >
                {name}
                <ChevronDown size={12} />
              </button>
              {drop === g && (
                <div className="dropdown">
                  {groups[g].map((k) => (
                    <a key={k} href={"/" + k}>
                      {routes[k]}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          <a href="/blog">Blog</a>
        </nav>
        <div className="navend">
          <a
            href="/saved"
            aria-label={"Saved homes, " + ids.length}
            className="navheart"
          >
            <Heart size={18} />
            <span>{ids.length}</span>
          </a>
          <a className="btn ivory topvisit" href="/book-a-visit">
            Book a site visit <ArrowUpRight size={15} />
          </a>
          <button
            className="menubtn icon"
            onClick={() => O(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
        </div>
      </div>
      <Dialog open={open} onClose={() => O(false)} title="Explore the site">
        <div className="menu-list">
          {Object.entries(groups).map(([g, keys]) => (
            <details key={g} open={g === "Properties"}>
              <summary>{g}</summary>
              {keys.map((k) => (
                <a key={k} href={"/" + k}>
                  {routes[k]}
                </a>
              ))}
            </details>
          ))}
        </div>
      </Dialog>
    </header>
  );
}
export function ArrowLink({
  href,
  children,
  light = false,
}: {
  href: string;
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <a className={"arrowlink " + (light ? "light" : "")} href={href}>
      {children}
      <ArrowUpRight size={16} />
    </a>
  );
}
export function Footer({ s }: { s: AgencySettings }) {
  return (
    <footer>
      <div className="wrap">
        <div className="footerIntro">
          <div>
            <Brand light logo={s.logo} />
            <p>
              Property advice for buyers, owners and tenants
              <br />
              in Ghaziabad and across Delhi NCR.
            </p>
          </div>
          <div>
            <a href={"tel:" + s.tel}>{s.phone}</a>
            <br />
            <a href={"mailto:" + s.email}>{s.email}</a>
            <p>{s.waveAddress}</p>
            <ArrowLink href={agency.directions} light>
              Get directions
            </ArrowLink>
          </div>
        </div>
        <div className="footerCols">
          {Object.entries(groups).map(([g, keys]) => (
            <div key={g}>
              <strong>{g}</strong>
              {keys.map((k) => (
                <a key={k} href={"/" + k}>
                  {routes[k]}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="legal">
          <span>
            Copyright © {new Date().getFullYear()} {agency.name}
          </span>
          <div>
            {["privacy", "terms", "disclaimer"].map((k) => (
              <a key={k} href={"/" + k}>
                {routes[k]}
              </a>
            ))}
          </div>
        </div>
        <div className="credit">
          Built and designed by <span>{agency.credit}</span>
        </div>
      </div>
    </footer>
  );
}
export function BottomBar({
  s,
  home,
  visitHref = "/book-a-visit",
  allowVisit = true,
  demo = false,
}: {
  s: AgencySettings;
  home: boolean;
  visitHref?: string;
  allowVisit?: boolean;
  demo?: boolean;
}) {
  const [show, S] = useState(false);
  useEffect(() => {
    const sync = () => {
      const foot = document.querySelector("footer")?.getBoundingClientRect();
      S(
        (!home ||
          window.scrollY >
            (document.querySelector(".hero")?.clientHeight ?? 500) - 110) &&
          (!foot || foot.top > window.innerHeight) &&
          !document.activeElement?.matches(
            "input,textarea,select,[contenteditable]",
          ) &&
          !document.querySelector("dialog[open]"),
      );
    };
    sync();
    for (const e of ["scroll", "resize", "focusin", "focusout", "click"])
      window.addEventListener(e, sync);
    return () => {
      for (const e of ["scroll", "resize", "focusin", "focusout", "click"])
        window.removeEventListener(e, sync);
    };
  }, [home]);
  return show ? (
    <aside className="bottom">
      <a href={"tel:" + s.tel}>
        <Phone size={16} />
        Call
      </a>
      {s.whatsapp && (
        <a
          href={
            "https://wa.me/" +
            s.whatsapp.replace(/\D/g, "") +
            "?text=" +
            encodeURIComponent(
              "Hello " +
                agency.name +
                ", I would like to discuss similar properties.",
            )
          }
        >
          <MessageCircle size={16} />
          WhatsApp
        </a>
      )}
      {allowVisit && (
        <a className="btn green" href={visitHref}>
          {demo ? "Ask about similar properties" : "Request a visit"}
          <ArrowRight size={15} />
        </a>
      )}
    </aside>
  ) : null;
}
export function Offices({ s }: { s: AgencySettings }) {
  const [load, L] = useState(false),
    [copy, C] = useState(false);
  return (
    <div className="officeGrid">
      <div className="mapPanel">
        {load ? (
          <iframe
            title="Wave Galleria office area on Google Maps"
            loading="lazy"
            src={
              "https://maps.google.com/maps?q=" +
              agency.coordinates.join(",") +
              "&z=16&output=embed"
            }
          />
        ) : (
          <div className="mapFallback">
            <MapPin size={36} />
            <h3>Wave Galleria</h3>
            <span>{agency.plus}</span>
            <button onClick={() => L(true)} className="btn green">
              Load Google Map
            </button>
          </div>
        )}
      </div>
      <div>
        <p className="kicker">WAVE CITY OFFICE</p>
        <h3>Visit us at Wave Galleria</h3>
        <p>{s.waveAddress}</p>
        <p>{s.hours}</p>
        <div className="actions">
          <a href={agency.directions} className="btn green">
            Directions <ArrowUpRight size={16} />
          </a>
          <button
            className="btn line"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(s.waveAddress);
                C(true);
              } catch {
                window.prompt("Copy address", s.waveAddress);
              }
            }}
          >
            {copy ? <Check size={15} /> : <Copy size={15} />}{" "}
            {copy ? "Copied" : "Copy address"}
          </button>
        </div>
        <p>
          <a href={"tel:" + s.tel}>{s.phone}</a>
          <br />
          <a href={"mailto:" + s.email}>{s.email}</a>
        </p>
      </div>
    </div>
  );
}
