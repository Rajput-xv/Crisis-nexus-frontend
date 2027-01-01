import { useEffect, useRef } from "react";
import { Link, Outlet, ScrollRestoration, useLocation } from "react-router";
import { useSession } from "../context/session";
import Dial from "./Dial";
import { Dots, Glyph } from "./Dots";

const STATIONS = [
  { to: "/", name: "Home", glyph: "radio" },
  { to: "/incidents", also: "/report", name: "Incidents", glyph: "warning" },
  { to: "/hospitals", name: "Hospitals", glyph: "hospital" },
  { to: "/resources", name: "Supplies", glyph: "box" },
  { to: "/events", name: "Events", glyph: "calendar" },
];

const LOGO_RINGS = [
  [18, 8],
  [30, 14],
];

export const Brand = () => (
  <Link className="brand" to="/">
    <svg viewBox="0 0 70 70" aria-hidden="true">
      <circle cx="35" cy="35" r="8" />
      {LOGO_RINGS.flatMap(([radius, count]) =>
        Array.from({ length: count }, (_, i) => {
          const angle = (i / count) * 2 * Math.PI;
          return <circle key={`${radius}-${i}`} cx={35 + radius * Math.sin(angle)} cy={35 - radius * Math.cos(angle)} r="4.4" />;
        }),
      )}
    </svg>
    <span>Crisis Nexus</span>
  </Link>
);

// Screen readers only notice a new page when the focus moves to it.
export function Main({ className, children }) {
  const { pathname, search } = useLocation();
  const main = useRef();
  const shown = useRef({ pathname, search });

  useEffect(() => {
    const last = shown.current;
    shown.current = { pathname, search };
    if (last.pathname !== pathname) main.current.focus({ preventScroll: true });
    // An iPhone shares the canonical address instead of the one in the bar, so it has to keep up.
    if (last.pathname !== pathname || last.search !== search) {
      document.querySelector("link[rel=canonical]")?.setAttribute("href", window.location.href);
    }
  }, [pathname, search]);

  return (
    <main id="main" className={className} ref={main} tabIndex={-1}>
      {children}
    </main>
  );
}

export default function Layout() {
  const { signedIn, user } = useSession();

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="top">
        <Brand />
        <Dial label="Main" stations={STATIONS} />
        <div className="top-actions">
          <Link className="account" to={signedIn ? "/dashboard" : "/login"}>
            <Glyph name="person" />
            <span>{signedIn ? (user?.username ?? "Dashboard") : "Sign in"}</span>
          </Link>
          <Link className="key dark" to="/report">
            <span>
              Report<span className="wide-only"> an incident</span>
            </span>
          </Link>
        </div>
      </header>

      <Main>
        <Outlet />
      </Main>

      <footer className="foot">
        <div className="foot-words" aria-hidden="true">
          <Dots text="Crisis Nexus" label="" />
        </div>
        <p>
          Reports here don’t reach the emergency services. In India, call <a href="tel:112">112</a>.
        </p>
        <p>Weather from OpenWeather, hospitals from Google Maps, map © OpenStreetMap contributors.</p>
        <Link to="/admin/dashboard">Team sign-in</Link>
      </footer>
      <ScrollRestoration />
    </>
  );
}
