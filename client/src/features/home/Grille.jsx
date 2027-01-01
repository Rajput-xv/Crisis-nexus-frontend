import { useMemo, useRef } from "react";
import { Link } from "react-router";
import { Glyph } from "../../components/Dots";
import Holes from "../../components/Holes";
import { usePlace } from "../../context/place";
import { formatDistance } from "../../utils/format";
import { bearing, direction } from "../../utils/geo";

const TURN = 2 * Math.PI;
const FARTHEST_KM = 20_000;
const SCALE_KM = [10, 100, 1000, 10_000];

// Log scale: the inner rings are a walk away, the last one is the far side of the world.
const reach = (km) => Math.log10(1 + km) / Math.log10(1 + FARTHEST_KM);
const SEAMS = SCALE_KM.map(reach);

// A spot that would cover another slides along its ring, and takes the next ring when there is no room left on its side.
function findRoom(spots, angle, radius, step) {
  for (let slide = 0; slide <= radius; slide += 0.06) {
    for (const turn of [slide / radius, -slide / radius]) {
      const x = radius * Math.sin(angle + turn);
      const y = -radius * Math.cos(angle + turn);
      if (spots.every((spot) => Math.hypot(spot.x - x, spot.y - y) > 0.2)) return { x, y };
    }
  }
  return findRoom(spots, angle, radius + step, step);
}

function placeSpots(place, incidents) {
  const spots = [];
  for (const incident of incidents) {
    const radius = Math.max(0.23, reach(incident.distance));
    const angle = (bearing(place, incident) * Math.PI) / 180;
    spots.push({ ...incident, ...findRoom(spots, angle, radius, radius > 0.7 ? -0.2 : 0.2) });
  }
  return spots;
}

// Each distance label takes the place on its ring with the fewest incidents around it, the bottom if it has the choice.
function labelSpot(radius, spots) {
  const places = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * TURN;
    const x = radius * Math.sin(angle);
    const y = radius * Math.cos(angle);
    // Labels are wider than they are tall, so a neighbour at the side counts as closer.
    const room = Math.min(0.2, ...spots.map((spot) => Math.hypot((spot.x - x) * 0.6, spot.y - y)));
    return { x, y, score: room + 0.05 * Math.cos(angle) };
  });
  return places.reduce((best, place) => (place.score > best.score ? place : best));
}

export default function Grille({ incidents, voice }) {
  const { place } = usePlace();
  const disc = useRef();
  const spots = useMemo(() => placeSpots(place, incidents), [place, incidents]);
  const labels = useMemo(() => SCALE_KM.map((km) => ({ km, ...labelSpot(reach(km), spots) })), [spots]);

  return (
    <>
      <Holes disc={disc} seams={SEAMS} lamps={spots} voice={voice} />
      <div className="disc" ref={disc}>
        {labels.map(({ km, x, y }) => (
          <span key={km} className="seam" data-label style={{ "--x": x, "--y": y }}>
            {formatDistance(km)}
          </span>
        ))}
        <span className="you">{place.isMine ? "You" : <Glyph name="locate" />}</span>
        {spots.map(({ id, type, title, urgency, distance, x, y, lat, lng }, i) => (
          <Link
            key={id}
            className="spot"
            to={`/incidents?id=${id}`}
            data-side={x > 0 ? "left" : "right"}
            style={{ "--x": x, "--y": y, "--i": i }}
          >
            <Glyph name={type} />
            <span>
              {title}, {formatDistance(distance)} {direction(place, { lat, lng })}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
