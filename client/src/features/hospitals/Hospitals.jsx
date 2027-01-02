import { useEffect, useState } from "react";
import { Form, useSearchParams } from "react-router";
import { Glyph } from "../../components/Dots";
import { Field, Load, Masthead } from "../../components/ui";
import { usePlace } from "../../context/place";
import { PAGES } from "../../pages";
import { useApi } from "../../utils/api";
import { formatDistance, plural } from "../../utils/format";
import "./hospitals.css";

// Use a referrer-restricted, browser-only Embed key. The Places key remains on the server.
const embedKey = import.meta.env.VITE_MAPS_EMBED_KEY;
function HospitalMap({ chosen, origin }) {
  if (!chosen || !embedKey) return null;
  const place = "place_id:" + chosen.id;
  const mode = origin ? "directions" : "place";
  const params = new URLSearchParams({
    key: embedKey,
    ...(origin ? { origin: `${origin.lat},${origin.lng}`, destination: place, mode: "driving" } : { q: place }),
  });
  return (
    <div className="split-map">
      <iframe
        title={`Google Maps · ${chosen.name}`}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        src={`https://www.google.com/maps/embed/v1/${mode}?${params}`}
      />
    </div>
  );
}

export default function Hospitals() {
  const { place, status, locate } = usePlace();
  const [params, setParams] = useSearchParams();
  const [picked, setPicked] = useState(null);
  const city = params.get("city");

  const query = new URLSearchParams(place.isMine ? { lat: place.lat, lng: place.lng } : {});
  if (city) query.set("city", city);
  const path = city || place.isMine ? `/api/hospitals?${query}` : null;

  const hospitals = useApi(path);
  const list = hospitals.data ?? [];
  const chosen = list.find(({ id }) => id === picked) ?? list[0];
  const isEmpty = hospitals.data?.length === 0;
  const origin = place.isMine ? "you" : `the centre of ${city}`;

  useEffect(() => {
    document.getElementById(picked)?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  return (
    <>
      <Masthead
        title={city ? `Hospitals in ${city}` : "Hospitals near you"}
        readout={
          path &&
          !isEmpty &&
          !hospitals.error && {
            value: chosen ? formatDistance(chosen.distance) : "-",
            label: chosen ? `from ${origin} to ${chosen.name}` : "to a nearby listing",
          }
        }
      >
        <p role="status">
          {status ||
            (chosen &&
              `${plural(list.length, "hospital")}, sorted by distance from ${origin}. Confirm opening hours and emergency services directly.`) ||
            (isEmpty && "No matching listings returned within 50 km. Try a nearby city.") ||
            PAGES["/hospitals"].text}
        </p>
        <p>
          Listings can be incomplete. Distances are straight-line estimates. Location searches share coordinates with Google
          Maps.
        </p>
        <div className="finder">
          <button className="key dark" onClick={async () => (await locate()) && setParams({})}>
            <Glyph name="locate" />
            {place.isMine && !city ? "Update my location" : "Use my location"}
          </button>
          <Form className="search">
            <Field
              label="Or search a city or district"
              name="city"
              defaultValue={city}
              autoComplete="address-level2"
              required
            />
            <button className="key plain">Search</button>
          </Form>
        </div>
      </Masthead>

      {path && !isEmpty && (
        <Load from={hospitals}>
          {() => (
            <div className={embedKey ? "split" : "hospital-results"}>
              <section className="split-list" aria-label="List of hospitals">
                <p className="map-credit" translate="no">
                  Google Maps
                </p>
                <ol className="hospitals">
                  {list.map(({ id, name, address, phone, website, lat, lng, distance, minutes, attributions }) => (
                    <li key={id} id={id} className={id === chosen.id ? "chosen" : undefined}>
                      <button className="hospital" aria-pressed={id === chosen.id} onClick={() => setPicked(id)}>
                        <strong>{name}</strong>
                        <span>{formatDistance(distance)}</span>
                        <small>{address}</small>
                      </button>
                      {attributions?.map(({ provider, providerUri }) => (
                        <small key={provider}>
                          {/^https?:\/\//.test(providerUri) ? (
                            <a href={providerUri} rel="noreferrer" target="_blank">
                              {provider}
                            </a>
                          ) : (
                            provider
                          )}
                        </small>
                      ))}
                      {id === chosen.id && (
                        <div className="keys">
                          {phone && (
                            <a className="key" href={`tel:${phone.replace(/\s/g, "")}`}>
                              <Glyph name="phone" />
                              Call {phone}
                            </a>
                          )}
                          <a
                            className="key plain"
                            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${id}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Glyph name="route" />
                            {minutes ? `Directions, about ${minutes} min drive` : "Directions"}
                          </a>
                          {website && (
                            <a className="key plain" href={website} target="_blank" rel="noreferrer">
                              <Glyph name="globe" />
                              Website
                            </a>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
              <HospitalMap chosen={chosen} origin={place.isMine ? place : null} />
            </div>
          )}
        </Load>
      )}
    </>
  );
}
