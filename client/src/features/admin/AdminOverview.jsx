import { Link, useOutletContext } from "react-router";
import { Dots } from "../../components/Dots";
import { Load } from "../../components/ui";
import { useApi } from "../../utils/api";
import { formatNumber } from "../../utils/format";
import { Reviews } from "./AdminIncidents";

export default function AdminOverview() {
  const { request, team } = useOutletContext();
  const overview = useApi("/api/admin/overview", request);
  const waiting = useApi(team.access.incidents ? "/api/admin/incidents?status=pending" : null, request);

  return (
    <>
      <h1>Overview</h1>
      <p>
        {team.username} · {team.role === "super_admin" ? "Super admin" : "Admin"}
      </p>
      <Load from={overview}>
        {({ incidents, upcomingEvents, resources, pledges, users }) => (
          <ul className="lcd counts">
            {[
              [incidents?.pending, "reports to check", "/admin/incidents?status=pending"],
              [incidents?.active, "marked active", "/admin/incidents?status=active"],
              [upcomingEvents, "upcoming events", "/admin/events"],
              [resources, "kinds of supplies", "/admin/resources"],
              [pledges, "pledges", "/admin/users"],
              [users, users === 1 ? "person" : "people", "/admin/users"],
            ]
              .filter(([, , to]) => team.access[to.split("/")[2].split("?")[0]])
              .map(([count, label, to]) => (
                <li key={label}>
                  <Link to={to}>
                    <Dots text={formatNumber(count)} />
                    {label}
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </Load>

      {team.access.incidents && (
        <>
          <h2>Awaiting review</h2>
          <Load from={waiting}>
            {({ incidents, total }) =>
              total ? (
                <>
                  <Reviews from={waiting} onSaved={overview.reload} />
                  {total > incidents.length && <Link to="/admin/incidents?status=pending">See all {formatNumber(total)}</Link>}
                </>
              ) : (
                <p className="blank">No pending reports.</p>
              )
            }
          </Load>
        </>
      )}
    </>
  );
}
