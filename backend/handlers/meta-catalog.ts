import { getMongoDatabase } from "../lib/mongo";
import type { Document } from "mongodb";

type CatalogProduct = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  slug: string;
  image_url: string | null;
  images: string[];
  in_stock: boolean;
  size_stock: Record<string, unknown> | null;
  variant_stock: Record<string, unknown> | null;
  meta_catalog_enabled: boolean;
  meta_catalog_set: string;
};

function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function stockCount(product: CatalogProduct) {
  const stock =
    product.variant_stock && Object.keys(product.variant_stock).length > 0
      ? product.variant_stock
      : product.size_stock;
  if (!stock || Object.keys(stock).length === 0) return product.in_stock ? 1 : 0;
  return Object.values(stock).reduce<number>((total, quantity) => {
    const parsed = Number(quantity);
    return total + (Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
  }, 0);
}

export async function handleMetaCatalog(): Promise<Response> {
  let products: CatalogProduct[];
  let storeSetting: Document | null;
  try {
    const db = await getMongoDatabase();
    [products, storeSetting] = await Promise.all([
      db
        .collection<CatalogProduct>("products")
        .find({ meta_catalog_enabled: true })
        .sort({ name: 1 })
        .toArray(),
      db.collection("site_settings").findOne({ key: "meta_catalog_store_url" }),
    ]);
  } catch (error) {
    console.error("Failed to load Meta catalog feed data", error);
    return Response.json({ error: "Could not load catalog data" }, { status: 500 });
  }

  const configuredUrl =
    typeof storeSetting?.value === "string"
      ? storeSetting.value
      : process.env.META_CATALOG_STORE_URL;
  let storeUrl: URL;
  try {
    if (!configuredUrl) throw new Error("Store URL is missing");
    storeUrl = new URL(configuredUrl);
    if (
      !["https:", "http:"].includes(storeUrl.protocol) ||
      (storeUrl.protocol === "http:" && storeUrl.hostname !== "localhost")
    ) {
      throw new Error("Store URL must use HTTPS");
    }
  } catch (error) {
    console.error("Meta catalog feed has an invalid store URL", error);
    return Response.json(
      { error: "Set a valid HTTPS store URL in Admin > Meta Ads & Catalog" },
      { status: 503 },
    );
  }

  const header = [
    "id",
    "title",
    "description",
    "availability",
    "condition",
    "price",
    "link",
    "image_link",
    "brand",
    "product_type",
    "custom_label_0",
  ];
  const rows = products
    .map((product) => {
      const stock = stockCount(product);
      const image = product.image_url || product.images?.[0] || "";
      const productUrl = new URL(`/product/${encodeURIComponent(product.slug)}`, storeUrl).href;
      return [
        product.id,
        product.name,
        product.description,
        product.in_stock && stock > 0 ? "in stock" : "out of stock",
        "new",
        `${product.price} BDT`,
        productUrl,
        image,
        "JHAKKAS",
        product.category,
        product.meta_catalog_set || product.category,
      ];
    })
    .filter((row) => row[7] !== "")
    .map((row) => row.map(csvCell).join(","));

  const csv = [header.map(csvCell).join(","), ...rows].join("\r\n");
  return new Response(`\uFEFF${csv}\r\n`, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
      "Content-Disposition": 'inline; filename="jhakkas-meta-catalog.csv"',
      "Content-Type": "text/csv; charset=utf-8",
    },
  });
}
