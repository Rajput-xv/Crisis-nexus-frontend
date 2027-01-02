import { dayName, formatDate, formatDistance, formatHour, plural, timeAgo } from "../../utils/format.js";
import { direction, distanceKm } from "../../utils/geo.js";

const LIKELY = 0.5;
const DAY = 24;

const inWords = (distance) => formatDistance(distance).replace(/ m$/, " metres").replace(/ km$/, " kilometres");

function greeting() {
  const time = new Date().getHours();
  if (time < 12) return "Good morning";
  return time < 17 ? "Good afternoon" : "Good evening";
}

function weatherLines({ now, hourly, alerts }) {
  const warnings = alerts
    ?.filter(({ end }) => end > Date.now())
    .map(({ event, from, end }) => `Official warning from ${from}: ${event}, until ${formatHour(end)} ${dayName(end)}.`);
  const wet = hourly?.slice(0, DAY).find(({ rainChance }) => rainChance >= LIKELY);
  const rain = wet ? `likely from ${formatHour(wet.time)} ${dayName(wet.time)}` : "unlikely in the next 24 hours";
  return [
    ...(warnings ?? []),
    now?.description && `It is ${Math.round(now.temperature)} degrees, ${now.description}.`,
    hourly?.length > 0 && `Rain is ${rain}.`,
  ];
}

export function describeIncident(place, { title, address, status, urgency, date, lat, lng }) {
  const where = `${inWords(distanceKm(place, { lat, lng }))} ${direction(place, { lat, lng })}`;
  return [
    title?.toLowerCase(),
    address,
    where,
    status === "pending" && "unconfirmed",
    urgency && `${urgency.toLowerCase()} urgency`,
    timeAgo(date),
  ]
    .filter(Boolean)
    .join(", ");
}

function incidentLines(place, incidents) {
  const current = incidents.filter(
    ({ expiresAt, status }) => ["pending", "active"].includes(status) && (!expiresAt || new Date(expiresAt) > Date.now()),
  );
  if (!current.length) return ["No recent open community reports for this area. Coverage may be incomplete."];
  const urgency = { High: 3, Medium: 2, Low: 1 };
  const score = (row) => {
    const hours = Math.max(0, (Date.now() - new Date(row.verifiedAt ?? row.date)) / 3_600_000);
    return (
      (row.status === "active" ? 5 : 0) +
      (urgency[row.urgency] ?? 0) * 2 -
      Math.log1p(row.distance ?? distanceKm(place, row)) -
      Math.log1p(hours)
    );
  };
  const priority = current
    .sort((a, b) => score(b) - score(a))
    .slice(0, 2)
    .map((incident, i) => `${i ? "Then" : "Priority report"} ${describeIncident(place, incident)}.`);
  return [`${plural(current.length, "open community report")} in this update. Locations are approximate.`, ...priority];
}

// One sentence per line, because each line is read and highlighted on its own.
export const composeBulletin = ({ place, forecast, incidents }) =>
  [
    `${greeting()}. This is ${place.name ?? "your location"} on ${formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" })}.`,
    ...(forecast?.data && !forecast.error ? weatherLines(forecast.data) : []),
    ...(forecast?.error ? ["The weather can’t be loaded right now."] : []),
    ...(incidents?.data && !incidents.error ? incidentLines(place, incidents.data) : []),
    ...(incidents?.error ? ["Incident reports can’t be loaded right now."] : []),
    "If someone is in danger, call 112.",
  ].filter(Boolean);
