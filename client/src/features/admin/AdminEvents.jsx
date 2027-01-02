import { useState } from "react";
import { useOutletContext } from "react-router";
import { AimMap } from "../../components/Map";
import { Field, Lamp, Load, Modal, Problem } from "../../components/ui";
import { usePlace } from "../../context/place";
import { useApi, useSubmit } from "../../utils/api";
import { formatNumber, plural, toLocalInput } from "../../utils/format";
import { EventItem } from "../events/Events";

const TYPES = ["training", "workshop", "drill", "seminar", "meeting"];

function EventForm({ event, onSaved, onClose }) {
  const { request } = useOutletContext();
  const { place } = usePlace();
  const [point, setPoint] = useState(event.lat == null ? null : { lat: event.lat, lng: event.lng });

  const { submit, busy, error } = useSubmit(async ({ date, capacity, ...details }, form) => {
    if (!point) throw new Error("Move the map until the cross is on the venue.");
    await request(event.id ? `/api/admin/events/${event.id}` : "/api/admin/events", {
      method: event.id ? "PUT" : "POST",
      body: { ...details, ...point, date: new Date(date).toISOString(), capacity: Number(capacity) },
    });
    form.closest("dialog").close();
    onSaved(`${details.title} is saved.`);
  });

  return (
    <Modal title={event.id ? "Edit event" : "New event"} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Title" name="title" defaultValue={event.title} maxLength="120" required />
        <div className="pair">
          <Field label="Type">
            <select name="type" defaultValue={event.type}>
              {TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </Field>
          <Field
            label="Seats"
            type="number"
            name="capacity"
            defaultValue={event.capacity}
            min={Math.max(1, event.registered ?? 0)}
            max="100000"
            inputMode="numeric"
            required
          />
        </div>
        <Field
          label="Date and time"
          type="datetime-local"
          name="date"
          defaultValue={event.date && toLocalInput(event.date)}
          required
        />
        <fieldset>
          <legend>Where is it?</legend>
          <p>Move the map until the cross is on the venue.</p>
          <AimMap start={place} point={point} onPoint={setPoint} />
          <Field label="Address" name="address" defaultValue={event.address} maxLength="200" required />
        </fieldset>
        <Field label="Description">
          <textarea name="description" rows="4" maxLength="2000" defaultValue={event.description} />
        </Field>
        <Problem>{error}</Problem>
        <button className="key big" aria-disabled={busy}>
          {busy ? "Saving…" : "Save event"}
        </button>
      </form>
    </Modal>
  );
}

function DeleteEvent({ event, onSaved, onClose }) {
  const { request } = useOutletContext();
  const { submit, busy, error } = useSubmit(async (_, form) => {
    await request(`/api/admin/events/${event.id}`, { method: "DELETE" });
    form.closest("dialog").close();
    onSaved(`${event.title} is deleted.`);
  });

  return (
    <Modal title="Delete this event?" onClose={onClose}>
      <form onSubmit={submit}>
        <p>
          “{event.title}” and its {plural(event.registered, "registration")} will be gone for good.
        </p>
        <Problem>{error}</Problem>
        <button className="key" aria-disabled={busy}>
          Delete event
        </button>
      </form>
    </Modal>
  );
}

export default function AdminEvents() {
  const { request, say, team, canWrite } = useOutletContext();
  const events = useApi("/api/admin/events", request);
  const [open, setOpen] = useState(null);
  const Dialog = open?.dialog;

  function refresh(news) {
    events.reload();
    say(news);
  }

  return (
    <>
      <div className="title-row">
        <h1>Events</h1>
        {canWrite("events") && (
          <button className="key" onClick={() => setOpen({ dialog: EventForm, event: {} })}>
            Add event
          </button>
        )}
      </div>

      <h2 className="sr">All events</h2>
      <Load from={events} empty="No events yet.">
        {(all) => (
          <ul className="rows">
            {all.map((event) => (
              <EventItem key={event.id} event={event}>
                <div className="event-seat">
                  {new Date(event.date) < Date.now() && <Lamp status="closed">Past</Lamp>}
                  {!team.access.users ? (
                    <p>
                      {formatNumber(event.registered)} of {plural(event.capacity, "seat")} taken
                    </p>
                  ) : (
                    <details>
                      <summary>
                        {formatNumber(event.registered)} of {plural(event.capacity, "seat")} taken
                      </summary>
                      <ul className="plain-list">
                        {event.participants?.map(({ id, username, email }) => (
                          <li key={id}>
                            {username} <a href={`mailto:${email}`}>{email}</a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {canWrite("events") && (
                    <div className="keys">
                      <button className="key plain" onClick={() => setOpen({ dialog: EventForm, event })}>
                        Edit<span className="sr"> {event.title}</span>
                      </button>
                      <button className="key plain" onClick={() => setOpen({ dialog: DeleteEvent, event })}>
                        Delete<span className="sr"> {event.title}</span>
                      </button>
                    </div>
                  )}
                </div>
              </EventItem>
            ))}
          </ul>
        )}
      </Load>

      {canWrite("events") && open && <Dialog event={open.event} onClose={() => setOpen(null)} onSaved={refresh} />}
    </>
  );
}
