import "@fontsource-variable/anybody/standard.css";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App, { router } from "./App";

// The plain HTML page stays on the screen until the first route has loaded and can replace it.
function start({ initialized }) {
  if (!initialized) return;
  stop();
  // React takes ownership of titles and page-specific tags on the first render.
  document.head.querySelectorAll("title, [data-page-meta]").forEach((tag) => tag.remove());
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
const stop = router.subscribe(start);
start(router.state);
