import fs from "node:fs/promises";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import bundled from "@sparticuz/chromium";
import { routes } from "../lib/model.ts";
const production = process.argv.includes("--production"),
  port = production ? 3412 : 3411,
  origin = "http://127.0.0.1:" + port,
  outdir = "test-results/" + (production ? "production" : "preview");
await fs.mkdir(outdir, { recursive: true });
const file = await fs.open(outdir + "/server.log", "w");
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  ...(production
    ? { CONTENT_MODE: "live" }
    : { CONTENT_MODE: "preview", CJA_QA: "1" }),
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  NOTIFICATION_WEBHOOK_URL: "",
  APPROVED_BASE_URL: "",
  LEAD_INTAKE_APPROVED: "",
};
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    production ? "start" : "dev",
    ...(production ? [] : ["--webpack"]),
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { env, stdio: ["ignore", file.fd, file.fd], detached: true },
);
let browser, diagnosticPage;
const result = [],
  errors = new Set();
function pass(test) {
  result.push(test);
  console.log("PASS", test);
}
try {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(origin + "/robots.txt");
      if (res.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  const config = {
    args:
      process.platform === "linux"
        ? bundled.args.filter((flag) => flag !== "--disable-web-security")
        : [],
    ...(process.platform === "linux"
      ? { executablePath: await bundled.executablePath() }
      : {}),
    headless: true,
  };
  browser = await chromium.launch(config);
  const page = (diagnosticPage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  }));
  await page.addInitScript(() => {
    window.__cjaMetrics = { lcp: 0, cls: 0 };
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__cjaMetrics.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (!e.hadRecentInput) window.__cjaMetrics.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  async function ready() {
    await page.waitForFunction(
      () => document.documentElement.dataset.cjaReady === "true",
    );
  }
  async function go(url, options) {
    const response = await page.goto(url, options);
    await ready();
    return response;
  }
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(90000);
  page.on("pageerror", (e) => errors.add(e.message));
  page.on("console", (e) => {
    if (
      e.type() === "error" &&
      !/404|403|401|422|net::ERR_ABORTED/i.test(e.text())
    )
      errors.add(e.text());
  });
  const stock = JSON.parse(
      await fs.readFile("content/preview-properties.json"),
    ),
    posts = JSON.parse(await fs.readFile("content/editorial.json")),
    videos = JSON.parse(await fs.readFile("content/preview-videos.json"));
  const paths = [
    ...Object.keys(routes),
    ...(production
      ? []
      : [
          ...stock.map((p) => "properties/" + p.slug),
          ...posts.map((p) => "blog/" + p.slug),
          ...videos.map((p) => "videos/" + p.slug),
        ]),
  ];
  if (!process.argv.includes("--journey")) {
    for (let i = 0; i < paths.length; i += 4) {
      await Promise.all(
        paths.slice(i, i + 4).map(async (path) => {
          for (let visit = 0; visit < 2; visit++) {
            const r = await page.request.get(origin + "/" + path, {
              timeout: 120000,
            });
            assert.equal(r.status(), 200, path);
            const html = await r.text();
            assert.equal(
              (html.match(/<h1(?:\s|>)/g) || []).length,
              1,
              "single H1 on " + path,
            );
            assert.ok(
              html.includes("Built and designed by") &&
                html.includes("JBD Technology"),
              path + " footer",
            );
            await r.dispose();
          }
        }),
      );
    }
    pass(
      paths.length +
        " routes and deep links returned HTTP 200 on direct and repeat requests with one server-rendered H1 and footer credit",
    );
  }
  if (!process.argv.includes("--journey"))
    for (const path of (production
      ? ["properties", "localities/wave-city", "contact"]
      : [
          "blog/what-does-a-1-25-crore-budget-cover",
          "blog/renting-in-aditya-world-city",
          "blog/" + posts[4].slug,
          "blog/" + posts[5].slug,
          "videos/" + videos[0].slug,
          "videos/" + videos[1].slug,
        ]
    ).filter((p) => paths.includes(p))) {
      await go(origin + "/" + path, { waitUntil: "domcontentloaded" });
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator("h1").waitFor();
    }
  const missing = await go(origin + "/missing-page");
  assert.equal(missing.status(), 404);
  pass("Friendly 404 returns HTTP 404");
  await go(origin + "/admin");
  assert.match(page.url(), /\/admin\/login/);
  pass("Anonymous dashboard redirects to login");
  if (production) {
    for (const p of [
      "/properties/courtyard-three",
      "/blog/" + posts[0].slug,
      "/videos/" + videos[0].slug,
    ])
      assert.equal((await go(origin + p)).status(), 404);
    await go(origin);
    await page.evaluate(() => document.fonts.ready);
    await page
      .getByRole("heading", { name: "Find your place in Ghaziabad." })
      .waitFor();
    await fs.writeFile(
      outdir + "/lab.json",
      JSON.stringify(
        await page.evaluate(() => ({
          ...window.__cjaMetrics,
          viewport: [innerWidth, innerHeight],
          ttfb: performance.getEntriesByType("navigation")[0].responseStart,
        })),
      ),
    );
    let body = await page.locator("body").innerText();
    for (const text of [
      "Courtyard Three",
      "500+ happy customers",
      "Serving Delhi NCR since",
      "Mr. Purushottam Roy",
    ])
      assert.ok(!body.includes(text), text);
    assert.equal(
      (
        await page.request.post(origin + "/api/admin/sandbox", {
          headers: { Origin: origin },
        })
      ).status(),
      403,
    );
    pass(
      "Production excludes preview properties, posts, videos, claims and sandbox login",
    );
  } else {
    if (!process.argv.includes("--journey"))
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [768, 1024],
        [1024, 768],
        [1440, 900],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        await go(origin, { waitUntil: "domcontentloaded" });
        await page.evaluate(() => document.fonts.ready);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "home overflow " + width,
        );
        const actions = await page.locator(".hero .actions").boundingBox();
        assert.ok(actions.width <= width && actions.x >= 0);
        await page.screenshot({
          caret: "initial",
          path: outdir + "/home-" + width + ".png",
        });
        await go(origin + "/properties");
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          "catalogue overflow " + width,
        );
        await page.screenshot({
          caret: "initial",
          path: outdir + "/properties-" + width + ".png",
        });
        pass("Rendered home and explorer " + width + "×" + height);
      }
    if (!process.argv.includes("--editor")) {
      await page.setViewportSize({ width: 390, height: 844 });
      await go(origin + "/properties");
      await page.waitForFunction(
        () => document.documentElement.dataset.cjaReady === "true",
      );
      await page.getByRole("button", { name: "Filters", exact: true }).click();
      await page.getByRole("dialog").waitFor();
      const sheet = page.getByRole("dialog");
      await sheet
        .getByLabel("Locality", { exact: true })
        .selectOption("Wave City");
      await sheet.getByLabel("BHK", { exact: true }).selectOption("3");
      await sheet.getByLabel("Maximum ₹", { exact: true }).fill("12500000");
      await sheet.getByRole("button", { name: "Show 1 properties" }).click();
      assert.equal(await page.locator(".property").count(), 1);
      await page
        .getByRole("button", { name: "Add to saved", exact: true })
        .click();
      await page.reload();
      assert.equal(
        await page
          .getByRole("button", { name: "Remove from saved" })
          .getAttribute("aria-pressed"),
        "true",
      );
      await go(origin + "/saved");
      await page
        .getByRole("heading", { name: "Courtyard Three", exact: true })
        .waitFor();
      assert.ok(
        (await page.locator("main").innerText()).includes("Courtyard Three"),
      );
      pass("Mobile Wave City / 3 BHK / ₹1.25 Cr search and saved persistence");
      await go(origin + "/compare?ids=CJ-01,CJ-02");
      await page
        .getByText(
          "₹4 lakh more buys 120 extra sq ft of carpet area. The smaller home is ready now.",
        )
        .waitFor();
      await go(origin + "/properties/courtyard-three");
      await page.getByRole("link", { name: "Estimate your EMI" }).click();
      await page.waitForURL("**/emi-calculator?listing=CJ-01");
      await ready();
      assert.equal(
        await page
          .getByRole("textbox", { name: "Purchase price (₹)", exact: true })
          .inputValue(),
        "12400000",
      );
      await page
        .getByRole("textbox", { name: "Down payment (₹)", exact: true })
        .fill("2400000");
      await page.getByText("₹1,00,00,000", { exact: true }).first().waitFor();
      const dl = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download CSV" }).click();
      const downloaded = await dl;
      const csv = await fs.readFile(await downloaded.path(), "utf8");
      assert.ok(csv.includes("Demo listing") && csv.includes('"240"'));
      pass("Shared comparison, EMI prefill and reconciled CSV export");
      await go(origin + "/book-a-visit?listing=CJ-01");
      await page.getByLabel("Your name").fill("Preview visitor");
      await page.getByLabel("Phone with country code").fill("+91 90000 00000");
      await page.getByLabel("Preferred date").fill("2030-01-03");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: "Try visit request" }).click();
      await page
        .getByText("Demonstration complete. No request was sent.")
        .waitFor();
      pass("Preview visit acknowledges no delivery");
      await go(origin + "/properties?q=empty-nonexistent");
      await page.getByText(/No matching properties/).waitFor();
      await go(origin + "/properties?intent=rent&sort=low&max=25000");
      assert.equal(await page.locator(".property").count(), 1);
      await page.getByRole("heading", { name: "The Garden Window" }).waitFor();
      await go(origin + "/area-converter");
      await page.getByText("125.42", { exact: true }).waitFor();
      pass("Empty, monthly rent and area converter");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await go(origin);
      assert.ok(await page.locator(".hero video").evaluate((v) => v.paused));
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      await go(origin + "/gallery");
      await page.locator(".photoGrid button").first().click();
      await page.getByRole("dialog").waitFor();
      await page.getByRole("button", { name: "Next image" }).click();
      await page.keyboard.press("Escape");
      await go(origin + "/reviews");
      await page.getByRole("button", { name: "Next review" }).click();
      await page.getByText("M Jha · 5/5", { exact: true }).waitFor();
      pass("Reduced motion, mobile menu, gallery and manual review navigation");
    }
    await go(origin + "/admin/login");
    await page.getByRole("button", { name: "Open local sandbox" }).click();
    await page.waitForURL("**/admin");
    const api = async (action, data) => {
      const res = await page.request.post(origin + "/api/admin/" + action, {
        data,
        headers: { Origin: origin },
      });
      assert.equal(res.status(), 200, action + " " + (await res.text()));
      return res.json();
    };
    await go(origin + "/admin/posts");
    await page
      .getByRole("button", { name: "Write article", exact: true })
      .click();
    const uiTitle = "Viewing notes " + Date.now(),
      uiSlug = uiTitle.toLowerCase().replaceAll(" ", "-");
    await page.getByLabel("Title", { exact: true }).fill(uiTitle);
    await page
      .getByLabel("Add cover photo")
      .setInputFiles("public/media/article-2.webp");
    await page.getByAltText("Selected cover").waitFor();
    await page.getByLabel("Category", { exact: true }).fill("Viewing");
    await page.getByLabel("Author", { exact: true }).fill("Local QA editor");
    await page
      .getByLabel("Introduction", { exact: true })
      .fill("Compare the light at two different times.");
    await page
      .getByRole("textbox", { name: "Article body" })
      .fill(
        "Record the window direction and the furniture dimensions before leaving the viewing.",
      );
    await page
      .getByText("Draft saved automatically.", { exact: true })
      .waitFor();
    assert.equal(
      (await page.request.get(origin + "/blog/" + uiSlug)).status(),
      404,
    );
    const privateImage = await page
      .getByAltText("Selected cover")
      .getAttribute("src");
    assert.equal((await fetch(origin + privateImage)).status, 404);
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await page
      .getByRole("button", { name: "Switch to mobile preview" })
      .click();
    await page.locator(".editorPreview.mobile").waitFor();
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await page.getByText("Saved · published", { exact: true }).waitFor();
    assert.equal((await fetch(origin + privateImage)).status, 200);
    assert.ok(
      (await (await fetch(origin + "/blog/" + uiSlug)).text()).includes(
        uiTitle,
      ),
    );
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Unpublish", exact: true }).click();
    await page.getByText("Saved · draft", { exact: true }).waitFor();
    assert.equal((await fetch(origin + "/blog/" + uiSlug)).status, 404);
    assert.equal((await fetch(origin + privateImage)).status, 404);
    pass(
      "Phone editor created an article, uploaded a cover, autosaved, previewed, published and unpublished it. Anonymous access to the orphaned draft image was removed.",
    );
    const id = crypto.randomUUID(),
      slug = "qa-" + id;
    const form = {
      id,
      title: "QA article " + id,
      slug,
      author: "QA editor",
      category: "QA",
      excerpt: "Test preview",
      body: "## Viewing notes\n\nCompare two viewing windows.",
      cover: "/media/article-1.webp",
      status: "draft",
      demo: true,
    };
    await api("save/posts", form);
    assert.equal(
      (await page.request.get(origin + "/blog/" + slug)).status(),
      404,
    );
    await api("save/posts", { ...form, status: "published" });
    assert.ok(
      (await (await page.request.get(origin)).text()).includes(form.title),
    );
    await go(origin + "/blog/" + slug);
    await page.getByRole("heading", { name: form.title }).waitFor();
    await api("save/posts", {
      ...form,
      slug: slug + "-changed",
      status: "published",
    });
    assert.ok(
      (await page.request.get(origin + "/blog/" + slug))
        .url()
        .endsWith("-changed"),
    );
    await api("save/posts", {
      ...form,
      slug: slug + "-changed",
      status: "archived",
    });
    assert.equal(
      (await page.request.get(origin + "/blog/" + slug)).status(),
      404,
    );
    pass(
      "Local CMS draft, publish, homepage update, slug redirect and archive removal",
    );
    const prop = {
      ...stock[0],
      id: "qa-" + id,
      slug: "qa-home-" + id,
      title: "QA property",
      status: "published",
    };
    await api("save/properties", prop);
    await api("save/properties", {
      ...prop,
      price: 15000000,
      availability: "sold",
    });
    await go(origin + "/properties/" + prop.slug);
    assert.ok((await page.locator("main").innerText()).includes("₹1.50 Cr"));
    assert.equal(
      await page
        .getByRole("link", { name: "Plan a similar-property visit" })
        .count(),
      0,
    );
    await api("save/properties", { ...prop, status: "archived" });
    await api("logout", {});
    assert.equal(
      (
        await page.request.post(origin + "/api/admin/save/posts", {
          data: form,
          headers: { Origin: origin },
        })
      ).status(),
      401,
    );
    pass("Local price and sold status, archive and logout access checks");
  }
  assert.deepEqual([...errors], [], "browser console or page exceptions");
  pass("No unexpected browser console or page errors");
} catch (err) {
  if (diagnosticPage) {
    await fs.writeFile(
      outdir + "/last-screen.txt",
      await diagnosticPage
        .locator("main")
        .innerText()
        .catch(() => ""),
    );
    await diagnosticPage
      .screenshot({ path: outdir + "/last-screen.png", caret: "initial" })
      .catch(() => {});
  }
  throw err;
} finally {
  await fs.writeFile(
    outdir + "/checks.json",
    JSON.stringify({ passed: result, errors: [...errors] }, null, 2),
  );
  await browser?.close();
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {}
  await file.close();
}
