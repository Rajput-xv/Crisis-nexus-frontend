export const UNITS = {
  Water: "litres",
  Food: "meal packs",
  "Medical Supplies": "kits",
  Blankets: "blankets",
  "Shelter Materials": "kits",
  "Hygiene Kits": "kits",
  Clothing: "pieces",
  Tools: "tools",
};
export const SUPPLIES = Object.keys(UNITS);

export function supplyLevel({ quantity, status, validUntil, centre }) {
  if (!centre || !(new Date(validUntil) > Date.now()) || quantity == null) return "Unverified";
  if (!quantity || status === "depleted") return "Needed";
  if (status === "in-use") return "In use";
  return quantity < 50 ? "Low" : "In stock";
}

export const isShort = (item) => ["Needed", "Low"].includes(supplyLevel(item));

export function withNeeds(stock) {
  const missing = SUPPLIES.filter((name) => !stock.some((item) => item.name === name));
  return [...stock, ...missing.map((name) => ({ name }))]
    .map((item) => ({
      ...item,
      quantity: supplyLevel(item) === "Unverified" ? null : item.quantity,
      unit: item.unit ?? UNITS[item.name] ?? "items",
    }))
    .sort((a, b) => (a.quantity ?? Infinity) - (b.quantity ?? Infinity));
}
