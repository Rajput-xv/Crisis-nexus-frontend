import { Link, useOutletContext } from "react-router";
import { Dots } from "../../components/Dots";
import { Load } from "../../components/ui";
import { useApi } from "../../utils/api";
import { formatNumber } from "../../utils/format";
import { Reviews } from "./AdminIncidents";

export default function AdminOverview() {
  const { request } = useOutletContext();
  const overview = useApi("/api/admin/overview", request);
  const waiting = useApi("/api/admin/incidents?status=pending", request);

  return (
    <>
      <h1>Overview</h1>
      <Load from={overview}>
        {({ incidents, upcomingEvents, resources, pledges, users }) => (
          <ul className="lcd counts">
            {[
              [incidents?.pending, "reports to check", "/admin/incidents?status=pending"],
              [incidents?.active, "active incidents", "/admin/incidents?status=active"],
              [upcomingEvents, "upcoming events", "/admin/events"],
              [resources, "kinds of supplies", "/admin/resources"],
              [pledges, "pledges", "/admin/users"],
              [users, "people", "/admin/users"],
            ].map(([count, label, to]) => (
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

      <h2>Waiting for a check</h2>
      <Load from={waiting}>
        {({ incidents, total }) =>
          total ? (
            <>
              <Reviews from={waiting} onSaved={overview.reload} />
              {total > incidents.length && <Link to="/admin/incidents?status=pending">See all {formatNumber(total)}</Link>}
            </>
          ) : (
            <p className="blank">Every report has been checked.</p>
          )
        }
      </Load>
    </>
  );
}
