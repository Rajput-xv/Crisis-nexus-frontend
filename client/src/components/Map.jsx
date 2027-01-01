import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { glyphMarkup } from "./Dots";
import "./map.css";

const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;

const FIT = { padding: [56, 56], maxZoom: 14 };

// When pins overlap, the one that matters most lies on top.
const LIFT = { High: 1000, me: 2000, chosen: 3000 };

const pins = {};

// Every look is made once: Leaflet rebuilds a marker whenever it gets a new icon object.
const pin = (glyph, tone) =>
  (pins[`${glyph} ${tone}`] ??= L.divIcon({
    className: `pin ${tone}`,
    html: glyph ? glyphMarkup(glyph) : "",
    iconSize: glyph ? [36, 36] : [20, 20],
  }));

const named = (label) => (map) => {
  map?.getContainer().setAttribute("role", "application");
  map?.getContainer().setAttribute("aria-label", label);
  // Leaflet ends a zoom on a timer, also when the map is gone by then.
  return () => {
    if (map) map._animatingZoom = false;
  };
};
const nameMap = named("Map. The arrow keys move it, plus and minus zoom. The list has the same places.");
const nameAim = named("Map. The arrow keys move the cross, plus and minus zoom.");

const Tiles = () => (
  <TileLayer
    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  />
);

function Frame({ bounds }) {
  const map = useMap();
  const key = JSON.stringify(bounds);
  const shown = useRef(key);

  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    // fitBounds() would be ignored while another zoom is still running.
    if (bounds.length) map.flyToBounds(bounds, { ...FIT, duration: 0.5, animate });
  }, [map, key]);
}

export default function Map({ spots, frame = spots, selected, onSelect, start, me, route }) {
  const chosen = spots.find(({ id }) => id === selected);
  let inFrame = [];
  if (chosen) inFrame = [chosen, route && me];
  else if (frame.length) inFrame = [...frame, me];
  const bounds = inFrame.filter(Boolean).map(({ lat, lng }) => [lat, lng]);
  const view = bounds.length ? { bounds, boundsOptions: FIT } : { center: [start.lat, start.lng], zoom: 11 };

  return (
    <MapContainer className="map" ref={nameMap} {...view}>
      <Tiles />
      <Frame bounds={bounds} />
      {/* Leaflet reads the class name once, so the road needs its own element. */}
      {route && (
        <Polyline key={String(route.isGuess)} positions={route.path} className={route.isGuess ? "route guess" : "route"} />
      )}
      {/* Leaflet lets the keyboard reach a pin but not press it, and the list does the same job. */}
      {me && <Marker position={[me.lat, me.lng]} icon={pin("", "me")} title="You" zIndexOffset={LIFT.me} keyboard={false} />}
      {spots.map(({ id, lat, lng, glyph, name, tone }) => (
        <Marker
          key={id}
          position={[lat, lng]}
          icon={pin(glyph, `${tone ?? ""} ${id === selected ? "chosen" : ""}`)}
          zIndexOffset={LIFT[id === selected ? "chosen" : tone] ?? 0}
          title={name}
          keyboard={false}
          eventHandlers={{ click: () => onSelect(id) }}
        />
      ))}
    </MapContainer>
  );
}

function Aim({ start, point, onPoint }) {
  const map = useMapEvents({
    moveend() {
      // Zooming or turning the phone also ends in a move, but leaves the cross within a pixel of where it was.
      const moved = map.latLngToContainerPoint(point ?? start).distanceTo(map.getSize().divideBy(2));
      if (moved > 2) onPoint({ lat: map.getCenter().lat, lng: map.getCenter().lng });
    },
    click: ({ latlng }) => map.panTo(latlng, { animate }),
  });

  useEffect(() => {
    if (point && !map.getCenter().equals(point, 1e-5)) map.setView(point, Math.max(map.getZoom(), 15), { animate: false });
  }, [map, point]);
}

// The cross stays in the middle and the map moves under it, so it works the same with a mouse, a thumb or the arrow keys.
export function AimMap({ start, point, onPoint }) {
  const { lat, lng } = point ?? start;
  return (
    <div className="aim">
      <MapContainer className="map" ref={nameAim} center={[lat, lng]} zoom={point ? 15 : 11} scrollWheelZoom={false}>
        <Tiles />
        <Aim start={start} point={point} onPoint={onPoint} />
      </MapContainer>
    </div>
  );
}
