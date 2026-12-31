import product1 from "@/assets/product-1.jpg";
import product2 from "@/assets/product-2.jpg";
import product3 from "@/assets/product-3.jpg";
import product4 from "@/assets/product-4.jpg";
import product5 from "@/assets/product-5.jpg";
import product6 from "@/assets/product-6.jpg";

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: "men" | "women" | "new-arrivals";
  sizes: string[];
  colors: string[];
  description: string;
  badge?: string;
  inStock: boolean;
}

export const products: Product[] = [
  {
    id: "1",
    name: "Noir Overcoat",
    price: 12990,
    image: product1,
    category: "men",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black"],
    description:
      "A masterfully tailored overcoat in premium wool blend. Clean lines and impeccable construction define this wardrobe essential.",
    badge: "Best Seller",
    inStock: true,
  },
  {
    id: "2",
    name: "Sand Linen Shirt",
    price: 4990,
    image: product2,
    category: "men",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Beige", "White"],
    description:
      "Pure linen shirt in a warm sand tone. Relaxed yet refined, perfect for the modern gentleman.",
    inStock: true,
  },
  {
    id: "3",
    name: "Slim Tailored Trousers",
    price: 7490,
    image: product3,
    category: "men",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Black", "Navy"],
    description:
      "Precision-cut slim trousers in premium Italian fabric. A foundation piece for any refined wardrobe.",
    inStock: true,
  },
  {
    id: "4",
    name: "Silk Blouse Champagne",
    price: 6990,
    image: product4,
    category: "women",
    sizes: ["XS", "S", "M", "L"],
    colors: ["Champagne", "Ivory"],
    description:
      "Luxurious silk blouse with a soft drape and delicate buttons. Effortless elegance for day or evening.",
    badge: "New",
    inStock: true,
  },
  {
    id: "5",
    name: "Navy Structured Blazer",
    price: 15990,
    originalPrice: 19990,
    image: product5,
    category: "men",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Navy"],
    description:
      "A statement blazer with structured shoulders and a tailored silhouette. Crafted for those who lead.",
    badge: "Limited Edition",
    inStock: true,
  },
  {
    id: "6",
    name: "Noir Evening Dress",
    price: 18990,
    image: product6,
    category: "women",
    sizes: ["XS", "S", "M", "L"],
    colors: ["Black"],
    description:
      "A captivating evening dress with flowing chiffon and a plunging neckline. Designed to turn heads.",
    badge: "Jhakkas Drop",
    inStock: true,
  },
];

export function formatPrice(price: number): string {
  return `৳${price.toLocaleString()}`;
}
