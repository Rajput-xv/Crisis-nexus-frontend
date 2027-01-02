import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { composeBulletin } from "../src/features/home/composeBulletin.js";
import { supplyLevel, withNeeds } from "../src/features/resources/supplies.js";
import { formatDistance, timeAgo } from "../src/utils/format.js";
import { bearing, direction } from "../src/utils/geo.js";

mock.timers.enable({ apis: ["Date"], now: new Date("2027-01-01T18:30:00") });

const hoursLater = (hours) => Date.now() + hours * 3_600_000;
const delhi = { lat: 28.6139, lng: 77.209, name: "New Delhi" };
const flood = {
  title: "Flood",
  address: "Old bridge",
  status: "pending",
  urgency: "High",
  date: hoursLater(-2),
  lat: 28.7,
  lng: 77.209,
};

test("the bulletin puts warnings first and ends with the emergency number", () => {
  const forecast = {
    now: { temperature: 23.6, description: "haze" },
    hourly: [0, 0.2, 0.7].map((rainChance, i) => ({ time: hoursLater(i), rainChance })),
    alerts: [{ event: "Heavy rain warning", from: "IMD", end: hoursLater(12) }],
  };
  const lines = composeBulletin({
    place: delhi,
    forecast: { data: forecast },
    incidents: { data: [{ ...flood, distance: 9.6 }] },
  });

  assert.match(lines[0], /^Good evening\. This is New Delhi on Friday/);
  assert.match(lines[1], /^Official warning from IMD: Heavy rain warning, until 6 am tomorrow/);
  assert.equal(lines[2], "It is 24 degrees, haze.");
  assert.match(lines[3], /^Rain is likely from 8 pm today/);
  assert.equal(lines[4], "1 open community report in this update. Locations are approximate.");
  assert.match(lines[5], /^Priority report flood, Old bridge, 9\.6 kilometres north, unconfirmed, high urgency/);
  assert.match(lines.at(-1), /112/);
});

test("the bulletin still works while the data is loading", () => {
  assert.equal(composeBulletin({ place: { lat: 0, lng: 0 } }).length, 2);
});

test("the bulletin says what it could not load", () => {
  const lines = composeBulletin({ place: delhi, forecast: { error: "down" }, incidents: { error: "down" } });
  assert.deepEqual(lines.slice(1, 3), [
    "The weather can’t be loaded right now.",
    "Incident reports can’t be loaded right now.",
  ]);
});

test("directions and distances", () => {
  assert.equal(Math.round(bearing({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })), 90);
  assert.equal(direction({ lat: 0, lng: 0 }, { lat: 1, lng: -0.01 }), "north");
  assert.deepEqual([0.02, 0.44, 1, 9.96, 1148.2].map(formatDistance), ["100 m", "400 m", "1 km", "10 km", "1,148 km"]);
});

test("time ago moves up a unit at a time", () => {
  const ago = (minutes) => timeAgo(hoursLater(-minutes / 60));
  assert.deepEqual([0, 59, 60, 24 * 60, 60 * 24 * 60].map(ago), [
    "just now",
    "59 minutes ago",
    "1 hour ago",
    "yesterday",
    "2 months ago",
  ]);
});

test("missing and outdated counts stay unknown", () => {
  const stock = { name: "Water", quantity: 900, status: "available", centre: "Centre A" };
  assert.equal(withNeeds([]).length, 8);
  assert.ok(withNeeds([]).every((item) => supplyLevel(item) === "Unverified"));
  assert.equal(withNeeds([stock])[0].quantity, null);
  assert.equal(supplyLevel({ ...stock, validUntil: hoursLater(-1) }), "Unverified");
  assert.equal(supplyLevel({ ...stock, validUntil: hoursLater(1), quantity: 0, status: "depleted" }), "Needed");
});

test("a failed refresh cannot announce a cached all-clear", () => {
  const lines = composeBulletin({ place: delhi, incidents: { data: [], error: "offline" } });
  assert.ok(lines.some((line) => line.includes("can’t be loaded")));
  assert.doesNotMatch(lines.join(" "), /No incidents|No recent/);
});

test("urgent confirmed reports outrank minor nearby reports and expired rows drop out", () => {
  const data = [
    { ...flood, title: "Fire", expiresAt: hoursLater(-1), distance: 0.1 },
    { ...flood, title: "Accident", urgency: "Low", distance: 0.2 },
    { ...flood, status: "active", distance: 2.8 },
  ];
  const lines = composeBulletin({ place: delhi, incidents: { data } }).join(" ");
  assert.match(lines, /Priority report flood/);
  assert.doesNotMatch(lines, /fire/);
});
