"use client";
import { useState, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { areas, types, type Entry } from "@/lib/model";
import { checkForm } from "@/lib/validate";
export function Enquiry({
  kind = "callback",
  demo,
  phone,
  items = [],
  listing,
  source,
  initialArea = "",
}: {
  kind?: string;
  demo: boolean;
  phone: string;
  items?: Entry[];
  listing?: Entry;
  source: string;
  initialArea?: string;
}) {
  const [msg, M] = useState(""),
    [busy, B] = useState(false),
    [ok, O] = useState(false);
  const key = useRef("");
  const formId = kind + "-" + source.replace(/\W/g, "");
  const field = (
    name: string,
    label: string,
    type = "text",
    required = false,
    def = "",
  ) => (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={def}
        required={required}
        maxLength={type === "tel" ? 25 : 180}
        {...(type === "number" ? { min: "0.01", step: "any" } : {})}
      />
    </label>
  );
  return (
    <form
      id={formId}
      className="enquiry"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const data = new FormData(e.currentTarget),
          d = Object.fromEntries(
            [...data].filter(([, v]) => typeof v === "string"),
          ) as Record<string, string>;
        Object.assign(d, {
          kind,
          source,
          listingId: listing?.id || "",
          id: key.current || crypto.randomUUID(),
        });
        key.current = d.id;
        const error = checkForm(d);
        if (error) {
          M(error);
          return;
        }
        B(true);
        M("");
        try {
          const body = new FormData();
          body.set("data", JSON.stringify(d));
          for (const f of data.getAll("photos"))
            if (f instanceof File && f.size) body.append("photos", f);
          const res = await fetch("/api/enquiry", { method: "POST", body });
          const r = await res.json();
          M(r.message || "Please retry.");
          O(res.ok);
        } catch {
          M(
            "Unable to save. Your details are still here. Retry or call " +
              phone +
              ".",
          );
        } finally {
          B(false);
        }
      }}
    >
      {ok ? (
        <p role="status" className="notice">
          {msg}
        </p>
      ) : (
        <>
          <div className="fields">
            {field("name", "Your name", "text", true)}
            {field("phone", "Phone with country code", "tel", true, "+91 ")}
            {kind !== "callback" && (
              <>
                <label>
                  {kind === "visit" ? "Property or locality" : "Locality"}
                  <input
                    name="location"
                    list={formId + "-areas"}
                    defaultValue={listing?.location || initialArea}
                    required={kind !== "requirement"}
                    placeholder="Choose or enter a locality"
                  />
                  <datalist id={formId + "-areas"}>
                    {[...areas, ...(demo ? [] : items.map((p) => p.title))].map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
                  </datalist>
                </label>
                <label>
                  Intent
                  <select name="intent">
                    {(kind === "owner"
                      ? ["Sale", "Rental"]
                      : ["Buy", "Rent", "Lease", "Discuss options"]
                    ).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {kind === "visit" && (
              <>
                <label>
                  Preferred date
                  <input
                    name="date"
                    type="date"
                    required
                    min={new Intl.DateTimeFormat("en-CA", {
                      timeZone: "Asia/Kolkata",
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    }).format(new Date())}
                  />
                </label>
                <label>
                  Time window (India time)
                  <select name="slot">
                    <option value="10:00">10 AM – 1 PM</option>
                    <option value="13:00">1 PM – 4 PM</option>
                    <option value="16:00">4 PM – 7 PM</option>
                  </select>
                </label>
              </>
            )}
            {kind === "owner" && (
              <>
                <label>
                  Property type
                  <select name="type">
                    {types.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                {field("area", "Property area", "number", true)}
                <label>
                  Area basis
                  <select name="basis">
                    {[
                      "sq ft carpet",
                      "sq ft built-up",
                      "sq yd land",
                      "sq m land",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                {field(
                  "amount",
                  "Expected sale price or monthly rent (₹)",
                  "number",
                  true,
                )}
                <label>
                  Private photos (up to 3, 1 MB each)
                  <input
                    type="file"
                    name="photos"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
              </>
            )}
            {kind === "requirement" &&
              field("budget", "Indicative budget (₹)", "number")}
            {kind !== "callback" && (
              <label>
                Contact preference
                <select name="preference">
                  <option>Phone call</option>
                  <option>SMS</option>
                </select>
              </label>
            )}
          </div>
          {kind !== "callback" && (
            <label>
              Anything else we should know? <span>(optional)</span>
              <textarea name="message" maxLength={2000} />
            </label>
          )}
          <label className="honeypot" aria-hidden="true">
            Website
            <input name="trap" tabIndex={-1} autoComplete="off" />
          </label>
          <label className="check">
            <input type="checkbox" required name="consent" value="yes" />
            <span>
              I agree to be contacted about this request.{" "}
              <a href="/privacy">Privacy Policy</a>
            </span>
          </label>
          {kind === "visit" && (
            <small>
              Our team confirms availability separately. A request does not
              reserve a time or property.
            </small>
          )}
          {demo && <small>Demonstration form. No request will be sent.</small>}
          {msg && <p role="alert">{msg}</p>}
          <button className="btn green" disabled={busy}>
            {busy
              ? "Saving…"
              : kind === "owner"
                ? "Submit private brief"
                : kind === "visit"
                  ? demo
                    ? "Try visit request"
                    : "Request a visit"
                  : kind === "requirement"
                    ? "Share requirements"
                    : "Request a callback"}{" "}
            <ArrowRight size={16} />
          </button>
        </>
      )}
    </form>
  );
}
