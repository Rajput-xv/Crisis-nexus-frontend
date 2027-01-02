import { useState } from "react";
import { Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import Dial from "../../components/Dial";
import { Brand, Main } from "../../components/Layout";
import { Field, Load, Problem } from "../../components/ui";
import { EXPIRED, useToken } from "../../context/session";
import { api, useApi, useSubmit } from "../../utils/api";
import "./admin.css";

const STATIONS = [
  { to: "/admin/dashboard", name: "Overview", glyph: "radio" },
  { to: "/admin/incidents", name: "Incidents", glyph: "warning" },
  { to: "/admin/events", name: "Events", glyph: "calendar" },
  { to: "/admin/resources", name: "Supplies", glyph: "box" },
  { to: "/admin/users", name: "People", glyph: "person" },
];

function SignIn({ expired, onToken }) {
  const { submit, busy, error } = useSubmit(async (body) => {
    const { token } = await api("/api/admin/login", { method: "POST", body });
    onToken(token);
  });

  return (
    <form className="admin-sign-in" onSubmit={submit}>
      <h1>Team sign-in</h1>
      <p>Team members use their registered email and password. Access is assigned by the super admin.</p>
      <Field label="Username or email" name="username" autoComplete="username" autoCapitalize="none" required />
      <Field label="Password" type="password" name="password" autoComplete="current-password" required />
      <Problem>{error ?? (expired && EXPIRED)}</Problem>
      <button className="key big" aria-disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export default function Admin() {
  const { token, expired, save, request } = useToken("adminToken");
  const profile = useApi(token ? "/api/admin/me" : null, request);
  const team = profile.data;
  const stations = STATIONS.filter(({ to }) => to.endsWith("/dashboard") || team?.access[to.split("/").pop()]);
  const pathname = useLocation().pathname.replace(/\/$/, "").toLowerCase();
  const [news, setNews] = useState({});
  const say = (text) => setNews({ text, at: Date.now() });
  const screen = token ? STATIONS.find(({ to }) => pathname.startsWith(to))?.name : "Sign in";

  return (
    <div className="admin">
      <title>{[screen, "Team", "Crisis Nexus"].filter(Boolean).join(" · ")}</title>
      <header className="top">
        <Brand />
        {token && (
          <>
            <Dial label="Team" stations={stations} />
            <button className="key plain" onClick={() => save(null)}>
              Sign out
            </button>
          </>
        )}
      </header>
      <Main className="page">
        {token ? (
          <Load from={profile}>
            {() =>
              stations.some(({ to }) => to === pathname) ? (
                <Outlet context={{ request, say, team, canWrite: (area) => team.access[area] === "write" }} />
              ) : (
                <Navigate to="/admin/dashboard" replace />
              )
            }
          </Load>
        ) : (
          <SignIn expired={expired} onToken={save} />
        )}
        {/* A new key makes screen readers repeat the same news. */}
        <p className="sr" role="status">
          <span key={news.at}>{news.text}</span>
        </p>
      </Main>
      <ScrollRestoration />
    </div>
  );
}
