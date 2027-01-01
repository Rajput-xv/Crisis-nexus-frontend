import { useEffect, useState } from "react";
import { Form, useSearchParams } from "react-router";
import { Glyph } from "../../components/Dots";
import Map from "../../components/Map";
import { Field, Load, Masthead } from "../../components/ui";
import { usePlace } from "../../context/place";
import { PAGES } from "../../pages";
import { useApi } from "../../utils/api";
import { formatDistance, plural } from "../../utils/format";
import "./hospitals.css";

function useRoute(from, to) {
  const [route, setRoute] = useState(null);

  useEffect(() => {
    if (!from || !to) return setRoute(null);
    const controller = new AbortController();
    setRoute({ path: [from, to].map(({ lat, lng }) => [lat, lng]), isGuess: true });
    fetch(
      `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`,
      { signal: controller.signal },
    )
      .then((response) => response.json())
      .then(({ routes: [{ geometry, duration }] }) =>
        setRoute({ path: geometry.coordinates.map(([lng, lat]) => [lat, lng]), minutes: Math.ceil(duration / 60) }),
      )
      .catch(() => {});
    return () => controller.abort();
  }, [from?.lat, from?.lng, to?.lat, to?.lng]);

  return route;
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
  const route = useRoute(place.isMine ? place : null, chosen);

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
            label: chosen ? `from ${origin} to ${chosen.name}` : "to the closest one",
          }
        }
      >
        <p role="status">
          {status ||
            (chosen && `${plural(list.length, "hospital")}, closest to ${origin} first. Call before you travel if you can.`) ||
            (isEmpty && "No hospitals found within 50 km. Try a nearby city.") ||
            PAGES["/hospitals"].text}
        </p>
        <div className="finder">
          <button className="key dark" onClick={async () => (await locate()) && setParams({})}>
            <Glyph name="locate" />
            {place.isMine && !city ? "Update my location" : "Use my location"}
          </button>
          <Form className="search">
            <Field label="Or search a city or district" name="city" defaultValue={city} autoComplete="address-level2" required />
            <button className="key plain">Search</button>
          </Form>
        </div>
      </Masthead>

      {path && !isEmpty && (
        <Load from={hospitals}>
          {() => (
            <div className="split">
              <section className="split-list" aria-label="List of hospitals">
                <ol className="hospitals">
                  {list.map(({ id, name, address, phone, website, lat, lng, distance }) => (
                    <li key={id} id={id} className={id === chosen.id ? "chosen" : undefined}>
                      <button className="hospital" aria-pressed={id === chosen.id} onClick={() => setPicked(id)}>
                        <strong>{name}</strong>
                        <span>{formatDistance(distance)}</span>
                        <small>{address}</small>
                      </button>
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
                            {route?.minutes ? `Directions, ${route.minutes} min drive` : "Directions"}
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
              <div className="split-map">
                <Map
                  spots={list.map(({ id, name, lat, lng }) => ({ id, name, lat, lng, glyph: "hospital" }))}
                  selected={place.isMine ? chosen?.id : picked}
                  onSelect={setPicked}
                  me={place.isMine ? place : null}
                  route={route}
                />
              </div>
            </div>
          )}
        </Load>
      )}
    </>
  );
}
