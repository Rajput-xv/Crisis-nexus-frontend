import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import Map from "../../components/Map";
import { INCIDENT_TYPES, Load, Masthead, isOpen } from "../../components/ui";
import { usePlace } from "../../context/place";
import { api, useApi, useSubmit } from "../../utils/api";
import { formatDateTime, formatTime, plural } from "../../utils/format";
import { byDistance } from "../../utils/geo";
import IncidentLine from "./IncidentLine";

function Flag({ id }) {
  const [sent, setSent] = useState(false);
  const { submit, busy, error } = useSubmit(async () => {
    await api(`/api/incidents/${id}/flag`, { method: "POST" });
    setSent(true);
  });
  return sent ? (
    <p role="status">Flagged for team review.</p>
  ) : (
    <form onSubmit={submit}>
      <button className="link" disabled={busy}>
        Flag inaccurate or sensitive information
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export default function Incidents() {
  const { place, status, locate } = usePlace();
  const [local, setLocal] = useState(true);
  const [page, setPage] = useState(1);
  const [params, setParams] = useSearchParams();
  const [type, setType] = useState("");
  const [withClosed, setWithClosed] = useState(false);
  const [newestFirst, setNewestFirst] = useState(false);
  const chosen = params.get("id");
  const [linked] = useState(chosen);
  const query = new URLSearchParams({ page });
  if (local) {
    query.set("lat", place.lat.toFixed(1));
    query.set("lng", place.lng.toFixed(1));
  }
  if (linked && chosen === linked) query.set("id", linked);
  const feed = useApi(`/api/incidents?${query}`);
  const incidents = { ...feed, data: feed.data?.items };

  const shown = useMemo(() => {
    const isWanted = (incident) => {
      if (incident.id === chosen) return true;
      if (!withClosed && !isOpen(incident)) return false;
      return !type || incident.type === type;
    };
    const closest = byDistance(place, incidents.data?.filter(isWanted));
    return newestFirst ? closest.sort((a, b) => new Date(b.date) - new Date(a.date)) : closest;
  }, [place, incidents.data, withClosed, newestFirst, type, chosen]);

  // The map opens on what is around the visitor, not on the whole country.
  const nearest = Math.min(...shown.map(({ distance }) => distance));
  const around = shown.filter(({ distance }) => distance <= Math.max(50, nearest * 2));

  // A filter closes the open incident, or it would stay in a list it doesn't belong to.
  function filter(name) {
    setType(name);
    setParams({}, { replace: true, preventScrollReset: true });
  }

  const choose = (id) => setParams(id === chosen ? {} : { id }, { replace: true, preventScrollReset: true });

  useEffect(() => {
    document.getElementById(chosen)?.scrollIntoView({ block: "nearest" });
  }, [chosen, incidents.data]);

  return (
    <>
      <Masthead
        title="Incidents"
        readout={{ value: incidents.data?.filter(isOpen).length ?? "-", label: "open on this page" }}
      />

      <div className="split">
        <section className="split-list" aria-label="List of incidents">
          <div>
            <label className="check">
              <input
                type="checkbox"
                checked={local}
                onChange={(e) => {
                  setLocal(e.target.checked);
                  setPage(1);
                  setParams({});
                }}
              />
              Around {place.name ?? "your location"} only
            </label>
            <p>Pins are approximate. Reports may be incomplete.</p>
            {feed.loadedAt && (
              <p>
                Checked at {formatTime(feed.loadedAt)} ·{" "}
                <button className="link" onClick={feed.reload}>
                  Refresh
                </button>
              </p>
            )}
          </div>
          <div className="filters">
            <fieldset className="choices small">
              <legend className="sr">Show</legend>
              {["", ...INCIDENT_TYPES].map((name) => (
                <label key={name}>
                  <input type="radio" name="type" checked={type === name} onChange={() => filter(name)} />
                  {name === "Others" ? "Other" : name || "All"}
                </label>
              ))}
            </fieldset>
            <label className="check">
              <input type="checkbox" checked={withClosed} onChange={(event) => setWithClosed(event.target.checked)} />
              Show closed
            </label>
            <label className="check">
              <input type="checkbox" checked={newestFirst} onChange={(event) => setNewestFirst(event.target.checked)} />
              Newest first
            </label>
          </div>
          <p className="from" role="status">
            {status ||
              `${plural(shown.length, "incident")}, ${newestFirst ? "newest" : `closest to ${place.name ?? "you"}`} first.`}{" "}
            {!place.isMine && (
              <button
                className="link"
                onClick={() => {
                  setPage(1);
                  locate();
                }}
              >
                Use my location
              </button>
            )}
          </p>

          <Load from={incidents}>
            {() =>
              shown.length ? (
                <ul className="rows">
                  {shown.map((incident) => {
                    const open = incident.id === chosen;
                    return (
                      <li key={incident.id} id={incident.id}>
                        <button className="incident" aria-expanded={open} onClick={() => choose(incident.id)}>
                          <IncidentLine incident={incident} />
                        </button>
                        {open && (
                          <div className="incident-more">
                            <p>{incident.description}</p>
                            <p>
                              {incident.affected != null && `${plural(incident.affected, "person", "people")} affected. `}
                              Happened on {formatDateTime(incident.date)}.
                            </p>
                            <Flag id={incident.id} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="blank">No matching reports on this page. Try another type or expand the area.</p>
              )
            }
          </Load>
          {chosen && feed.data && !shown.some(({ id }) => id === chosen) && (
            <p role="status">This report has expired or is unavailable.</p>
          )}
          {(page > 1 || feed.data?.hasMore) && (
            <div className="keys">
              <button
                className="key plain"
                disabled={page === 1}
                onClick={() => {
                  setParams({});
                  setPage(page - 1);
                }}
              >
                Previous
              </button>
              Page {page}
              <button
                className="key plain"
                disabled={!feed.data?.hasMore}
                onClick={() => {
                  setParams({});
                  setPage(page + 1);
                }}
              >
                Next
              </button>
            </div>
          )}
        </section>

        <div className="split-map">
          {(incidents.data || incidents.error) && (
            <Map
              spots={shown.map(({ id, lat, lng, type, title, address, urgency, status }) => ({
                id,
                lat,
                lng,
                glyph: type,
                name: `${title}, ${address}`,
                tone: isOpen({ status }) ? urgency : "faded",
              }))}
              frame={around}
              selected={chosen}
              onSelect={choose}
              start={place}
              me={place.isMine ? place : null}
            />
          )}
        </div>
      </div>
    </>
  );
}
