// Bangladesh divisions for checkout. Dhaka is "inside" delivery zone, others are "outside".
export const BD_DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Khulna",
  "Rajshahi",
  "Barishal",
  "Sylhet",
  "Rangpur",
  "Mymensingh",
] as const;

export type BdDivision = (typeof BD_DIVISIONS)[number];

export function deliveryZoneFor(division: string): "inside" | "outside" {
  return division.trim().toLowerCase() === "dhaka" ? "inside" : "outside";
}
