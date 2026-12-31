import type { Json } from "@/integrations/mongodb/types";

export interface OrderLineItem {
  name: string;
  size: string | null;
  color: string | null;
  quantity: number;
  price: number;
}

function isJsonObject(value: Json): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getOrderItems(value: Json): OrderLineItem[] {
  if (!Array.isArray(value)) return [];

  return value.filter(isJsonObject).map((item) => ({
    name:
      typeof item.name === "string"
        ? item.name
        : typeof item.product_name === "string"
          ? item.product_name
          : "Item",
    size: typeof item.size === "string" ? item.size : null,
    color: typeof item.color === "string" ? item.color : null,
    quantity: typeof item.quantity === "number" ? item.quantity : 0,
    price: typeof item.price === "number" ? item.price : 0,
  }));
}
