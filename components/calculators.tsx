"use client";
import { useState } from "react";
import { ArrowUpRight, Download, Printer } from "lucide-react";
import { amortise, convert, factors, loan } from "@/lib/math";
import { rupees } from "@/lib/model";
export function csv(name: string, rows: (string | number)[][]) {
  const escape = (v: string | number) =>
    '"' +
    String(typeof v === "string" && /^[=+@-]/.test(v) ? "'" + v : v).replaceAll(
      '"',
      '""',
    ) +
    '"';
  const u = URL.createObjectURL(
    new Blob(
      ["\uFEFF" + rows.map((r) => r.map(escape).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8;" },
    ),
  );
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
const fmt = (n: string) =>
  n !== "" && Number.isFinite(Number(n))
    ? Number(n).toLocaleString("en-IN", { maximumFractionDigits: 6 })
    : n;
export function EMI({
  compact = false,
  initial = "",
  sample = false,
}: {
  compact?: boolean;
  initial?: string;
  sample?: boolean;
}) {
  const [mode, M] = useState(initial ? "purchase" : "loan"),
    [p, P] = useState("5000000"),
    [purchase, B] = useState(initial || "12400000"),
    [down, D] = useState(initial ? "0" : "2400000"),
    [rate, R] = useState("8.5"),
    [term, T] = useState("20"),
    [unit, U] = useState("years");
  const months = Number(term) * (unit === "years" ? 12 : 1);
  let result: ReturnType<typeof amortise> | undefined,
    principal = 0,
    err = "";
  try {
    if (
      [rate, term, ...(mode === "purchase" ? [purchase, down] : [p])].some(
        (x) => x.trim() === "" || !Number.isFinite(Number(x)),
      )
    )
      throw Error("Complete each amount, rate and term.");
    principal = mode === "purchase" ? loan(+purchase, +down) : +p;
    result = amortise(principal, +rate, months);
  } catch (e) {
    err = (e as Error).message;
  }
  function line(
    label: string,
    v: string,
    set: (s: string) => void,
    max: number,
    step: number,
    slider = true,
  ) {
    return (
      <label className="calcLine">
        {label}
        <input
          aria-label={label}
          inputMode="decimal"
          value={v}
          onChange={(e) => set(e.target.value.replaceAll(",", ""))}
        />
        {slider && (
          <input
            aria-label={label + " slider"}
            type="range"
            min="0"
            max={Math.max(max, +v || 0)}
            step={step}
            value={+v || 0}
            onChange={(e) => set(e.target.value)}
          />
        )}
      </label>
    );
  }
  return (
    <div className="calc">
      <div className="calcTop">
        <div className="calcInputs">
          <div className="seg">
            <button
              className={mode === "loan" ? "active" : ""}
              onClick={() => M("loan")}
            >
              Loan amount
            </button>
            <button
              className={mode === "purchase" ? "active" : ""}
              onClick={() => M("purchase")}
            >
              Purchase price
            </button>
          </div>
          {mode === "loan" ? (
            line("Loan amount (₹)", p, P, 30000000, 10000)
          ) : (
            <>
              {line("Purchase price (₹)", purchase, B, 50000000, 10000)}
              {line("Down payment (₹)", down, D, +purchase || 5000000, 10000)}
            </>
          )}
          {line("Annual interest (%)", rate, R, 20, 0.05)}
          <label className="termUnit">
            Term unit
            <select
              value={unit}
              onChange={(e) => {
                T(
                  String(e.target.value === "months" ? +term * 12 : +term / 12),
                );
                U(e.target.value);
              }}
            >
              <option>years</option>
              <option>months</option>
            </select>
          </label>
          {line(
            "Tenure (" + unit + ")",
            term,
            T,
            unit === "years" ? 40 : 480,
            1,
          )}
        </div>
        <div className="calcResult">
          <p className="kicker">ESTIMATED MONTHLY EMI</p>
          <strong>{result ? rupees(result.monthly) : "—"}</strong>
          {err ? (
            <p role="alert">{err}</p>
          ) : (
            result && (
              <>
                <div
                  className="chart"
                  role="img"
                  aria-label={
                    "Principal " +
                    rupees(principal) +
                    ", interest " +
                    rupees(result.interest)
                  }
                >
                  <i
                    style={{
                      width:
                        (result.total ? (100 * principal) / result.total : 0) +
                        "%",
                    }}
                  />
                </div>
                <dl>
                  <dt>Principal</dt>
                  <dd>{rupees(principal)}</dd>
                  <dt>Total interest</dt>
                  <dd>{rupees(result.interest)}</dd>
                  <dt>Total repayment</dt>
                  <dd>{rupees(result.total)}</dd>
                </dl>
              </>
            )
          )}
          <small>
            Illustrative estimate. Lender charges are excluded and actual terms
            may differ.
          </small>
          {sample && <small>Demo listing · illustrative purchase price</small>}
          {compact && (
            <a href="/emi-calculator">
              Full repayment schedule <ArrowUpRight size={14} />
            </a>
          )}
        </div>
      </div>
      {!compact && (
        <>
          <div className="actions">
            <button
              onClick={() => {
                M("loan");
                P("5000000");
                B("12400000");
                D("2400000");
                T("20");
                R("8.5");
                U("years");
              }}
            >
              Reset
            </button>
            <button onClick={() => print()}>
              <Printer size={15} /> Print
            </button>
            <button
              disabled={!result}
              onClick={() =>
                result &&
                csv("EMI-schedule.csv", [
                  [
                    sample
                      ? "Demo listing — illustrative repayment schedule"
                      : "Illustrative repayment schedule",
                  ],
                  [
                    "Month",
                    "Payment INR",
                    "Principal INR",
                    "Interest INR",
                    "Balance INR",
                  ],
                  ...result.rows.map((r) =>
                    Object.values(r).map((n, i) =>
                      i === 0 ? n : n.toFixed(2),
                    ),
                  ),
                ])
              }
            >
              <Download size={15} /> Download CSV
            </button>
          </div>
          <h3>Repayment schedule</h3>
          {result &&
            Array.from({ length: Math.ceil(months / 12) }, (_, i) => {
              const rows = result!.rows.slice(i * 12, i * 12 + 12);
              return (
                <details key={i}>
                  <summary>
                    Year {i + 1} · closing balance{" "}
                    {rupees(rows.at(-1)!.balance)}
                  </summary>
                  <div className="tableScroll">
                    <table>
                      <thead>
                        <tr>
                          {[
                            "Month",
                            "Payment",
                            "Principal",
                            "Interest",
                            "Balance",
                          ].map((v) => (
                            <th key={v}>{v}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.month}>
                            {Object.values(r).map((n, i) => (
                              <td key={i}>{i ? rupees(n) : n}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              );
            })}
        </>
      )}
    </div>
  );
}
export function Converter() {
  const [v, V] = useState("150"),
    [u, U] = useState("sq yd (gaj)");
  return (
    <div className="toolBox">
      <div className="fields">
        <label>
          Land area
          <input
            type="number"
            min="0"
            value={v}
            onChange={(e) => V(e.target.value)}
          />
        </label>
        <label>
          From
          <select value={u} onChange={(e) => U(e.target.value)}>
            {Object.keys(factors).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      {v !== "" && Number(v) >= 0 ? (
        <dl>
          {Object.keys(factors).map((x) => (
            <div key={x}>
              <dt>{x}</dt>
              <dd>{fmt(convert(+v, u, x).toFixed(2))}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>Enter a non-negative area.</p>
      )}
      <p>
        For example, 150 square yards is 1,350 sq ft or 125.42 sq m. Here, gaj
        means square yards. Confirm the unit on the property document before
        converting.
      </p>
    </div>
  );
}
export function CostPlanner() {
  const [a, A] = useState<Record<string, string>>({
    Price: "12500000",
    "Down payment": "2500000",
    Loan: "10000000",
  });
  const fees = [
      "Parking",
      "Brokerage",
      "Registration",
      "Taxes",
      "Other charges",
    ],
    n = (k: string) => Number(a[k] || 0),
    total = n("Price") + fees.reduce((s, k) => s + n(k), 0),
    valid =
      n("Price") > 0 &&
      Object.values(a).every((v) => Number.isFinite(+v) && +v >= 0) &&
      n("Down payment") + n("Loan") <= n("Price");
  return (
    <div className="toolBox">
      <p>
        Enter amounts from a written quote. Blank charges remain unspecified and
        are excluded from the totals.
      </p>
      <div className="fields">
        {["Price", "Down payment", "Loan", ...fees, "Monthly maintenance"].map(
          (k) => (
            <label key={k}>
              {k} (₹)
              <input
                type="number"
                min="0"
                placeholder="Unspecified"
                value={a[k] || ""}
                onChange={(e) => A({ ...a, [k]: e.target.value })}
              />
            </label>
          ),
        )}
      </div>
      {valid ? (
        <dl>
          <dt>Acquisition cost including specified charges</dt>
          <dd>{rupees(total)}</dd>
          <dt>Cash needed upfront (includes down payment)</dt>
          <dd>{rupees(total - n("Loan"))}</dd>
          <dt>Remaining cash beyond down payment</dt>
          <dd>{rupees(total - n("Loan") - n("Down payment"))}</dd>
          <dt>Recurring maintenance per month</dt>
          <dd>
            {a["Monthly maintenance"]
              ? rupees(n("Monthly maintenance"))
              : "Unspecified"}
          </dd>
        </dl>
      ) : (
        <p role="alert">
          Enter a positive price. Loan plus down payment cannot exceed the
          purchase price.
        </p>
      )}
      <button className="btn green" onClick={() => print()}>
        Print itemised worksheet
      </button>
    </div>
  );
}
