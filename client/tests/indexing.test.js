import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { build } from "vite";
import { PAGES, SITE } from "../src/pages.js";

test("production pages and crawl directives agree", async (t) => {
  const outDir = await mkdtemp(join(tmpdir(), "crisis-nexus-test-"));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  await build({ logLevel: "error", build: { outDir, emptyOutDir: false } });
  const read = (name) => readFile(join(outDir, name), "utf8");
  const sitemap = await read("sitemap.xml");
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]);
  assert.deepEqual(urls.sort(), Object.keys(PAGES).map((path) => SITE + path).sort());
  assert.ok((await read("robots.txt")).includes(`Allow: /\n\nSitemap: ${SITE}/sitemap.xml`));

  const home = await read("index.html");
  for (const [path, page] of Object.entries(PAGES)) {
    const html = path === "/" ? home : await read(path.slice(1) + ".html");
    const head = html.split("</head>")[0];
    assert.doesNotMatch(head, /noindex/i);
    assert.equal(head.match(/rel="canonical"/g)?.length, 1, path);
    assert.ok(head.includes(`rel="canonical" href="${SITE}${path}"`), path);
    assert.ok(head.includes(`<title>${page.title}</title>`), path);
    assert.ok(head.includes(`name="description" content="${page.description}"`), path);
    assert.ok(html.includes(`<h1>${page.heading}</h1>`), path);
    if (path !== "/") assert.ok(home.includes(`href="${path}"`), path);
  }
  for (const name of ["app.html", "404.html"]) {
    const html = await read(name);
    assert.match(html, /name="robots" content="noindex"/);
    assert.doesNotMatch(html, /rel="canonical"/);
  }
});
