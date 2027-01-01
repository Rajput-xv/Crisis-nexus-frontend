import { readFile, writeFile } from "node:fs/promises";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { HELPLINES, PAGES, QUESTIONS, SITE } from "./src/pages.js";

const FIRST_FONTS = /(anybody-latin-standard|next-latin-wght)-normal/;

const head = (path, { title, description }) => `<title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${SITE}${path}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${SITE}${path}" />`;

const siteName = `<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Crisis Nexus",
  url: `${SITE}/`,
  description: PAGES["/"].description,
  inLanguage: "en-IN",
})}</script>`;

const numbers = HELPLINES.map(
  ({ number, name, tel = number }) => `<li><a class="key plain" href="tel:${tel}">${number} ${name}</a></li>`,
).join("");

const questions = QUESTIONS.map(({ question, answer }) => `<div><h3>${question}</h3><p>${answer}</p></div>`).join("");

const links = (here) =>
  Object.entries(PAGES)
    .filter(([path]) => path !== here)
    .map(([path, { heading, description }]) => `<p><a href="${path}">${path === "/" ? "Home" : heading}</a>: ${description}</p>`)
    .join("");

// The same elements in the same places as the app draws them, so nothing moves when it takes over.
function body(path, { heading, text, description }) {
  const top = '<header class="top"><a class="sr" href="/">Crisis Nexus</a></header>';
  const pitch = `<div><h1>${heading}</h1><p>${text.replace("112", '<a href="tel:112">112</a>')}</p></div>`;
  if (path !== "/") {
    return `${top}<main><header class="masthead">${pitch}</header><div class="page"><p>${description}</p>${links(path)}</div></main>`;
  }
  return `${top}<main><section class="hero">${pitch.replace("<div>", '<div class="pitch">')}
    <section class="lcd bulletin"><div class="bulletin-clock"></div><p class="bulletin-text">Loading the news around you…</p><button class="key bulletin-key" disabled>Play bulletin</button></section>
    <ul class="presets">${numbers}</ul><div class="disc"></div></section><section class="answers"><h2>Good to know</h2>${questions}</section><div class="page">${links(path)}</div></main>`;
}

const tag = (rel, href, rest = "") => `<link rel="${rel}" href="${href}"${rest} crossorigin />`;

// Link previews and most AI crawlers never run the app, so every public page is also written as plain HTML.
function pagesAsHtml() {
  let api;
  return {
    name: "pages-as-html",
    apply: "build",
    configResolved({ env }) {
      api = env.REACT_APP_API_URL ?? "";
    },
    async writeBundle({ dir }, bundle) {
      const files = Object.values(bundle);
      const fonts = files
        .filter(({ fileName }) => FIRST_FONTS.test(fileName))
        .map(({ fileName }) => tag("preload", `/${fileName}`, ' as="font" type="font/woff2"'));
      const write = (name, text) => writeFile(`${dir}/${name}`, text);

      // The styles are small enough to arrive with the page, which saves a round trip before the first paint.
      const page = (await readFile(`${dir}/index.html`, "utf8")).replace(
        /<link rel="stylesheet" crossorigin href="\/(.+?)">/g,
        (_, name) => `<style>${bundle[name].source}</style>`,
      );
      const fill = (tags, content) =>
        page.replace("<title>Crisis Nexus</title>", tags.filter(Boolean).join("\n    ")).replace("<!-- page -->", () => content);

      const publicPage = ([path, details]) => {
        const code = files.find(({ isDynamicEntry, name }) => isDynamicEntry && name === details.chunk);
        const scripts = code ? [code.fileName, ...code.imports] : [];
        const tags = [
          head(path, details),
          path === "/" && siteName,
          ...fonts,
          ...scripts.map((name) => tag("modulepreload", `/${name}`)),
          scripts.some((name) => name.includes("/Map-")) && '<link rel="preconnect" href="https://tile.openstreetmap.org" />',
          details.data ? tag("preload", api + details.data, ' as="fetch"') : api && tag("preconnect", api),
        ];
        return write(`${path.slice(1) || "index"}.html`, fill(tags, body(path, details)));
      };
      const hidden = fill(
        ["<title>Crisis Nexus</title>", '<meta name="robots" content="noindex" />', ...fonts],
        '<p class="blank">Loading…</p>',
      );
      const places = Object.keys(PAGES).map((path) => `  <url><loc>${SITE}${path}</loc></url>`);

      await Promise.all([
        ...Object.entries(PAGES).map(publicPage),
        write("app.html", hidden),
        write("404.html", hidden),
        write(
          "sitemap.xml",
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${places.join("\n")}\n</urlset>\n`,
        ),
        write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`),
      ]);
    },
  };
}

export default defineConfig({
  plugins: [react(), pagesAsHtml()],
  envPrefix: "REACT_APP_API_",
  server: { port: 3000 },
});
