import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { mongo } from "@/integrations/mongodb/client";
import { useState, useEffect, useRef } from "react";
import { Tag, Check, X } from "lucide-react";
import { toast } from "sonner";
import { BD_DIVISIONS, deliveryZoneFor } from "@/lib/bd-divisions";
import { useSiteSettings } from "@/hooks/use-site-settings";
import { hasMetaPixelConsent, trackMetaEvent } from "@/lib/meta-pixel";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Jhakkas" },
      { name: "description", content: "Complete your order at Jhakkas." },
    ],
  }),
  component: CheckoutPage,
});

function formatPrice(price: number) {
  return `৳${price.toLocaleString()}`;
}

interface AppliedCoupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  discount_amount: number;
}

function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCart();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [division, setDivision] = useState("");
  const [postcode, setPostcode] = useState("");
  const [deliveryZone, setDeliveryZone] = useState<"inside" | "outside">("outside");
  const paymentMethod = "cod";
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const checkoutEventSent = useRef(false);

  // Coupon
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/login", search: { redirect: "/checkout" } as never });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user?.email) setEmail(user.email);
  }, [user?.email]);

  useEffect(() => {
    if (user?.phone) setPhone(user.phone);
  }, [user?.phone]);

  useEffect(() => {
    if (!division) {
      setDeliveryZone("outside");
      return;
    }
    setDeliveryZone(deliveryZoneFor(division));
  }, [division]);

  const { settings } = useSiteSettings();
  const baseShipping = deliveryZone === "inside" ? 80 : 150;
  const freeThreshold = parseInt(settings.free_shipping_threshold || "0", 10) || 0;
  const isFreeShipping = freeThreshold > 0 && totalPrice >= freeThreshold;
  const shippingFee = isFreeShipping ? 0 : baseShipping;
  const discountAmount = appliedCoupon?.discount_amount || 0;
  const finalTotal = Math.max(0, totalPrice + shippingFee - discountAmount);

  useEffect(() => {
    if (items.length === 0 || checkoutEventSent.current) return;
    checkoutEventSent.current = true;
    trackMetaEvent("InitiateCheckout", {
      content_ids: items.map((item) => item.productId),
      content_type: "product",
      num_items: items.reduce((sum, item) => sum + item.quantity, 0),
      value: totalPrice,
      currency: "BDT",
    });
  }, [items, totalPrice]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    if (!user) {
      setCouponError("Please log in to apply a coupon");
      return;
    }
    setCouponLoading(true);
    setCouponError("");
    try {
      const code = couponCode.trim().toUpperCase();
      const { data, error } = await mongo.rpc("validate_coupon", {
        _code: code,
        _order_amount: totalPrice,
      });

      if (error) {
        setCouponError(error.message || error.details || "Could not validate coupon");
        return;
      }
      const row = Array.isArray(data) ? data[0] : null;
      if (!row) {
        setCouponError("Invalid, expired, or minimum order not met");
        return;
      }
      setAppliedCoupon({
        id: row.id,
        code: row.code,
        discount_type: row.discount_type,
        discount_value: row.discount_value,
        discount_amount: row.discount_amount,
      });
      setCouponCode("");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!user) {
      navigate({ to: "/login", search: { redirect: "/checkout" } as never });
      return;
    }
    setLoading(true);
    try {
      const orderItems = items.map((i) => ({
        productId: i.productId,
        name: i.name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      }));
      const fullAddress = [street, city, division, postcode]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(", ");

      // Server-side validated order placement (prices, stock, coupon all recomputed in DB)
      const { data: orderId, error: rpcError } = await mongo.rpc(
        "place_order" as never,
        {
          _items: orderItems,
          _customer_name: name,
          _customer_phone: phone,
          _customer_email: email || null,
          _shipping_address: fullAddress,
          _payment_method: paymentMethod,
          _notes: notes || null,
          _shipping_fee: shippingFee,
          _coupon_code: appliedCoupon?.code || null,
        } as never,
      );

      if (rpcError || !orderId) {
        console.error("Order failed:", rpcError);
        const raw =
          `${rpcError?.message || ""} ${rpcError?.details || ""} ${rpcError?.hint || ""}`.toLowerCase();
        let friendly = "Sorry, we couldn't place your order. Please try again in a moment.";
        let description: string | undefined;

        if (raw.includes("insufficient stock") || raw.includes("out of stock")) {
          // Extract product name from message like "Insufficient stock for zip hoodie (size M)"
          const match = (rpcError?.message || "").match(/for ([^()]+?)(?:\s*\(([^)]+)\))?$/i);
          const productName = match?.[1]?.trim();
          const variant = match?.[2]?.trim();
          friendly = "Sorry, this item just sold out 😔";
          description = productName
            ? `"${productName}"${variant ? ` (${variant})` : ""} doesn't have enough stock for the quantity in your cart. Please reduce the quantity or remove it to continue.`
            : "One of the items in your cart doesn't have enough stock. Please review your cart and try again.";
        } else if (raw.includes("authentication required")) {
          friendly = "Please sign in to place your order.";
        } else if (raw.includes("cart is empty")) {
          friendly = "Your cart is empty.";
        } else if (raw.includes("missing required fields")) {
          friendly = "Please fill in all required delivery details.";
        } else if (raw.includes("invalid payment method")) {
          friendly = "Please select a valid payment method.";
        } else if (raw.includes("invalid quantity") || raw.includes("too many items")) {
          friendly = "Invalid quantity in your cart. Please review and try again.";
        } else if (raw.includes("product not found")) {
          friendly =
            "One of the products in your cart is no longer available. Please remove it and try again.";
        } else if (raw.includes("product out of stock")) {
          friendly = "An item in your cart is out of stock. Please remove it to continue.";
        } else if (raw.includes("network") || raw.includes("fetch")) {
          friendly = "Connection problem. Please check your internet and try again.";
        }

        toast.error(friendly, description ? { description } : undefined);
        return;
      }

      if (hasMetaPixelConsent()) {
        void (async () => {
          try {
            const { data, error } = await mongo
              .from("orders")
              .select("total")
              .eq("id", String(orderId))
              .single();
            if (error || !data) {
              console.error("Could not read completed order value for Meta Pixel", error);
              return;
            }
            trackMetaEvent("Purchase", {
              content_ids: items.map((item) => item.productId),
              content_type: "product",
              num_items: items.reduce((sum, item) => sum + item.quantity, 0),
              value: data.total,
              currency: "BDT",
              order_id: String(orderId),
            });
          } catch (error) {
            console.error("Could not report completed order to Meta Pixel", error);
          }
        })();
      }

      // Send Telegram order notification without blocking or changing checkout success.
      mongo.functions
        .invoke("notify-order", {
          body: {
            orderId: orderId as unknown as string,
            customerName: name,
            customerPhone: phone,
            customerEmail: email || null,
            address: { street, city, division, postcode },
            paymentMethod,
            notes: notes || null,
            subtotal: totalPrice,
            shippingFee,
            discountAmount,
            couponCode: appliedCoupon?.code || null,
            total: finalTotal,
            items: items.map((i) => ({
              name: i.name,
              size: i.size,
              color: i.color,
              quantity: i.quantity,
              price: i.price,
            })),
          },
        })
        .catch((err) => console.error("Telegram notify failed:", err));

      clearCart();
      setSuccess(true);
    } catch (err) {
      console.error("Checkout failed:", err);
      const msg = err instanceof Error ? err.message : "Checkout failed. Please try again.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <section className="pt-28 md:pt-32 pb-24">
          <div className="max-w-md mx-auto px-6 text-center">
            <p className="eyebrow text-muted-foreground mb-4">Authenticating</p>
            <h1 className="display-md text-foreground">Please wait…</h1>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <section className="pt-28 md:pt-32 pb-24">
          <div className="max-w-md mx-auto px-6 text-center">
            <div className="w-20 h-20 bg-gold/15 rounded-full flex items-center justify-center mx-auto mb-8 border border-gold/30">
              <Check size={28} className="text-gold" strokeWidth={1.5} />
            </div>
            <p className="eyebrow text-gold mb-4">Confirmed</p>
            <h1 className="display-xl text-foreground mb-4">Order Placed</h1>
            <div className="sep-line my-6" />
            <p className="text-sm text-muted-foreground mb-10 leading-relaxed font-light">
              Thank you for your order. Our team will contact you shortly to confirm the details.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button onClick={() => navigate({ to: "/shop" })} className="btn-luxury">
                Continue Shopping
              </button>
              <button
                onClick={() => navigate({ to: "/track" })}
                className="btn-luxury bg-secondary text-secondary-foreground border-border hover:bg-card"
              >
                Track Your Order
              </button>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 pb-12 bg-card text-card-foreground border-b border-border">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="eyebrow text-gold mb-4">Checkout</p>
          <h1 className="display-xl text-foreground">Complete Your Order</h1>
          <div className="sep-line mt-6" />
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-12">
        {items.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground font-light">Your cart is empty.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-6">
              <h2 className="display-md text-foreground mb-4">Shipping Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="eyebrow text-muted-foreground mb-2 block">Full Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  />
                </div>
                <div>
                  <label className="eyebrow text-muted-foreground mb-2 block">Phone *</label>
                  <div className="flex items-center border border-border focus-within:border-gold transition-colors">
                    <span className="px-3 py-3 text-sm text-muted-foreground border-r border-border select-none">
                      +88
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={phone.startsWith("+88") ? phone.slice(3) : phone}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
                        setPhone("+88" + digits);
                      }}
                      required
                      maxLength={11}
                      pattern="[0-9]{11}"
                      title="Enter 11 digits"
                      placeholder="01XXXXXXXXX"
                      className="flex-1 px-3 py-3 bg-transparent text-sm focus:outline-none"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                />
              </div>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">
                  Street / House / Road *
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  placeholder="House 12, Road 5"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="eyebrow text-muted-foreground mb-2 block">City / Area *</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                    placeholder="Gulshan"
                  />
                </div>
                <div>
                  <label className="eyebrow text-muted-foreground mb-2 block">Division *</label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  >
                    <option value="">Select Division</option>
                    {BD_DIVISIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">Postcode</label>
                <input
                  type="text"
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  placeholder="1212"
                />
              </div>

              <h2 className="display-md text-foreground pt-4 mb-4">Delivery Zone</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div
                  className={`p-4 border transition-colors ${deliveryZone === "inside" ? "border-gold bg-gold/5" : "border-border"}`}
                >
                  <p className="text-sm font-light text-foreground">Inside Dhaka</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Automatically selected when Division is Dhaka
                  </p>
                  <p className="text-sm font-mono text-foreground mt-3">৳80</p>
                </div>
                <div
                  className={`p-4 border transition-colors ${deliveryZone === "outside" ? "border-gold bg-gold/5" : "border-border"}`}
                >
                  <p className="text-sm font-light text-foreground">Outside Dhaka</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Automatically selected for all other divisions
                  </p>
                  <p className="text-sm font-mono text-foreground mt-3">৳150</p>
                </div>
              </div>

              <h2 className="display-md text-foreground pt-4 mb-4">Payment Method</h2>
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-4 border border-gold bg-gold/5">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked
                    readOnly
                    className="accent-gold"
                  />
                  <span className="text-sm font-light text-foreground">Cash on Delivery</span>
                </label>
              </div>

              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">
                  Order Notes (optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors resize-none"
                />
              </div>
            </div>

            {/* Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card text-card-foreground p-6 border border-border sticky top-24">
                <h3 className="eyebrow mb-6">Order Summary</h3>
                <div className="space-y-3 mb-6 max-h-60 overflow-y-auto scrollbar-thin">
                  {items.map((item) => (
                    <div
                      key={`${item.productId}-${item.size}-${item.color}`}
                      className="flex justify-between text-sm font-light"
                    >
                      <span className="text-muted-foreground">
                        {item.name} × {item.quantity}
                      </span>
                      <span>{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div className="border-t border-border pt-4 mb-4">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between p-3 bg-gold/10 border border-gold/30">
                      <div className="flex items-center gap-2">
                        <Tag size={14} className="text-gold" />
                        <div>
                          <p className="text-xs font-mono font-semibold text-foreground">
                            {appliedCoupon.code}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            −{formatPrice(appliedCoupon.discount_amount)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="eyebrow text-muted-foreground mb-2 block">
                        Coupon Code
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          placeholder="ENTER CODE"
                          className="flex-1 px-3 py-2 bg-transparent border border-border text-xs uppercase font-mono focus:outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          onClick={applyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          className="px-4 py-2 bg-primary text-primary-foreground text-[10px] tracking-[0.2em] uppercase hover:bg-gold hover:text-primary transition-colors disabled:opacity-50"
                        >
                          {couponLoading ? "..." : "Apply"}
                        </button>
                      </div>
                      {couponError && (
                        <p className="text-xs text-destructive mt-2">{couponError}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="border-t border-border pt-4 space-y-2 text-sm font-light">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Shipping ({deliveryZone === "inside" ? "Inside Dhaka" : "Outside Dhaka"})
                    </span>
                    {isFreeShipping ? (
                      <span className="text-gold tracking-wider uppercase text-xs">Free</span>
                    ) : (
                      <span className="text-foreground">{formatPrice(shippingFee)}</span>
                    )}
                  </div>
                  {!isFreeShipping && freeThreshold > 0 && (
                    <p className="text-[11px] text-muted-foreground -mt-1">
                      Add {formatPrice(freeThreshold - totalPrice)} more for free shipping.
                    </p>
                  )}
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-gold">
                      <span>Discount</span>
                      <span>−{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-3 flex justify-between font-medium text-base">
                    <span>Total</span>
                    <span className="font-display text-xl">{formatPrice(finalTotal)}</span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-luxury w-full mt-6 disabled:opacity-50"
                >
                  {loading ? "Placing Order..." : "Place Order"}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      <Footer />
    </div>
  );
}
