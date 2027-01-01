import { Glyph } from "../../components/Dots";
import { Lamp, Urgency } from "../../components/ui";
import { usePlace } from "../../context/place";
import { formatDistance, timeAgo } from "../../utils/format";
import { direction } from "../../utils/geo";
import "./incidents.css";

export default function IncidentLine({ incident }) {
  const { place } = usePlace();
  const { type, title, address, distance, urgency, status, date } = incident;

  return (
    <>
      <Glyph name={type} />
      <span className="incident-what">
        <strong>{title}</strong> {address}
      </span>
      <span>
        {formatDistance(distance)} {direction(place, incident)}
      </span>
      <Urgency level={urgency} />
      <Lamp status={status} />
      <span>{timeAgo(date)}</span>
    </>
  );
}
