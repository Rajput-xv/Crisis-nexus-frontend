import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Glyph } from "../../components/Dots";
import { AimMap } from "../../components/Map";
import { Field, INCIDENT_TYPES, Landing, Masthead, Problem } from "../../components/ui";
import { usePlace } from "../../context/place";
import { api, useSubmit } from "../../utils/api";
import { formatDistance, toLocalInput } from "../../utils/format";
import { direction, distanceKm } from "../../utils/geo";
import { describeIncident } from "../home/composeBulletin";
import "./incidents.css";

const URGENCY = [
  ["Low", "No one is in danger"],
  ["Medium", "It could get worse"],
  ["High", "People are in danger"],
];

function Preview({ draft: { type, otherType, urgency, date }, point }) {
  const { place } = usePlace();
  const title = type === "Others" ? otherType : type;
  const ready = title && urgency && point;

  return (
    <aside className="lcd preview">
      <h2>Public preview</h2>
      <p>
        {ready
          ? `${describeIncident(place, { title: type === "Others" ? "Incident" : type, urgency, address: "Approximate area", date: date || Date.now(), status: "pending", lat: +point.lat.toFixed(2), lng: +point.lng.toFixed(2) })}.`
          : "Choose what happened, how urgent it is and where."}
      </p>
    </aside>
  );
}

function ReportForm({ onSent }) {
  const { place, status, locate } = usePlace();
  const [type, setType] = useState("");
  const [aimed, setAimed] = useState(null);
  const [written, setWritten] = useState(null);
  const [draft, setDraft] = useState({});

  // The visitor's own place stands until they move the map, so a late answer from the browser can't undo their choice.
  const point = aimed ?? (place.isMine ? place : null);
  const cross = aimed
    ? `The cross marks the place, ${formatDistance(distanceKm(place, aimed))} ${direction(place, aimed)} of ${place.name ?? "you"}.`
    : "The cross marks where you are.";
  const address = written ?? ((!aimed && place.isMine && place.name) || "");

  const { submit, busy, error } = useSubmit(async ({ date, affected, ...report }) => {
    if (!point) throw new Error("Show where it is: use your location, or move the map until the cross is on the place.");
    const { lat, lng } = point;
    onSent(
      await api("/api/incidents", {
        method: "POST",
        body: { ...report, lat, lng, date: new Date(date).toISOString(), affected: Number(affected) },
      }),
    );
  });

  return (
    <>
      <Masthead title="Report an incident">
        <p>
          This tells people nearby. It doesn’t reach the police, fire service or ambulance: if someone is in danger, call{" "}
          <a href="tel:112">112</a> first.
        </p>
      </Masthead>

      <div className="page report-page">
        <form
          className="report"
          onSubmit={submit}
          onChange={({ currentTarget }) => setDraft(Object.fromEntries(new FormData(currentTarget)))}
        >
          <fieldset className="choices">
            <legend>What happened?</legend>
            {INCIDENT_TYPES.map((name) => (
              <label key={name}>
                <input type="radio" name="type" value={name} required onChange={() => setType(name)} />
                <Glyph name={name} />
                {name === "Others" ? "Other" : name}
              </label>
            ))}
          </fieldset>
          {type === "Others" && <Field label="Name it in a few words" name="otherType" maxLength="60" required />}

          <fieldset className="choices urgencies">
            <legend>How urgent is it?</legend>
            {URGENCY.map(([level, meaning]) => (
              <label key={level}>
                <input type="radio" name="urgency" value={level} required />
                <strong>{level}</strong>
                {meaning}
              </label>
            ))}
          </fieldset>

          <fieldset className="where">
            <legend>Where is it?</legend>
            <div className="where-from">
              <button type="button" className="key plain" onClick={async () => (await locate()) && setAimed(null)}>
                <Glyph name="locate" />
                Use my location
              </button>
              <p role="status">{status || (point ? cross : "Or move the map until the cross is on the place.")}</p>
            </div>
            <AimMap start={place} point={point} onPoint={setAimed} />
            <Field
              label="Describe the place"
              hint="Street, landmark or village"
              name="address"
              maxLength="200"
              required
              value={address}
              onChange={(event) => setWritten(event.target.value)}
            />
          </fieldset>

          <fieldset className="details">
            <legend>What can you see?</legend>
            <Field label="Description">
              <textarea name="description" rows="5" maxLength="2000" required />
            </Field>
            <div className="pair">
              <Field
                label="When did it happen?"
                type="datetime-local"
                name="date"
                min={toLocalInput(Date.now() - 6 * 3600_000)}
                max={toLocalInput()}
                defaultValue={toLocalInput()}
                required
              />
              <Field
                label="People affected"
                hint="A rough number is fine"
                type="number"
                name="affected"
                min="0"
                max="10000000"
                inputMode="numeric"
                required
              />
            </div>
          </fieldset>

          <p>
            Report only the last six hours. Your precise pin and original text go to the review team. An approximate pin, type,
            urgency and time appear publicly. Leave out names, phone numbers and private details.{" "}
            <Link to="/privacy">Privacy</Link>
          </p>
          <Problem>{error}</Problem>
          <button className="key big" aria-disabled={busy}>
            {busy ? "Sending…" : "Send report"}
          </button>
        </form>
        <Preview draft={draft} point={point} />
      </div>
    </>
  );
}

export default function Report() {
  const [sent, setSent] = useState(null);

  useEffect(() => {
    if (sent) window.scrollTo(0, 0);
  }, [sent]);

  if (!sent) return <ReportForm onSent={setSent} />;

  return (
    <Landing>
      <Masthead title="Report received">
        <p>
          Your approximate pin is marked “Unconfirmed” until review or expiry. If someone is in danger, call{" "}
          <a href="tel:112">112</a>.
        </p>
        <div className="keys">
          <Link className="key dark" to={`/incidents?id=${sent.id}`}>
            See it on the map
          </Link>
          <button className="key plain" onClick={() => setSent(null)}>
            Report another
          </button>
        </div>
      </Masthead>
    </Landing>
  );
}
