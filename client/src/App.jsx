import { Link, Navigate, Outlet, createBrowserRouter, useLocation, useRouteError } from "react-router";
import { PAGES } from "./pages";
import { PageMeta } from "./PageMeta";
import { RouterProvider } from "react-router/dom";
import Layout from "./components/Layout";
import { Masthead } from "./components/ui";
import { PlaceProvider } from "./context/place";
import { SessionProvider } from "./context/session";
import Home from "./features/home/Home";

const page = (load, name = "default") => ({ Component: async () => (await load())[name] });
const auth = () => import("./features/account/Auth");

const Missing = () => (
  <Masthead title="This page doesn’t exist">
    <p>The address may have changed.</p>
    <Link className="key dark" to="/">
      Go to the home page
    </Link>
  </Masthead>
);

function Broken() {
  console.error(useRouteError());
  return (
    <Masthead title="This page didn’t load">
      <p>
        Check your connection and load it again. In an emergency, call <a href="tel:112">112</a>.
      </p>
      <button className="key dark" onClick={() => window.location.reload()}>
        Load again
      </button>
    </Masthead>
  );
}

function Site() {
  const { pathname } = useLocation();
  return (
    <>
      <PageMeta path={pathname} />
      <Outlet />
    </>
  );
}

function InfoPage() {
  const { heading, sections } = PAGES[useLocation().pathname.replace(/\/$/, "").toLowerCase()];
  return (
    <>
      <Masthead title={heading} />
      <div className="page about">
        {sections.map(({ heading, text, to, label }) => (
          <section key={to}>
            <h2>{heading}</h2>
            <p>{text}</p>
            {to.startsWith("https://") ? <a href={to}>{label}</a> : <Link to={to}>{label}</Link>}
          </section>
        ))}
      </div>
    </>
  );
}

const routes = [
  {
    element: <Layout />,
    children: [
      {
        errorElement: <Broken />,
        children: [
          { index: true, element: <Home /> },
          { path: "about", element: <InfoPage /> },
          { path: "privacy", element: <InfoPage /> },
          { path: "terms", element: <InfoPage /> },
          { path: "incidents", lazy: page(() => import("./features/incidents/Incidents")) },
          { path: "report", lazy: page(() => import("./features/incidents/Report")) },
          { path: "hospital", element: <Navigate to="/hospitals" replace /> },
          { path: "hospitals", lazy: page(() => import("./features/hospitals/Hospitals")) },
          { path: "resources", lazy: page(() => import("./features/resources/Resources")) },
          { path: "events", lazy: page(() => import("./features/events/Events")) },
          { path: "dashboard", lazy: page(() => import("./features/account/Dashboard")) },
          { path: "login", lazy: page(auth, "Login") },
          { path: "register", lazy: page(auth, "Register") },
          { path: "forgot-password", lazy: page(auth, "ResetPassword") },
          { path: "reset-password", element: <Navigate to="/forgot-password" replace /> },
          { path: "*", element: <Missing /> },
        ],
      },
    ],
  },
  {
    path: "admin",
    lazy: page(() => import("./features/admin/Admin")),
    errorElement: <Broken />,
    children: [
      { path: "dashboard", lazy: page(() => import("./features/admin/AdminOverview")) },
      { path: "incidents", lazy: page(() => import("./features/admin/AdminIncidents")) },
      { path: "events", lazy: page(() => import("./features/admin/AdminEvents")) },
      { path: "resources", lazy: page(() => import("./features/admin/AdminSupplies")) },
      { path: "users", lazy: page(() => import("./features/admin/AdminUsers")) },
      { path: "*", element: <Navigate to="/admin/dashboard" replace /> },
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
    ],
  },
];

export const router = createBrowserRouter([{ element: <Site />, children: routes }]);

export default function App() {
  return (
    <SessionProvider>
      <PlaceProvider>
        <RouterProvider router={router} />
      </PlaceProvider>
    </SessionProvider>
  );
}
