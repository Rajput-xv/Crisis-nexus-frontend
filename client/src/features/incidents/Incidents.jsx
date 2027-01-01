import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import Map from "../../components/Map";
import { INCIDENT_TYPES, Load, Masthead, isOpen } from "../../components/ui";
import { usePlace } from "../../context/place";
import { useApi } from "../../utils/api";
import { formatDateTime, plural } from "../../utils/format";
import { byDistance } from "../../utils/geo";
import IncidentLine from "./IncidentLine";

export default function Incidents() {
  const { place, status, locate } = usePlace();
  const incidents = useApi("/api/incidents");
  const [params, setParams] = useSearchParams();
  const [type, setType] = useState("");
  const [withClosed, setWithClosed] = useState(false);
  const [newestFirst, setNewestFirst] = useState(false);
  const chosen = params.get("id");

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
      <Masthead title="Incidents" readout={{ value: incidents.data?.filter(isOpen).length ?? "-", label: "open now" }} />

      <div className="split">
        <section className="split-list" aria-label="List of incidents">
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
              <button className="link" onClick={locate}>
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
                              {plural(incident.affected, "person", "people")} affected. Happened on{" "}
                              {formatDateTime(incident.date)}.
                            </p>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="blank">Nothing here. Try another type, or show closed incidents too.</p>
              )
            }
          </Load>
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
