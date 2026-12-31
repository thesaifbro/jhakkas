import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/hooks/use-cart";
import { Minus, Plus, X, ShoppingBag, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Cart — Jhakkas" },
      { name: "description", content: "Your shopping cart at Jhakkas." },
    ],
  }),
  component: CartPage,
});

function formatPrice(price: number) {
  return `৳${price.toLocaleString()}`;
}

function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, totalItems } = useCart();

  const shippingFee = totalPrice >= 5000 ? 0 : 120;

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 pb-12 bg-cream">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-xs letter-wide text-gold mb-3">Your Bag</p>
          <h1 className="font-serif text-4xl md:text-5xl text-foreground mb-2">Shopping Cart</h1>
          <p className="text-sm text-muted-foreground">
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-12">
        {items.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag size={48} className="mx-auto text-muted-foreground/30 mb-4" />
            <h2 className="font-serif text-2xl text-foreground mb-2">Your Cart is Empty</h2>
            <p className="text-sm text-muted-foreground mb-8">Discover our collection.</p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-10 py-4 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors"
            >
              Continue Shopping <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Items */}
            <div className="lg:col-span-2 space-y-0">
              <div className="border-b border-border pb-3 mb-6 hidden md:grid grid-cols-12 text-xs letter-wide text-muted-foreground">
                <span className="col-span-6">Product</span>
                <span className="col-span-2 text-center">Quantity</span>
                <span className="col-span-3 text-right">Total</span>
                <span className="col-span-1" />
              </div>
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="grid grid-cols-12 gap-4 items-center py-6 border-b border-border"
                >
                  <div className="col-span-12 md:col-span-6 flex gap-4">
                    <div className="w-20 h-24 bg-secondary flex-shrink-0">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-foreground">{item.name}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Size: {item.size} · Color: {item.color}
                      </p>
                      <p className="text-sm text-foreground mt-1">{formatPrice(item.price)}</p>
                    </div>
                  </div>
                  <div className="col-span-6 md:col-span-2 flex justify-center">
                    <div className="inline-flex items-center border border-border">
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        className="w-8 h-8 flex items-center justify-center hover:bg-secondary transition-colors"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-8 h-8 flex items-center justify-center text-xs border-x border-border">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.size, item.color, item.quantity + 1)
                        }
                        className="w-8 h-8 flex items-center justify-center hover:bg-secondary transition-colors"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="col-span-4 md:col-span-3 text-right text-sm text-foreground">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                  <div className="col-span-2 md:col-span-1 text-right">
                    <button
                      onClick={() => removeItem(item.productId, item.size, item.color)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="lg:col-span-1">
              <div className="bg-cream p-6 border border-border sticky top-24">
                <h3 className="text-xs letter-wide mb-6">Order Summary</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">{formatPrice(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="text-foreground">
                      {shippingFee === 0 ? "Free" : formatPrice(shippingFee)}
                    </span>
                  </div>
                  <div className="border-t border-border pt-3 flex justify-between font-medium">
                    <span>Total</span>
                    <span>{formatPrice(totalPrice + shippingFee)}</span>
                  </div>
                </div>
                <Link
                  to="/checkout"
                  className="w-full mt-6 flex items-center justify-center gap-2 py-4 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors"
                >
                  Checkout <ArrowRight size={14} />
                </Link>
                <Link
                  to="/shop"
                  className="block text-center mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
