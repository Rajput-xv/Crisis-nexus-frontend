import { useRef, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import { Glyph } from "../../components/Dots";
import { Lamp, Load, Problem, STATUS, Urgency } from "../../components/ui";
import { useApi, useSubmit } from "../../utils/api";
import { formatDateTime, plural } from "../../utils/format";

function Review({ incident, onSaved }) {
  const { request } = useOutletContext();
  const { id, type, title, status, urgency, date, address, lat, lng, description, affected } = incident;
  const [picked, setPicked] = useState(null);
  const choice = picked ?? status;

  const { submit, busy, error } = useSubmit(async (body, form) => {
    onSaved(await request(`/api/admin/incidents/${id}/status`, { method: "PUT", body }));
    setPicked(null);
    form.querySelector("select").focus();
  });

  return (
    <li>
      <Glyph name={type} />
      <div>
        <h3>{title}</h3>
        <p>
          <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noreferrer">
            {address}
          </a>
          , {formatDateTime(date)}
        </p>
        <p>{description}</p>
        <p className="meta">
          <Lamp status={status} />
          <Urgency level={urgency} />
          {plural(affected, "person", "people")} affected
        </p>
      </div>
      <form className="review-actions" onSubmit={submit}>
        <select aria-label={`Status of ${title}, ${address}`} value={choice} onChange={(event) => setPicked(event.target.value)}>
          {Object.entries(STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {(choice !== status || status === "pending") && (
          <button className="key" name="status" value={choice === status ? "active" : choice} aria-disabled={busy}>
            {choice === status ? "Confirm" : "Save"}
            <span className="sr">
              {" "}
              {title}, {address}
            </span>
          </button>
        )}
      </form>
      <Problem>{error}</Problem>
    </li>
  );
}

// A saved report stays in its place, so the next one doesn't slide under the pointer.
export function Reviews({ from: { data, update }, onSaved }) {
  function swap(saved) {
    update((page) => ({ ...page, incidents: page.incidents.map((incident) => (incident.id === saved.id ? saved : incident)) }));
    onSaved?.();
  }

  return (
    <ul className="rows reviews">
      {data.incidents.map((incident) => (
        <Review key={incident.id} incident={incident} onSaved={swap} />
      ))}
    </ul>
  );
}

export default function AdminIncidents() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const incidents = useApi(`/api/admin/incidents?${params}`, useOutletContext().request);
  const heading = useRef();

  function turnTo(page) {
    setParams({ status, page });
    heading.current.focus();
  }

  return (
    <>
      <h1>Incidents</h1>
      <fieldset className="choices small">
        <legend className="sr">Show</legend>
        {[["", "All"], ...Object.entries(STATUS)].map(([value, label]) => (
          <label key={label}>
            <input type="radio" name="status" checked={status === value} onChange={() => setParams(value && { status: value })} />
            {label}
          </label>
        ))}
      </fieldset>

      <h2 className="sr" ref={heading} tabIndex={-1}>
        Reports
      </h2>
      <p className="from" role="status">
        {incidents.data && `${plural(incidents.data.total, "incident")}, latest first.`}
      </p>
      <Load from={incidents}>
        {({ page, totalPages }) => (
          <>
            <Reviews from={incidents} />
            {totalPages > 1 && (
              <nav className="pager" aria-label="Pages">
                <button className="key plain" disabled={page <= 1} onClick={() => turnTo(page - 1)}>
                  Newer
                </button>
                Page {page} of {totalPages}
                <button className="key plain" disabled={page >= totalPages} onClick={() => turnTo(page + 1)}>
                  Older
                </button>
              </nav>
            )}
          </>
        )}
      </Load>
    </>
  );
}
