import { Link, Navigate } from "react-router";
import { dotPath } from "../../components/Dots";
import { Load, Masthead } from "../../components/ui";
import { useSession } from "../../context/session";
import { useApi } from "../../utils/api";
import { formatMoney, formatNumber, plural } from "../../utils/format";
import { EventItem } from "../events/Events";
import "./account.css";

const COLUMNS = 20;

function Points({ points, level, pointsPerLevel }) {
  const dots = Array.from({ length: pointsPerLevel }, (_, i) => [i % COLUMNS, Math.floor(i / COLUMNS)]);
  const earned = points % pointsPerLevel;

  return (
    <div className="lcd points">
      <p>
        <strong>Level {level}</strong>
        {plural(points, "point")} so far, {pointsPerLevel - earned} to level {level + 1}
      </p>
      <svg className="dots" viewBox={`0 0 ${COLUMNS * 10} ${(pointsPerLevel / COLUMNS) * 10}`} aria-hidden="true">
        <path className="unlit" d={dotPath(dots.slice(earned))} />
        <path d={dotPath(dots.slice(0, earned))} />
      </svg>
    </div>
  );
}

export default function Dashboard() {
  const { user, signedIn, signOut, request } = useSession();
  const summary = useApi(signedIn ? "/api/users/me/summary" : null, request);

  if (!signedIn) return <Navigate to="/login" state={{ from: "/dashboard" }} replace />;

  return (
    <>
      <Masthead title={user ? `Hello, ${user.username}` : "Hello"}>
        {user && (
          <p>
            {user.email}, {user.role}
          </p>
        )}
        <button className="key plain" onClick={signOut}>
          Sign out
        </button>
      </Masthead>

      <div className="page">
        <Load from={summary}>
          {({ itemsGiven, pledges, events, offers, ...score }) => (
            <>
              <div className="dash">
                <Points {...score} />
                <dl className="tally">
                  <div>
                    <dt>Supplies given</dt>
                    <dd>{formatNumber(itemsGiven)}</dd>
                  </div>
                  <div>
                    <dt>Money pledged</dt>
                    <dd>{pledges?.map(({ currency, total }) => formatMoney(total, currency)).join(" + ") || "Nothing yet"}</dd>
                  </div>
                  <div>
                    <dt>Events joined</dt>
                    <dd>{events?.length ?? 0}</dd>
                  </div>
                </dl>
              </div>

              {offers?.length > 0 && (
                <section>
                  <h2>Recent supply offers</h2>
                  <ul className="rows">
                    {offers.map((offer) => (
                      <li key={offer._id}>
                        {offer.item} · {formatNumber(offer.quantity)} · {offer.status} {offer.centre}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <h2>Your events</h2>
              {events?.length ? (
                <ul className="rows">
                  {events.map((event) => (
                    <EventItem key={event.id} event={event} />
                  ))}
                </ul>
              ) : (
                <p className="blank">You haven’t joined an event yet.</p>
              )}
              <div className="keys">
                <Link className="key" to="/events">
                  Find an event
                </Link>
                <Link className="key plain" to="/resources">
                  Give supplies
                </Link>
                <Link className="key plain" to="/report">
                  Report an incident
                </Link>
              </div>
            </>
          )}
        </Load>
      </div>
    </>
  );
}
