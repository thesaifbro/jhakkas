import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { mongo } from "@/integrations/mongodb/client";
import { ArrowLeft, Search, Package, CheckCircle2, Truck, Clock, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/track")({
  head: () => ({
    meta: [
      { title: "Track Your Order — Jhakkas" },
      {
        name: "description",
        content:
          "Track your Jhakkas order using your order ID and email or phone — no login needed.",
      },
    ],
  }),
  component: TrackPage,
});

interface TrackedOrder {
  id: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_address: string;
  payment_method: string;
  items: Array<{ name: string; price: number; size?: string; color?: string; quantity: number }>;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  total: number;
  coupon_code: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_STEPS = ["pending", "confirmed", "shipped", "delivered"];

function statusIcon(status: string) {
  switch (status) {
    case "delivered":
      return <CheckCircle2 size={20} className="text-blu" />;
    case "shipped":
      return <Truck size={20} className="text-blu" />;
    case "cancelled":
      return <XCircle size={20} className="text-destructive" />;
    case "confirmed":
      return <Package size={20} className="text-blu" />;
    default:
      return <Clock size={20} className="text-blu" />;
  }
}

function TrackPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [searched, setSearched] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = query.trim();
    if (!value) {
      toast.error("Enter your order ID, email, or phone number.");
      return;
    }

    const normalizedPhone = value.replace(/\D/g, "");
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    const isPhone = !isEmail && normalizedPhone.length >= 6;
    const oid = isEmail || isPhone ? null : value;
    const em = isEmail ? value : null;
    const ph = isPhone ? value : null;

    setLoading(true);
    setSearched(true);
    setOrder(null);
    try {
      const { data, error } = await mongo.rpc("track_order", {
        _order_id: oid || undefined,
        _email: em || undefined,
        _phone: ph || undefined,
      });
      if (error) throw error;
      const found = (data && data[0]) || null;
      if (!found) {
        toast.error("No order found. Double-check your details.");
      } else {
        setOrder(found as TrackedOrder);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not look up order.");
    } finally {
      setLoading(false);
    }
  };

  const currentStepIndex = order ? STATUS_STEPS.indexOf(order.status) : -1;
  const isCancelled = order?.status === "cancelled";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-32 md:pt-40 pb-20">
        <div className="max-w-3xl mx-auto px-6 lg:px-10">
          <div className="text-center mb-10">
            <p className="eyebrow text-blu mb-3">Order tracking</p>
            <h1 className="display-lg text-foreground">Track Your Order</h1>
            <p className="text-sm text-muted-foreground mt-3 max-w-md mx-auto">
              Enter <span className="text-foreground font-medium">any one</span> of the fields below
              — order ID, email, or phone. No account needed.
            </p>
          </div>

          <div className="bg-card border border-border rounded-none p-5 md:p-7 space-y-5">
            {!order ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block font-mono-street text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">
                    Order ID / Email / Phone
                  </label>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter order ID, email, or phone number"
                    className="w-full px-4 py-3 bg-background border border-border rounded-none text-foreground placeholder:text-muted-foreground/50 focus:border-blu focus:outline-none transition-colors"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-street w-full justify-center disabled:opacity-60 disabled:cursor-not-allowed !rounded-none"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Looking up…
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Search size={16} strokeWidth={2.4} /> Track order
                    </span>
                  )}
                </button>
                <p className="text-[11px] text-muted-foreground text-center pt-1">
                  One box is enough — enter any one detail and we’ll find the latest matching order.
                </p>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setOrder(null);
                    setSearched(false);
                  }}
                  className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft size={14} /> Back
                </button>

                {/* Result */}
                <div className="border-t border-border pt-5 animate-fade-up max-h-[46vh] overflow-y-auto pr-1">
                  <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
                    <div>
                      <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">
                        Order #{order.id.substring(0, 8)}
                      </p>
                      <h2 className="display-md text-foreground capitalize flex items-center gap-2">
                        {statusIcon(order.status)} {order.status}
                      </h2>
                      <p className="text-sm text-muted-foreground mt-2">
                        Placed on {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">
                        Total
                      </p>
                      <p className="display-md text-blu">৳{order.total.toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Status timeline */}
                  {!isCancelled && (
                    <div className="mb-8">
                      <div className="flex items-center justify-between gap-2">
                        {STATUS_STEPS.map((step, i) => {
                          const reached = i <= currentStepIndex;
                          return (
                            <div key={step} className="flex-1 flex flex-col items-center">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                                  reached
                                    ? "bg-blu border-blu text-ink"
                                    : "bg-background border-border text-muted-foreground"
                                }`}
                              >
                                {reached ? <CheckCircle2 size={16} /> : <Clock size={14} />}
                              </div>
                              <span
                                className={`mt-2 text-[10px] font-mono-street tracking-[0.15em] uppercase ${
                                  reached ? "text-foreground" : "text-muted-foreground/60"
                                }`}
                              >
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="relative h-1 bg-border rounded-full mt-[-22px] mx-4 -z-10">
                        <div
                          className="h-full bg-blu rounded-full transition-all"
                          style={{
                            width: `${
                              currentStepIndex >= 0
                                ? (currentStepIndex / (STATUS_STEPS.length - 1)) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {isCancelled && (
                    <div className="mb-8 p-4 bg-destructive/10 border border-destructive/30 rounded-lg text-sm text-destructive">
                      This order was cancelled.
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-3 mb-6">
                    <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                      Items
                    </p>
                    {order.items.map((it, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between border-b border-border/60 pb-3"
                      >
                        <div>
                          <p className="text-foreground text-sm">{it.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {[it.size, it.color].filter(Boolean).join(" / ")} · Qty {it.quantity}
                          </p>
                        </div>
                        <p className="text-foreground text-sm">
                          ৳{(it.price * it.quantity).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Shipping */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">
                        Ship to
                      </p>
                      <p className="text-foreground">{order.customer_name}</p>
                      <p className="text-muted-foreground">{order.customer_phone}</p>
                      <p className="text-muted-foreground">{order.shipping_address}</p>
                    </div>
                    <div>
                      <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">
                        Summary
                      </p>
                      <div className="space-y-1 text-muted-foreground">
                        <div className="flex justify-between">
                          <span>Subtotal</span>
                          <span>৳{order.subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Shipping</span>
                          <span>৳{order.shipping_fee.toLocaleString()}</span>
                        </div>
                        {order.discount_amount > 0 && (
                          <div className="flex justify-between text-blu">
                            <span>Discount</span>
                            <span>-৳{order.discount_amount.toLocaleString()}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-foreground font-semibold pt-1 border-t border-border/60">
                          <span>Total</span>
                          <span>৳{order.total.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {searched && !loading && !order && (
              <div className="border-t border-border pt-5 text-center text-sm text-muted-foreground">
                No matching order found. Please check the detail you entered and try again.
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
