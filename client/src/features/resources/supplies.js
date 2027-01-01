export const SUPPLIES = [
  "Water",
  "Food",
  "Medical Supplies",
  "Blankets",
  "Shelter Materials",
  "Hygiene Kits",
  "Clothing",
  "Tools",
];

const LOW = 50;

export function supplyLevel({ quantity, status }) {
  if (!quantity || status === "depleted") return "Needed";
  if (quantity < LOW) return "Low";
  return status === "in-use" ? "In use" : "In stock";
}

export const isShort = (item) => ["Needed", "Low"].includes(supplyLevel(item));

// The stock only lists what someone has given, so items nobody gave are added as zeros.
export const withNeeds = (stock) =>
  [...stock, ...SUPPLIES.filter((name) => !stock.some((item) => item.name === name)).map((name) => ({ name, quantity: 0 }))].sort(
    (a, b) => a.quantity - b.quantity,
  );
