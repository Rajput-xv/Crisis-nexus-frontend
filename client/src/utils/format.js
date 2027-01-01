const LOCALE = "en-IN";
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const STEPS = [
  ["minute", 60],
  ["hour", 24],
  ["day", 30],
  ["month", 12],
  ["year", Infinity],
];

export const formatNumber = (value) => Number(value ?? 0).toLocaleString(LOCALE);

export const formatMoney = (amount, currency) =>
  Number(amount ?? 0).toLocaleString(LOCALE, { style: "currency", currency, maximumFractionDigits: 0 });

export const formatDate = (value, options = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(value).toLocaleDateString(LOCALE, options);

export const formatTime = (value, options = { hour: "numeric", minute: "2-digit" }) =>
  new Date(value).toLocaleTimeString(LOCALE, options);

export const formatHour = (value) => formatTime(value, { hour: "numeric" });

export const formatDateTime = (value) => `${formatDate(value)}, ${formatTime(value)}`;

export const plural = (count, one, many = `${one}s`) => `${formatNumber(count)} ${count === 1 ? one : many}`;

export function formatDistance(km) {
  if (km < 1) return `${Math.max(1, Math.round(km * 10)) * 100} m`;
  return `${formatNumber(km < 10 ? Math.round(km * 10) / 10 : Math.round(km))} km`;
}

export function timeAgo(value) {
  let amount = Math.round((new Date(value) - Date.now()) / 60_000);
  if (Math.abs(amount) < 1) return "just now";
  for (const [unit, size] of STEPS) {
    if (Math.abs(amount) < size) return relative.format(amount, unit);
    amount = Math.round(amount / size);
  }
}

export function dayName(value) {
  const days = Math.round((new Date(value).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return formatDate(value, { weekday: "long" });
}

// <input type="datetime-local"> takes local time without a zone.
export function toLocalInput(value = Date.now()) {
  const date = new Date(value);
  return new Date(date - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
