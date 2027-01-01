import { useRef } from "react";
import { useNavigate } from "react-router";
import { Dots, dotPath } from "../../components/Dots";
import { Lamp, Load, Masthead, Problem } from "../../components/ui";
import { useSession } from "../../context/session";
import { useApi, useSubmit } from "../../utils/api";
import { dayName, formatDate, formatNumber, formatTime, plural } from "../../utils/format";
import "./events.css";

const COLUMNS = 20;
const MAX_DOTS = 100;

// One dot is one seat, until a venue is too big for that.
function Seats({ capacity, registered, isRegistered }) {
  const perDot = Math.ceil(capacity / MAX_DOTS);
  const dots = Array.from({ length: Math.ceil(capacity / perDot) }, (_, i) => [i % COLUMNS, Math.floor(i / COLUMNS)]);
  const taken = Math.min(dots.length, Math.ceil(registered / perDot));
  const mine = isRegistered ? 1 : 0;

  return (
    <div className="seats">
      <svg className="dots" viewBox={`0 0 ${COLUMNS * 10} ${Math.ceil(dots.length / COLUMNS) * 10}`} aria-hidden="true">
        <path className="unlit" d={dotPath(dots.slice(taken))} />
        <path d={dotPath(dots.slice(mine, taken))} />
        <path className="mine" d={dotPath(dots.slice(0, mine))} />
      </svg>
      <p>
        {plural(Math.max(0, capacity - registered), "seat")} left of {formatNumber(capacity)}
        {perDot > 1 && <small> One dot is {formatNumber(perDot)} seats.</small>}
      </p>
    </div>
  );
}

function Seat({ event, onKept }) {
  const { signedIn, request } = useSession();
  const navigate = useNavigate();
  const box = useRef();
  const isFull = event.registered >= event.capacity;

  const { submit, busy, error } = useSubmit(async () => {
    if (!signedIn) return navigate("/login", { state: { from: "/events", reason: "Sign in to keep a seat." } });
    onKept(await request(`/api/events/${event.id}/register`, { method: "POST" }));
    box.current?.focus();
  });

  return (
    <div className="event-seat" role="status" ref={box} tabIndex={-1}>
      <Seats {...event} />
      {event.isRegistered ? (
        <Lamp status="resolved">You have a seat</Lamp>
      ) : (
        <form onSubmit={submit}>
          <button className="key" disabled={isFull} aria-disabled={busy}>
            {isFull ? "Full" : "Keep a seat"}
            <span className="sr"> at {event.title}</span>
          </button>
        </form>
      )}
      <Problem>{error}</Problem>
    </div>
  );
}

export function EventItem({ event, children }) {
  const { title, type, description, date, address, lat, lng } = event;
  return (
    <li className="event">
      <time dateTime={date} className="event-day">
        <Dots text={formatDate(date, { day: "2-digit" })} label={formatDate(date, { day: "numeric" })} />
        {formatDate(date, { month: "short", year: "numeric" })}
      </time>
      <div className="event-what">
        <h3>{title}</h3>
        <p>
          {formatDate(date, { weekday: "long" })} at {formatTime(date)} · {type}
        </p>
        {lat != null && (
          <p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noreferrer">
              {address || "See the place on a map"}
            </a>
          </p>
        )}
        {description && <p>{description}</p>}
      </div>
      {children}
    </li>
  );
}

export default function Events() {
  const { request } = useSession();
  const events = useApi("/api/events", request);

  const upcoming = events.data?.filter(({ date }) => new Date(date) > Date.now());
  const past = events.data?.filter(({ date }) => new Date(date) <= Date.now()).reverse();
  const next = upcoming?.[0];
  const swap = (kept) => events.update((all) => all.map((event) => (event.id === kept.id ? kept : event)));

  return (
    <>
      <Masthead
        title="Events"
        readout={
          (next || !events.data) && {
            value: next ? formatDate(next.date, { day: "2-digit", month: "short" }) : "-",
            label: next ? `next up, ${dayName(next.date)}` : "next up",
          }
        }
      />

      <div className="page">
        <Load from={events}>
          {() => (
            <>
              {upcoming.length ? (
                <>
                  <h2 className="sr">Upcoming</h2>
                  <ul className="rows">
                    {upcoming.map((event) => (
                      <EventItem key={event.id} event={event}>
                        <Seat event={event} onKept={swap} />
                      </EventItem>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="blank">
                  <h2>Nothing is planned yet</h2>
                  <p>New trainings and drills show up here as soon as the team sets a date.</p>
                </div>
              )}
              {past.length > 0 && (
                <details className="past">
                  <summary>{plural(past.length, "past event")}</summary>
                  <ul className="rows">
                    {past.map((event) => (
                      <EventItem key={event.id} event={event} />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </Load>
      </div>
    </>
  );
}
