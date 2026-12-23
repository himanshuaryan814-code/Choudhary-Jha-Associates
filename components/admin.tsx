"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import Turndown from "turndown";
import {
  agency,
  slugify,
  types,
  areas,
  type Kind,
  type Entry,
  type AgencySettings,
} from "@/lib/model";
import { csv } from "./calculators";
async function api(action: string, data: unknown = {}) {
  const res = await fetch("/api/admin/" + action, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const r = await res.json();
  if (!res.ok) throw Error(r.message || "Please try again.");
  return r;
}
export function SignIn({ local }: { local: boolean }) {
  const router = useRouter();
  useEffect(() => {
    document.documentElement.dataset.cjaReady = "true";
  }, []);
  const [msg, M] = useState(""),
    [mode, V] = useState("login"),
    [hash, H] = useState(""),
    [type, T] = useState("recovery");
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const h = q.get("token_hash");
    if (h) {
      H(h);
      T(q.get("type") || "recovery");
      V("confirm");
      history.replaceState(null, "", "/admin/login");
    }
  }, []);
  return (
    <div className="adminCard narrow">
      <h2>{mode === "password" ? "Set your password" : "Agency sign-in"}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.currentTarget));
          try {
            const r = await api(mode, { ...d, hash, type });
            M(r.message);
            if (mode === "confirm") V("password");
            else if (mode !== "recover") router.replace("/admin");
          } catch (e) {
            M((e as Error).message);
          }
        }}
      >
        {["login", "recover"].includes(mode) && (
          <label>
            Email
            <input required type="email" name="email" autoComplete="username" />
          </label>
        )}
        {["login", "password"].includes(mode) && (
          <label>
            Password
            <input
              type="password"
              name="password"
              required
              autoComplete={
                mode === "password" ? "new-password" : "current-password"
              }
            />
          </label>
        )}
        <button className="btn green">
          {
            {
              login: "Sign in",
              recover: "Send recovery email",
              confirm: "Accept email link",
              password: "Save password",
            }[mode]
          }
        </button>
      </form>
      <button onClick={() => V(mode === "recover" ? "login" : "recover")}>
        {mode === "recover" ? "Back to sign-in" : "Recover password"}
      </button>
      {local && (
        <div>
          <h3>Local CMS sandbox</h3>
          <p>Changes are stored on this development computer.</p>
          <button
            onClick={async () => {
              try {
                await api("sandbox");
                router.replace("/admin");
              } catch (e) {
                M((e as Error).message);
              }
            }}
          >
            Open local sandbox
          </button>
        </div>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}
export function Logout() {
  const router = useRouter();
  useEffect(() => {
    document.documentElement.dataset.cjaReady = "true";
  }, []);
  useEffect(() => {
    const timer = setInterval(() => {
      void api("refresh").catch(() => {});
    }, 30 * 60000);
    return () => clearInterval(timer);
  }, []);
  return (
    <button
      onClick={async () => {
        await api("logout");
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
async function upload(f: File) {
  const fd = new FormData();
  fd.set("file", f);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const d = await res.json();
  if (!res.ok) throw Error(d.message);
  return d.url as string;
}
function RichEditor({
  initial,
  onChange,
  onError,
}: {
  initial: string;
  onChange: (v: string) => void;
  onError: (v: string) => void;
}) {
  const seed = useRef<HTMLDivElement>(null),
    editor = useRef<HTMLDivElement>(null),
    [start] = useState(initial);
  useEffect(() => {
    if (editor.current && seed.current)
      editor.current.innerHTML = seed.current.innerHTML;
  }, []);
  function sync() {
    onChange(
      new Turndown({ headingStyle: "atx" }).turndown(
        editor.current?.innerHTML || "",
      ),
    );
  }
  function cmd(action: string, value?: string) {
    editor.current?.focus();
    document.execCommand(action, false, value);
    sync();
  }
  return (
    <>
      <div hidden ref={seed}>
        <ReactMarkdown>{start}</ReactMarkdown>
      </div>
      <div className="editorToolbar">
        {[
          ["Paragraph", "formatBlock", "p"],
          ["Heading", "formatBlock", "h2"],
          ["Bold", "bold", ""],
          ["Bullets", "insertUnorderedList", ""],
          ["Numbered list", "insertOrderedList", ""],
          ["Quote", "formatBlock", "blockquote"],
        ].map(([name, c, v]) => (
          <button
            key={name}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => cmd(c, v)}
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const url = prompt("Link URL (https or internal path)");
            if (url && /^(https:\/\/|\/(?!\/))/.test(url))
              cmd("createLink", url);
          }}
        >
          Link
        </button>
        <button
          type="button"
          onClick={() => {
            const url = prompt("YouTube watch URL");
            if (
              url &&
              /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(url)
            ) {
              const a = document.createElement("a");
              a.href = url;
              a.textContent = "Watch video";
              editor.current?.appendChild(a);
              sync();
            }
          }}
        >
          Video link
        </button>
        <label>
          Insert photograph
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const src = await upload(f),
                  alt = prompt("Describe the photograph")?.trim();
                if (!alt) return;
                const caption = prompt("Photograph caption") || "";
                const img = document.createElement("img");
                img.src = src;
                img.alt = alt;
                editor.current?.appendChild(img);
                const p = document.createElement("p");
                p.textContent = caption;
                editor.current?.appendChild(p);
                sync();
              } catch (e) {
                onError((e as Error).message);
              }
            }}
          />
        </label>
      </div>
      <div
        className="editBody"
        ref={editor}
        contentEditable
        suppressContentEditableWarning
        aria-label="Article body"
        role="textbox"
        aria-multiline="true"
        onPaste={(e) => {
          e.preventDefault();
          cmd("insertText", e.clipboardData.getData("text/plain"));
        }}
        onDrop={(e) => e.preventDefault()}
        onInput={sync}
      />
    </>
  );
}
function Editor({
  kind,
  initial,
  media,
  onSaved,
  done,
  local,
}: {
  kind: Kind;
  initial: Entry;
  media: Entry[];
  onSaved: (p: Entry) => void;
  done: () => void;
  local: boolean;
}) {
  const [e, E] = useState(initial),
    [msg, M] = useState(""),
    [dirty, D] = useState(false),
    [preview, P] = useState(""),
    [busy, B] = useState(false);
  const latest = useRef(e),
    lock = useRef(false),
    version = useRef(initial.updatedAt),
    current = useRef(initial),
    dirtyRef = useRef(false);
  const [autoSlug, A] = useState(!initial.title);
  const savedRef = useRef(onSaved);
  useEffect(() => {
    savedRef.current = onSaved;
  }, [onSaved]);
  function update(patch: Partial<Entry>) {
    const n = { ...latest.current, ...patch };
    latest.current = n;
    dirtyRef.current = true;
    E(n);
    D(true);
    M("Unsaved changes");
  }
  async function persist(status: Entry["status"], automatic = false) {
    if (lock.current) return;
    lock.current = true;
    B(true);
    const snapshot = latest.current;
    try {
      const r = await api("save/" + kind, {
        ...snapshot,
        status,
        expectedVersion: version.current,
      });
      version.current = r.entry.updatedAt;
      current.current = r.entry;
      savedRef.current(r.entry);
      if (latest.current === snapshot) {
        latest.current = r.entry;
        E(r.entry);
        D(false);
        dirtyRef.current = false;
      }
      M(automatic ? "Draft saved automatically." : "Saved · " + status);
    } catch (err) {
      M((err as Error).message);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  useEffect(() => {
    if (!dirty || !e.title || e.status !== "draft") return;
    const t = setTimeout(() => void persist("draft", true), 1500);
    return () => clearTimeout(t);
    // The save reads the latest edit and serialises writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e, dirty]);
  useEffect(() => {
    const leave = (ev: BeforeUnloadEvent) => {
      if (dirtyRef.current) ev.preventDefault();
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, []);
  function field(
    k: keyof Entry,
    label: string,
    type = "text",
    opts?: string[],
  ) {
    const v = e[k];
    return (
      <label key={k}>
        {label}
        {opts ? (
          <select
            value={String(v ?? "")}
            onChange={(event) => update({ [k]: event.target.value })}
          >
            <option value="">Choose…</option>
            {opts.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea
            value={String(v ?? "")}
            onChange={(event) => update({ [k]: event.target.value })}
          />
        ) : (
          <input
            type={type}
            value={String(v ?? "")}
            onChange={(event) => {
              const val = event.target.value;
              if (k === "title" && autoSlug)
                update({ title: val, slug: slugify(val) });
              else {
                if (k === "slug") A(false);
                update({
                  [k]:
                    type === "number"
                      ? val === ""
                        ? undefined
                        : Number(val)
                      : val,
                });
              }
            }}
          />
        )}
      </label>
    );
  }
  const multi = (
    k: "features" | "captions" | "relatedIds" | "questions" | "gallery",
    label: string,
  ) => (
    <label>
      {label}
      <textarea
        value={(e[k] || []).join("\n")}
        onChange={(ev) => update({ [k]: ev.target.value.split("\n") })}
      />
    </label>
  );
  return (
    <section className="adminCard">
      <button
        onClick={() => {
          if (!dirty || confirm("Discard unsaved changes?")) done();
        }}
      >
        ← Back to records
      </button>
      <p className="kicker">
        {e.status} {local ? "· LOCAL SANDBOX" : ""}
      </p>
      <div className="fields">
        {field("title", "Title")}
        {field("slug", "Page slug")}
      </div>
      {field("cover", "Cover image path")}
      <label>
        Add cover photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (ev) => {
            const f = ev.target.files?.[0];
            if (!f) return;
            try {
              update({ cover: await upload(f) });
            } catch (e) {
              M((e as Error).message);
            }
          }}
        />
      </label>
      {media.length > 0 && (
        <label>
          Reuse media
          <select
            value=""
            onChange={(ev) => update({ cover: ev.target.value })}
          >
            <option value="">Select photograph</option>
            {media.map((m) => (
              <option key={m.id} value={m.cover}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {e.cover && <img src={e.cover} alt="Selected cover" />}
      {kind === "posts" && (
        <>
          {field("category", "Category")}
          {field("author", "Author")}
          {field("excerpt", "Introduction", "textarea")}
          <h3>Article text</h3>
          <RichEditor
            initial={initial.body || ""}
            onChange={(body) => update({ body })}
            onError={M}
          />
          <details>
            <summary>Search and sharing</summary>
            {field("seoTitle", "SEO title")}
            {field("seoDescription", "Search description")}
            {field("socialImage", "Social image path")}
            {multi("relatedIds", "Related listing IDs, one per line")}
          </details>
        </>
      )}
      {kind === "properties" && (
        <>
          <div className="fields">
            {field("price", "Price or monthly rent (₹)", "number")}
            {field("intent", "Transaction", "text", ["buy", "rent"])}
            {field("location", "Locality")}
            {field("type", "Property type", "text", types)}
            {field("bhk", "Bedrooms", "number")}
            {field("area", "Measured area", "number")}
            {field("basis", "Area basis", "text", [
              "sq ft carpet",
              "sq ft built-up",
              "sq yd land",
              "sq m land",
            ])}
            {field("possession", "Possession", "text", [
              "Ready to move",
              "New launch",
              "Resale",
              "Lease",
              "Rent",
            ])}
            {field("availability", "Availability", "text", [
              "available",
              "sold",
              "let",
            ])}
            {field("date", "Possession or availability date")}
            {field("checked", "Last checked", "date")}
          </div>
          {field("body", "Property description", "textarea")}
          {multi("questions", "Viewing questions, one per line")}
          {multi(
            "gallery",
            "Gallery image paths in display order, one per line",
          )}
          <label>
            Add photos
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={async (ev) => {
                try {
                  const urls = [];
                  for (const f of Array.from(ev.target.files || []))
                    urls.push(await upload(f));
                  update({
                    gallery: [...(latest.current.gallery || []), ...urls],
                  });
                } catch (e) {
                  M((e as Error).message);
                }
              }}
            />
          </label>
          <details>
            <summary>Property details and plans</summary>
            {multi("captions", "Image captions in display order")}
            {multi("features", "Amenities, one per line")}
            {field("units", "Unit mix and dimensions")}
            {field("frontage", "Frontage")}
            {field("facing", "Facing")}
            {field("deposit", "Security deposit (₹)", "number")}
            {field("maintenance", "Monthly maintenance (₹)", "number")}
            {field("furnishing", "Furnishing")}
            {field("floorplan", "Floor plan image path")}
            {field("projectRegistration", "Verified project registration")}
            {field(
              "map",
              "Approved public Google Maps link (leave empty for private location)",
            )}
            {field("brochure", "Approved brochure PDF URL")}
          </details>
          <label className="check">
            <input
              type="checkbox"
              checked={!!e.featured}
              onChange={(ev) => update({ featured: ev.target.checked })}
            />
            Feature on homepage
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={!!e.approved}
              onChange={(ev) => update({ approved: ev.target.checked })}
            />
            Price, availability, area basis, media rights and listing authority
            checked
          </label>
        </>
      )}
      {kind === "videos" && (
        <>
          {field("source", "YouTube URL")}
          {field("category", "Category")}
          {field("duration", "Duration in seconds", "number")}
          {field("excerpt", "Summary")}
          {field("body", "Viewing notes or transcript", "textarea")}
          {multi("relatedIds", "Related listings, one ID per line")}
        </>
      )}
      {kind === "media" && (
        <>
          {field("category", "Gallery category")}
          {field("caption", "Caption and alternative text")}
          {field("rights", "Source, rights and credit", "textarea")}
          {field("sortOrder", "Gallery display order", "number")}
        </>
      )}
      <div className="actions">
        <button
          disabled={busy}
          onClick={() => {
            if (
              e.status !== "published" ||
              confirm("Unpublish this record and save a draft?")
            )
              void persist("draft");
          }}
        >
          {e.status === "published"
            ? "Unpublish"
            : e.status === "archived"
              ? "Restore to draft"
              : "Save draft"}
        </button>
        <button onClick={() => P(preview ? "" : "desktop")}>Preview</button>
        <button disabled={busy} onClick={() => void persist("published")}>
          {e.status === "published" ? "Update" : "Publish"}
        </button>
        <button
          disabled={busy}
          onClick={() => {
            if (confirm("Archive this record and remove it from public pages?"))
              void persist("archived");
          }}
        >
          Archive
        </button>
      </div>
      <p role="status">{msg || "Ready to edit"}</p>
      {preview && (
        <div>
          <button
            onClick={() => P(preview === "desktop" ? "mobile" : "desktop")}
          >
            Switch to {preview === "desktop" ? "mobile" : "desktop"} preview
          </button>
          <div className={"editorPreview " + preview}>
            <p className="kicker">PRIVATE PREVIEW</p>
            <h2>{e.title}</h2>
            {e.cover && <img src={e.cover} alt="Cover preview" />}
            <p>{e.excerpt}</p>
            {kind === "properties" && (
              <p>
                {e.location} · ₹{e.price?.toLocaleString("en-IN")} · {e.area}{" "}
                {e.basis}
              </p>
            )}
            <ReactMarkdown>{e.body || ""}</ReactMarkdown>
          </div>
        </div>
      )}
    </section>
  );
}
export function Manager({
  kind,
  initial,
  media,
  local,
}: {
  kind: Kind;
  initial: Entry[];
  media: Entry[];
  local: boolean;
}) {
  const [list, L] = useState(initial),
    [edit, E] = useState<Entry | null>(null),
    [q, Q] = useState("");
  const saveToList = (p: Entry) =>
    L((old) => [p, ...old.filter((x) => x.id !== p.id)]);
  function fresh(copy?: Entry) {
    const id = crypto.randomUUID();
    E({
      ...copy,
      id,
      title: copy ? copy.title + " copy" : "",
      slug: copy ? copy.slug + "-" + id.slice(0, 5) : "",
      cover: copy?.cover || "",
      status: "draft",
      demo: local,
      updatedAt: "",
      publishedAt: undefined,
      approved: false,
      featured: false,
    });
  }
  return edit ? (
    <Editor
      key={edit.id}
      kind={kind}
      initial={edit}
      media={media}
      local={local}
      done={() => E(null)}
      onSaved={saveToList}
    />
  ) : (
    <>
      <button className="btn green" onClick={() => fresh()}>
        {
          {
            posts: "Write article",
            properties: "Add property",
            videos: "Add video",
            media: "Add photos",
            settings: "Settings",
          }[kind]
        }
      </button>
      <label>
        Find a record
        <input
          value={q}
          onChange={(e) => Q(e.target.value)}
          placeholder="Title or status"
        />
      </label>
      <div className="adminList">
        {list
          .filter((e) =>
            (e.title + " " + e.status).toLowerCase().includes(q.toLowerCase()),
          )
          .map((p) => (
            <div key={p.id} className="adminRow">
              <div>
                <b>{p.title}</b>
                <small>
                  {p.status} · {p.id}
                  {p.price ? " · ₹" + p.price.toLocaleString("en-IN") : ""}{" "}
                  {p.availability}
                </small>
              </div>
              <div className="actions">
                <button onClick={() => E(p)}>Edit</button>
                {kind === "properties" && (
                  <button onClick={() => fresh(p)}>Duplicate to draft</button>
                )}
              </div>
            </div>
          ))}
        {!list.length && <p>No records yet. Add your first item above.</p>}
      </div>
    </>
  );
}
export function SettingsEditor({
  s,
  local,
}: {
  s: AgencySettings;
  local: boolean;
}) {
  const [data, D] = useState(s),
    [msg, M] = useState("");
  return (
    <div className="adminCard">
      <div className="fields">
        {Object.entries(s)
          .filter(([k]) => k !== "featuredIds")
          .map(([k, v]) => (
            <label key={k}>
              {k.replace(/([A-Z])/g, " $1")}
              {typeof v === "boolean" ? (
                <input
                  type="checkbox"
                  checked={Boolean(data[k as keyof AgencySettings])}
                  onChange={(e) => D({ ...data, [k]: e.target.checked })}
                />
              ) : (
                <input
                  type={typeof v === "number" ? "number" : "text"}
                  value={String(data[k as keyof AgencySettings])}
                  onChange={(e) =>
                    D({
                      ...data,
                      [k]:
                        typeof v === "number"
                          ? +e.target.value
                          : e.target.value,
                    })
                  }
                />
              )}
            </label>
          ))}
      </div>
      <label>
        Homepage listing IDs in order
        <input
          value={data.featuredIds.join(",")}
          onChange={(e) =>
            D({
              ...data,
              featuredIds: e.target.value.split(",").map((x) => x.trim()),
            })
          }
        />
      </label>
      {!local && (
        <button
          onClick={async () => {
            const reference = prompt(
              "Internal reference for the signed customer-count record",
            );
            if (reference) {
              try {
                await api("evidence", { reference });
                M("Private evidence reference saved.");
              } catch (err) {
                M((err as Error).message);
              }
            }
          }}
        >
          Record supporting evidence
        </button>
      )}
      <p>
        Proof point preview · {data.proofText} (
        {data.proofApproved ? "enabled" : "disabled"})
      </p>
      <button
        className="btn green"
        onClick={async () => {
          try {
            await api("save/settings", {
              id: "agency",
              slug: "agency",
              title: "Agency settings",
              status: "published",
              demo: local,
              contact: data,
            });
            M("Settings saved.");
          } catch (e) {
            M((e as Error).message);
          }
        }}
      >
        Save settings
      </button>
      <p role="status">{msg}</p>
    </div>
  );
}
export type Lead = {
  id: string;
  kind: string;
  created_at: string;
  source: string;
  status: string;
  assigned: string;
  notes: string;
  notification: string;
  payload: Record<string, string | string[]>;
};
export function Inbox({ initial }: { initial: Lead[] }) {
  const [leads, L] = useState(initial),
    [q, Q] = useState(""),
    [msg, M] = useState("");
  const filtered = leads.filter((l) =>
    (l.kind + " " + l.status + " " + l.assigned)
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const edit = (id: string, patch: Partial<Lead>) =>
    L((rows) => rows.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  return (
    <>
      <label>
        Filter by type, status or staff
        <input value={q} onChange={(e) => Q(e.target.value)} />
      </label>
      <button
        onClick={() => {
          if (confirm("Export the filtered private enquiries to this device?"))
            csv("agency-enquiries.csv", [
              ["Reference", "Received", "Name", "Phone", "Status", "Source"],
              ...filtered.map((l) => [
                l.id,
                l.created_at,
                String(l.payload.name),
                String(l.payload.phone),
                l.status,
                l.source,
              ]),
            ]);
        }}
      >
        Export filtered CSV
      </button>
      {!filtered.length && (
        <p>
          No enquiries match. Saved requests appear here after intake is
          enabled.
        </p>
      )}
      {filtered.map((l) => (
        <article key={l.id} className="adminCard">
          <h3>
            {l.payload.name} · {l.kind}
          </h3>
          <p>
            {l.created_at} · {l.source} · Notification {l.notification}
          </p>
          <dl>
            {Object.entries(l.payload)
              .filter(([k, v]) => !["trap", "photos", "id"].includes(k) && v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
          </dl>
          {Array.isArray(l.payload.photos) &&
            l.payload.photos.map((p, i) => (
              <a key={p} href={"/api/owner-photo?key=" + encodeURIComponent(p)}>
                Private photo {i + 1}{" "}
              </a>
            ))}
          <label>
            Status
            <select
              value={l.status}
              onChange={(e) => edit(l.id, { status: e.target.value })}
            >
              {["New", "Contacted", "Scheduled", "Closed"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Assigned staff
            <input
              value={l.assigned || ""}
              onChange={(e) => edit(l.id, { assigned: e.target.value })}
            />
          </label>
          <label>
            Private notes
            <textarea
              value={l.notes || ""}
              onChange={(e) => edit(l.id, { notes: e.target.value })}
            />
          </label>
          <button
            onClick={async () => {
              try {
                await api("lead", l);
                M("Saved.");
              } catch (e) {
                M((e as Error).message);
              }
            }}
          >
            Save enquiry
          </button>
        </article>
      ))}
      <p role="status">{msg}</p>
    </>
  );
}
