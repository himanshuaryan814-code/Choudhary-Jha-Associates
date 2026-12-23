import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { amortise, loan, convert } from "../lib/math.ts";
import { filtered } from "../lib/filters.ts";
import { checkForm, slotAllowed } from "../lib/validate.ts";
const items = JSON.parse(readFileSync("content/preview-properties.json"));
test("₹50 lakh at 8.5% over 240 months", () => {
  const r = amortise(5000000, 8.5, 240);
  assert.equal(Math.round(r.monthly), 43391);
  assert.equal(r.rows.at(-1).balance, 0);
  assert.ok(
    Math.abs(r.rows.reduce((a, x) => a + x.principal, 0) - 5000000) < 0.005,
  );
  assert.ok(
    Math.abs(r.total - r.rows.reduce((a, x) => a + x.payment, 0)) < 0.005,
  );
});
test("zero interest and zero principal", () => {
  assert.equal(amortise(1200000, 0, 120).monthly, 10000);
  assert.equal(amortise(1200000, 0, 120).interest, 0);
  assert.equal(amortise(0, 8.5, 240).total, 0);
});
test("down payment, invalid values and term", () => {
  assert.equal(loan(12400000, 2400000), 10000000);
  assert.throws(() => loan(50, 55));
  for (const args of [
    [-1, 8, 10],
    [5, -1, 12],
    [NaN, 0, 10],
    [100, Infinity, 2],
    [2, 4, 0],
    [2, 4, 12.1],
  ])
    assert.throws(() => amortise(...args));
});
test("land conversion", () => {
  assert.equal(convert(150, "sq yd (gaj)", "sq ft"), 1350);
  assert.equal(convert(150, "sq yd (gaj)", "sq m").toFixed(2), "125.42");
  assert.equal(convert(1, "acres", "sq ft"), 43560);
});
test("budget, locality and BHK combine", () =>
  assert.deepEqual(
    filtered(items, { location: "Wave City", bhk: "3", max: "12500000" }).map(
      (p) => p.id,
    ),
    ["CJ-01"],
  ));
test("rent comparisons stay monthly, malformed filters are safe", () => {
  assert.deepEqual(
    filtered(items, { intent: "rent", sort: "low" }).map((p) => p.price),
    [24000, 42000, 88000],
  );
  assert.equal(filtered(items, { q: "does not exist" }).length, 0);
  assert.equal(filtered(items, { min: "garbage" }).length, 9);
});
test("illustrative stock is consistent and galleries exist", () => {
  assert.equal(items.length, 12);
  assert.equal(new Set(items.map((p) => p.cover)).size, 12);
  for (const p of items) {
    assert.ok(p.demo);
    assert.ok(p.gallery.length >= 3);
    for (const img of p.gallery) assert.ok(existsSync("public" + img));
  }
  assert.equal(items[1].price - items[0].price, 400000);
  assert.equal(items[1].area - items[0].area, 120);
});
test("preview editorials meet length and cover requirements", () => {
  const ps = JSON.parse(readFileSync("content/editorial.json"));
  assert.equal(ps.length, 6);
  for (const p of ps) {
    assert.ok(
      p.body.split(/\s+/).length >= 450 && p.body.split(/\s+/).length <= 700,
    );
    assert.ok(existsSync("public" + p.cover));
  }
});
test("India slots validate calendar date and reject past starts", () => {
  const now = Date.parse("2026-12-22T10:01:00+05:30");
  assert.equal(slotAllowed("2026-12-22", "10:00", now), false);
  assert.equal(slotAllowed("2026-12-22", "13:00", now), true);
  assert.equal(slotAllowed("2027-02-30", "13:00", now), false);
});
test("server validation requires consent, valid phone and owner measurements", () => {
  const d = {
    kind: "callback",
    name: "Demo User",
    phone: "+91 90000 00000",
    consent: "yes",
  };
  assert.equal(checkForm(d), "");
  for (const p of [
    { consent: "" },
    { name: "" },
    { phone: "9" },
    { trap: "spam" },
    { kind: "owner" },
  ])
    assert.ok(checkForm({ ...d, ...p }));
});
