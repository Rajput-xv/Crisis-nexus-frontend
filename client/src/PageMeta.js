import { createElement as h, Fragment } from "react";
import { PAGES, SITE } from "./pages.js";

// Render the same tags at build time and after client-side navigation.
export function PageMeta({ path }) {
  const page = PAGES[path];
  const meta = (props) => h("meta", { ...props, "data-page-meta": "" });
  if (!page) return meta({ name: "robots", content: "noindex" });

  const url = SITE + path;
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Crisis Nexus",
    url,
    description: page.description,
    inLanguage: "en-IN",
  };
  return h(
    Fragment,
    null,
    meta({ name: "description", content: page.description }),
    h("link", { rel: "canonical", href: url, "data-page-meta": "" }),
    meta({ property: "og:title", content: page.title }),
    meta({ property: "og:description", content: page.description }),
    meta({ property: "og:url", content: url }),
    path === "/" && h("script", { type: "application/ld+json", "data-page-meta": "" }, JSON.stringify(website)),
  );
}
