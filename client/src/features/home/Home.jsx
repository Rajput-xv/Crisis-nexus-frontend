import { useMemo, useRef } from "react";
import { Form, Link } from "react-router";
import { Dots, Glyph } from "../../components/Dots";
import { Field, Load, isOpen } from "../../components/ui";
import { usePlace } from "../../context/place";
import { HELPLINES, PAGES, QUESTIONS } from "../../pages";
import { useApi } from "../../utils/api";
import { formatDate, formatNumber, plural } from "../../utils/format";
import { byDistance } from "../../utils/geo";
import IncidentLine from "../incidents/IncidentLine";
import { isShort, withNeeds } from "../resources/supplies";
import Bulletin from "./Bulletin";
import { composeBulletin } from "./composeBulletin";
import Grille from "./Grille";
import Weather from "./Weather";
import "./home.css";

export default function Home() {
  const { place } = usePlace();
  const voice = useRef(-Infinity);
  // One decimal is about 11 km: close enough for weather, and neighbours share the cached answer.
  const forecast = useApi(`/api/weather?lat=${place.lat.toFixed(1)}&lng=${place.lng.toFixed(1)}`);
  const incidents = useApi("/api/incidents");
  const resources = useApi("/api/resources");
  const events = useApi("/api/events");

  const open = useMemo(() => byDistance(place, incidents.data?.filter(isOpen)), [place, incidents.data]);
  const nearest = useMemo(() => open.slice(0, 12), [open]);
  const lines = composeBulletin({ place, forecast, incidents: { ...incidents, data: incidents.data && open } });

  return (
    <>
      <title>{PAGES["/"].title}</title>
      <section className="hero">
        <div className="pitch" data-solid>
          <h1>{PAGES["/"].heading}</h1>
          <p>{PAGES["/"].text}</p>
        </div>
        <Bulletin lines={lines} voice={voice} isReady={[forecast, incidents].every(({ data, error }) => data || error)} />
        <ul className="presets" data-solid aria-label="Emergency numbers in India">
          {HELPLINES.map(({ number, name, tel = number }) => (
            <li key={number}>
              <a className="key plain" href={`tel:${tel}`}>
                <Dots text={number} label={`Call ${number}`} />
                {name}
              </a>
            </li>
          ))}
        </ul>
        <Grille incidents={nearest} voice={voice} />
      </section>

      <Weather forecast={forecast} />

      <section className="nearby">
        <header>
          <h2>Open incidents</h2>
          <Link className="key plain" to="/incidents">
            See them on the map
          </Link>
        </header>
        <Load from={incidents}>
          {() =>
            open.length ? (
              <ul className="rows wide">
                {open.slice(0, 5).map((incident) => (
                  <li key={incident.id}>
                    <Link className="incident" to={`/incidents?id=${incident.id}`}>
                      <IncidentLine incident={incident} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="blank">No incidents are open.</p>
            )
          }
        </Load>
      </section>

      <div className="trio">
        <section>
          <h2>Closest hospital</h2>
          <p>See the hospitals around you, call them or get a route.</p>
          <Form action="/hospitals" className="search">
            <Field label="City or district" name="city" autoComplete="address-level2" required />
            <button className="key plain">Search</button>
          </Form>
          <Link className="key" to="/hospitals">
            Find the closest to me
          </Link>
        </section>
        <section>
          <h2>Supplies needed</h2>
          <Load from={resources}>
            {(stock) => {
              const short = withNeeds(stock).filter(isShort).slice(0, 4);
              return short.length ? (
                <ul className="needs">
                  {short.map(({ name, quantity }) => (
                    <li key={name}>
                      <Glyph name={name} />
                      {name}
                      <span>{quantity ? `${formatNumber(quantity)} left` : "None left"}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Nothing is running out. Anything you give still helps.</p>
              );
            }}
          </Load>
          <Link className="key" to="/resources">
            Give supplies
          </Link>
        </section>
        <section>
          <h2>Next events</h2>
          <Load from={events}>
            {(all) => {
              const next = all.filter(({ date }) => new Date(date) > Date.now()).slice(0, 3);
              return next.length ? (
                <ul className="needs">
                  {next.map(({ id, title, date, capacity, registered }) => (
                    <li key={id}>
                      <strong>{formatDate(date, { day: "numeric", month: "short" })}</strong>
                      {title}
                      <span>{registered >= capacity ? "Full" : `${plural(capacity - registered, "seat")} left`}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No trainings or drills are planned yet.</p>
              );
            }}
          </Load>
          <Link className="key" to="/events">
            See all events
          </Link>
        </section>
      </div>

      <section className="answers">
        <h2>Good to know</h2>
        {QUESTIONS.map(({ question, answer }) => (
          <div key={question}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </div>
        ))}
      </section>
    </>
  );
}
