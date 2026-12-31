import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAdmin } from "@/hooks/use-admin";
import { useWishlist } from "@/hooks/use-wishlist";
import { mongo } from "@/integrations/mongodb/client";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
// ProductCard removed — wishlist has its own page
import { User, Package, Heart, MapPin, LogOut, Shield, ChevronDown, ChevronUp } from "lucide-react";
import type { Tables } from "@/integrations/mongodb/types";
import { getOrderItems } from "@/lib/order-items";

interface AccountSearch {
  tab?: string;
}

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My Account — Jhakkas" },
      { name: "description", content: "Manage your Jhakkas account, orders, and preferences." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): AccountSearch => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
  component: AccountPage,
});

interface Profile {
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  address: string | null;
}

type Order = Tables<"orders">;

function formatPrice(p: number) {
  return `৳${p.toLocaleString()}`;
}

function AccountPage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { isAdmin } = useAdmin();
  const { items: wishlistItems } = useWishlist();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState(search.tab || "profile");
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  // wishlist now lives on /wishlist page

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (search.tab) setActiveTab(search.tab);
  }, [search.tab]);

  useEffect(() => {
    if (!user) return;
    mongo
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setProfile(data);
          setFullName(data.full_name || "");
          setPhone(data.phone || "");
          setAddress(data.address || "");
        }
      });
    mongo
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setOrders(data || []);
      });
  }, [user]);

  // Wishlist products are loaded on the dedicated /wishlist page.

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    await mongo
      .from("profiles")
      .update({ full_name: fullName, phone, address })
      .eq("user_id", user.id);
    setProfile((p) => (p ? { ...p, full_name: fullName, phone, address } : p));
    setEditing(false);
    setSaving(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/" });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  const totalSpent = orders.reduce((s, o) => s + (o.total || 0), 0);

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "orders", label: `Orders (${orders.length})`, icon: Package },
    { id: "addresses", label: "Addresses", icon: MapPin },
  ];

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    shipped: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 pb-12 bg-card text-card-foreground border-b border-border">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="eyebrow text-blu mb-3">My Account</p>
          <h1 className="display-xl text-foreground mb-2">{profile?.full_name || "Welcome"}</h1>
          <p className="text-sm text-muted-foreground font-light">{user.email || user.phone}</p>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto mt-10">
            <div className="text-center">
              <p className="font-display text-3xl text-foreground">{orders.length}</p>
              <p className="eyebrow text-muted-foreground mt-1">Orders</p>
            </div>
            <div className="text-center border-x border-border">
              <p className="font-display text-3xl text-foreground">{wishlistItems.length}</p>
              <p className="eyebrow text-muted-foreground mt-1">Saved</p>
            </div>
            <div className="text-center">
              <p className="font-display text-3xl text-foreground">{formatPrice(totalSpent)}</p>
              <p className="eyebrow text-muted-foreground mt-1">Spent</p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="md:col-span-1">
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase font-light transition-all text-left ${
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  <tab.icon size={14} strokeWidth={1.6} />
                  {tab.label}
                </button>
              ))}
              <Link
                to="/wishlist"
                className="w-full flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase font-light text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <Heart size={14} strokeWidth={1.6} />
                Wishlist ({wishlistItems.length})
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="w-full flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase font-light text-gold hover:bg-gold/10 transition-colors"
                >
                  <Shield size={14} strokeWidth={1.6} />
                  Admin Panel
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase font-light text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut size={14} strokeWidth={1.6} />
                Sign Out
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="md:col-span-3">
            {activeTab === "profile" && (
              <div className="bg-card border border-border p-6 md:p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="display-md text-foreground">Profile Details</h2>
                  {!editing && (
                    <button onClick={() => setEditing(true)} className="btn-ghost-luxury">
                      Edit
                    </button>
                  )}
                </div>

                {editing ? (
                  <div className="space-y-4">
                    <div>
                      <label className="eyebrow text-muted-foreground mb-2 block">Full Name</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                      />
                    </div>
                    <div>
                      <label className="eyebrow text-muted-foreground mb-2 block">Phone</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                        placeholder="+880 1XXX-XXX-XXX"
                      />
                    </div>
                    <div>
                      <label className="eyebrow text-muted-foreground mb-2 block">Address</label>
                      <textarea
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        rows={3}
                        className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors resize-none"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="btn-dark-luxury disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </button>
                      <button onClick={() => setEditing(false)} className="btn-outline-luxury">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[
                      { label: "Name", value: profile?.full_name },
                      { label: "Email", value: user.email },
                      { label: "Sign-in phone", value: user.phone },
                      { label: "Phone", value: profile?.phone },
                      { label: "Address", value: profile?.address },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex justify-between py-3 border-b border-border"
                      >
                        <span className="eyebrow text-muted-foreground">{row.label}</span>
                        <span className="text-sm text-foreground font-light">
                          {row.value || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "orders" && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-card border border-border p-6 md:p-8 text-center py-16">
                    <Package size={40} className="mx-auto text-muted-foreground/30 mb-4" />
                    <h3 className="display-md text-foreground mb-2">No Orders Yet</h3>
                    <p className="text-sm text-muted-foreground mb-6 font-light">
                      Your order history will appear here.
                    </p>
                    <Link to="/shop" className="btn-luxury">
                      Start Shopping
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => {
                    const isOpen = expandedOrder === order.id;
                    const items = getOrderItems(order.items);
                    return (
                      <div key={order.id} className="bg-card border border-border">
                        <button
                          type="button"
                          onClick={() => setExpandedOrder(isOpen ? null : order.id)}
                          className="w-full flex items-center justify-between p-5 text-left hover:bg-secondary/30 transition-colors"
                        >
                          <div>
                            <p className="text-xs font-mono text-muted-foreground">
                              #{order.id.slice(0, 8).toUpperCase()}
                            </p>
                            <p className="text-sm font-light mt-1">
                              {new Date(order.created_at).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <span
                                className={`inline-block px-2.5 py-1 text-[10px] tracking-wider uppercase rounded ${statusColors[order.status] || "bg-secondary"}`}
                              >
                                {order.status}
                              </span>
                              <p className="font-display text-lg mt-1">
                                {formatPrice(order.total)}
                              </p>
                            </div>
                            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="border-t border-border p-5 space-y-5 text-sm">
                            {/* Items */}
                            <div>
                              <p className="eyebrow text-muted-foreground mb-2">
                                Items ({items.length})
                              </p>
                              <div className="space-y-2">
                                {items.map((it, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center justify-between border-b border-border/60 pb-2"
                                  >
                                    <div>
                                      <p className="text-foreground">{it.name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {[it.size, it.color].filter(Boolean).join(" / ")} · Qty{" "}
                                        {it.quantity}
                                      </p>
                                    </div>
                                    <p className="text-foreground">
                                      {formatPrice((it.price || 0) * (it.quantity || 0))}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Shipping & Payment */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                              <div>
                                <p className="eyebrow text-muted-foreground mb-1">Ship to</p>
                                <p className="text-foreground">{order.customer_name}</p>
                                <p className="text-muted-foreground">{order.customer_phone}</p>
                                {order.customer_email && (
                                  <p className="text-muted-foreground">{order.customer_email}</p>
                                )}
                                <p className="text-muted-foreground mt-1">
                                  {order.shipping_address}
                                </p>
                              </div>
                              <div>
                                <p className="eyebrow text-muted-foreground mb-1">Payment</p>
                                <p className="text-foreground uppercase">{order.payment_method}</p>
                                {order.coupon_code && (
                                  <p className="text-muted-foreground mt-1">
                                    Coupon:{" "}
                                    <span className="text-foreground">{order.coupon_code}</span>
                                  </p>
                                )}
                                {order.notes && (
                                  <>
                                    <p className="eyebrow text-muted-foreground mt-3 mb-1">Notes</p>
                                    <p className="text-muted-foreground">{order.notes}</p>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Summary */}
                            <div className="border-t border-border pt-4 space-y-1.5 text-muted-foreground">
                              <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span>{formatPrice(order.subtotal)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Shipping</span>
                                <span>{formatPrice(order.shipping_fee)}</span>
                              </div>
                              {order.discount_amount > 0 && (
                                <div className="flex justify-between text-blu">
                                  <span>Discount</span>
                                  <span>-{formatPrice(order.discount_amount)}</span>
                                </div>
                              )}
                              <div className="flex justify-between text-foreground font-semibold pt-2 border-t border-border/60">
                                <span>Total</span>
                                <span>{formatPrice(order.total)}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === "addresses" && (
              <div className="bg-card border border-border p-6 md:p-8">
                <h2 className="display-md text-foreground mb-6">Default Address</h2>
                {profile?.address ? (
                  <div className="p-4 border border-border bg-cream/40">
                    <p className="text-sm font-light leading-relaxed">{profile.address}</p>
                    <p className="text-xs text-muted-foreground mt-2">{profile.phone}</p>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <MapPin size={32} className="mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground mb-6 font-light">
                      No saved address yet.
                    </p>
                    <button
                      onClick={() => {
                        setActiveTab("profile");
                        setEditing(true);
                      }}
                      className="btn-outline-luxury"
                    >
                      Add Address
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
