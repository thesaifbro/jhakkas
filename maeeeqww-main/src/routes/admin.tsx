import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { useAdmin } from "@/hooks/use-admin";
import { mongo } from "@/integrations/mongodb/client";
import { useState, useEffect, useCallback } from "react";
import type { Tables } from "@/integrations/mongodb/types";
import { invalidateSiteSettings } from "@/hooks/use-site-settings";
import { MultiImageUpload } from "@/components/MultiImageUpload";
import { ImageUpload } from "@/components/ImageUpload";
import { VideoUpload } from "@/components/VideoUpload";
import { VariantStockGrid } from "@/components/VariantStockGrid";
import { StockTab } from "@/components/admin/StockTab";
import { MetaAdsTab } from "@/components/admin/MetaAdsTab";
import { ReviewsTab } from "@/components/admin/ReviewsTab";
import { FlashSalesTab } from "@/components/admin/FlashSalesTab";
import { SupportChatTab } from "@/components/admin/SupportChatTab";
import { CategoriesTab } from "@/components/admin/CategoriesTab";
import { SizeGuideTab } from "@/components/admin/SizeGuideTab";
import { invalidateCategories, useCategories } from "@/hooks/use-categories";
import { BrandLogo } from "@/components/BrandLogo";
import { getOrderItems } from "@/lib/order-items";
import {
  Package,
  ShoppingCart,
  Users,
  Settings,
  Plus,
  Pencil,
  Trash2,
  Shield,
  LayoutDashboard,
  ChevronDown,
  ChevronUp,
  X,
  Save,
  BarChart3,
  Tag,
  Home,
  Image as ImageIcon,
  Menu,
  ArrowLeft,
  ExternalLink,
  Palette,
  Phone,
  Share2,
  Type,
  Boxes,
  Star,
  Zap,
  Sparkles,
  MessageCircle,
  Layers,
  Ruler,
  UserCog,
  Search,
  Megaphone,
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin Panel — Jhakkas" }],
  }),
  component: AdminPage,
});

type Product = Tables<"products">;
type Order = Tables<"orders">;

function formatPrice(price: number) {
  return `৳${price.toLocaleString()}`;
}

function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isModerator, isStaff, loading: adminLoading } = useAdmin();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [user, authLoading, navigate]);

  useEffect(() => {
    return () => invalidateCategories();
  }, []);

  if (authLoading || adminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="font-serif text-4xl mb-4">Access Denied</h1>
          <p className="text-sm text-muted-foreground mb-6">You don't have admin access.</p>
          <Link to="/" className="text-xs letter-wide text-gold">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const allTabs = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, staff: true },
    { id: "products", label: "Products", icon: Package, staff: false },
    { id: "categories", label: "Categories", icon: Layers, staff: false },
    { id: "stock", label: "Stock", icon: Boxes, staff: false },
    { id: "meta-ads", label: "Meta Ads & Catalog", icon: Megaphone, staff: false },
    { id: "orders", label: "Orders", icon: ShoppingCart, staff: true },
    { id: "reviews", label: "Reviews", icon: Star, staff: true },
    { id: "support", label: "Support Chat", icon: MessageCircle, staff: true },
    { id: "flash-sales", label: "Flash Sales", icon: Zap, staff: false },
    { id: "coupons", label: "Coupons", icon: Tag, staff: false },
    { id: "size-guide", label: "Size Guide", icon: Ruler, staff: false },
    { id: "customers", label: "Customers", icon: Users, staff: true },
    { id: "roles", label: "Roles & Staff", icon: UserCog, staff: false },
    { id: "appearance", label: "Appearance", icon: ImageIcon, staff: false },
    { id: "settings", label: "Settings", icon: Settings, staff: false },
  ];

  const tabs = isAdmin ? allTabs : allTabs.filter((t) => t.staff);

  // If a moderator landed on a forbidden tab, snap back to dashboard
  if (!tabs.find((t) => t.id === activeTab)) {
    setTimeout(() => setActiveTab("dashboard"), 0);
  }

  const activeLabel = tabs.find((t) => t.id === activeTab)?.label || "Dashboard";

  return (
    <div className="min-h-screen bg-secondary/30 flex">
      {/* ===== Desktop Sidebar ===== */}
      <aside className="w-72 bg-black text-white min-h-screen p-7 hidden md:flex md:flex-col fixed left-0 top-0 bottom-0 z-40 overflow-y-auto">
        <div className="mb-10">
          <Link to="/" className="block" aria-label="Jhakkas homepage">
            <BrandLogo compact variant="dark" className="h-12 w-auto" />
          </Link>
          <p className="text-[10px] tracking-[0.3em] uppercase text-gold/80 mt-1">
            {isAdmin ? "Admin Panel" : "Moderator Panel"}
          </p>
        </div>

        <nav className="space-y-1 flex-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-[12px] tracking-[0.15em] uppercase font-light transition-all duration-300 text-left rounded-sm ${
                activeTab === tab.id
                  ? "bg-gold text-black shadow-[0_4px_20px_-8px_oklch(0.78_0.15_85)]"
                  : "text-white/65 hover:text-white hover:bg-white/5"
              }`}
            >
              <tab.icon size={15} strokeWidth={1.6} />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="pt-8 border-t border-white/10 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase text-white/60 hover:text-gold hover:bg-white/5 transition-all duration-300 rounded-sm group"
          >
            <ArrowLeft
              size={14}
              strokeWidth={1.6}
              className="group-hover:-translate-x-0.5 transition-transform"
            />
            Back to Homepage
          </Link>
          <Link
            to="/shop"
            className="flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase text-white/60 hover:text-gold hover:bg-white/5 transition-all duration-300 rounded-sm"
          >
            <ExternalLink size={14} strokeWidth={1.6} />
            View Store
          </Link>
        </div>
      </aside>

      {/* ===== Mobile Top Bar ===== */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-black text-white px-5 h-14 flex items-center justify-between border-b border-white/10">
        <button
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open menu"
          className="text-white/80"
        >
          <Menu size={20} strokeWidth={1.6} />
        </button>
        <div className="text-center">
          <BrandLogo compact variant="dark" className="h-9 w-auto mx-auto" />
          <p className="text-[8px] tracking-[0.3em] uppercase text-gold/80">{activeLabel}</p>
        </div>
        <Link to="/" aria-label="Back to home" className="text-gold">
          <Home size={18} strokeWidth={1.6} />
        </Link>
      </div>

      {/* ===== Mobile Drawer ===== */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-0 z-[60] flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-[78%] max-w-xs bg-black text-white p-7 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between mb-10">
              <div>
                <BrandLogo compact variant="dark" className="h-10 w-auto" />
                <p className="text-[10px] tracking-[0.3em] uppercase text-gold/80 mt-1">
                  {isAdmin ? "Admin Panel" : "Moderator Panel"}
                </p>
              </div>
              <button onClick={() => setMobileNavOpen(false)} className="text-white/60">
                <X size={20} />
              </button>
            </div>
            <nav className="space-y-1 flex-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-[12px] tracking-[0.15em] uppercase font-light transition-all text-left rounded-sm ${
                    activeTab === tab.id ? "bg-gold text-black" : "text-white/65 hover:bg-white/5"
                  }`}
                >
                  <tab.icon size={15} strokeWidth={1.6} />
                  {tab.label}
                </button>
              ))}
            </nav>
            <div className="pt-6 border-t border-white/10 space-y-1">
              <Link
                to="/"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.18em] uppercase text-gold"
              >
                <ArrowLeft size={14} strokeWidth={1.6} />
                Back to Homepage
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* ===== Content ===== */}
      <main className="flex-1 md:ml-72 pt-14 md:pt-0 min-h-screen">
        <div className="p-5 md:p-10 max-w-[1400px] mx-auto">
          {activeTab === "dashboard" && <DashboardTab onNavigate={setActiveTab} />}
          {activeTab === "products" && isAdmin && <ProductsTab />}
          {activeTab === "categories" && isAdmin && <CategoriesTab />}
          {activeTab === "stock" && isAdmin && (
            <StockTab onOpenMetaAds={() => setActiveTab("meta-ads")} />
          )}
          {activeTab === "meta-ads" && isAdmin && (
            <MetaAdsTab onOpenInventory={() => setActiveTab("stock")} />
          )}
          {activeTab === "orders" && <OrdersTab />}
          {activeTab === "reviews" && <ReviewsTab />}
          {activeTab === "support" && <SupportChatTab />}
          {activeTab === "flash-sales" && isAdmin && <FlashSalesTab />}
          {activeTab === "coupons" && isAdmin && <CouponsTab />}
          {activeTab === "size-guide" && isAdmin && <SizeGuideTab />}
          {activeTab === "customers" && <CustomersTab />}
          {activeTab === "roles" && isAdmin && <RolesTab />}
          {activeTab === "appearance" && isAdmin && <AppearanceTab />}
          {activeTab === "settings" && isAdmin && <SettingsTab />}
        </div>
      </main>
    </div>
  );
}

/* ===== DASHBOARD ===== */
type DashboardOrder = Pick<Order, "id" | "total" | "status" | "created_at" | "customer_name">;

function DashboardTab({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [stats, setStats] = useState({
    products: 0,
    customers: 0,
    totalOrders: 0,
    cancelledOrders: 0,
    revenueAll: 0,
    revenueDay: 0,
    revenueWeek: 0,
    revenueMonth: 0,
    revenueYear: 0,
    ordersDay: 0,
    ordersWeek: 0,
    ordersMonth: 0,
    ordersYear: 0,
  });
  const [recent, setRecent] = useState<DashboardOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [productsRes, ordersRes, profilesRes] = await Promise.all([
        mongo.from("products").select("id", { count: "exact", head: true }),
        mongo
          .from("orders")
          .select("id, total, status, created_at, customer_name")
          .order("created_at", { ascending: false }),
        mongo.from("profiles").select("id", { count: "exact", head: true }),
      ]);

      const orders = (ordersRes.data || []) as DashboardOrder[];
      const now = new Date();
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const startOfWeek = new Date(startOfDay);
      startOfWeek.setDate(startOfWeek.getDate() - 6);
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfYear = new Date(now.getFullYear(), 0, 1);

      let revenueAll = 0,
        revenueDay = 0,
        revenueWeek = 0,
        revenueMonth = 0,
        revenueYear = 0;
      let ordersDay = 0,
        ordersWeek = 0,
        ordersMonth = 0,
        ordersYear = 0;
      let cancelledOrders = 0;

      orders.forEach((o) => {
        const created = new Date(o.created_at);
        const isCancelled = o.status === "cancelled";
        if (isCancelled) cancelledOrders += 1;
        // Only count revenue for non-cancelled orders
        if (!isCancelled) {
          revenueAll += o.total || 0;
          if (created >= startOfDay) {
            revenueDay += o.total || 0;
            ordersDay += 1;
          }
          if (created >= startOfWeek) {
            revenueWeek += o.total || 0;
            ordersWeek += 1;
          }
          if (created >= startOfMonth) {
            revenueMonth += o.total || 0;
            ordersMonth += 1;
          }
          if (created >= startOfYear) {
            revenueYear += o.total || 0;
            ordersYear += 1;
          }
        }
      });

      setStats({
        products: productsRes.count || 0,
        customers: profilesRes.count || 0,
        totalOrders: orders.length,
        cancelledOrders,
        revenueAll,
        revenueDay,
        revenueWeek,
        revenueMonth,
        revenueYear,
        ordersDay,
        ordersWeek,
        ordersMonth,
        ordersYear,
      });
      setRecent(orders.slice(0, 6));
      setLoading(false);
    })();
  }, []);

  const cards = [
    { label: "Total Products", value: stats.products.toString(), icon: Package },
    { label: "Total Orders", value: stats.totalOrders.toString(), icon: ShoppingCart },
    {
      label: "Total Revenue",
      value: formatPrice(stats.revenueAll),
      icon: BarChart3,
      hint: "Excludes cancelled",
    },
    { label: "Customers", value: stats.customers.toString(), icon: Users },
  ];

  const periodCards = [
    { label: "Today", revenue: stats.revenueDay, orders: stats.ordersDay },
    { label: "This Week", revenue: stats.revenueWeek, orders: stats.ordersWeek },
    { label: "This Month", revenue: stats.revenueMonth, orders: stats.ordersMonth },
    { label: "This Year", revenue: stats.revenueYear, orders: stats.ordersYear },
  ];

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    shipped: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  const actions: {
    label: string;
    icon: typeof Plus;
    color: "gold" | "primary";
    onClick: () => void;
  }[] = [
    { label: "Add Product", icon: Plus, color: "gold", onClick: () => onNavigate("products") },
    {
      label: "View Orders",
      icon: ShoppingCart,
      color: "primary",
      onClick: () => onNavigate("orders"),
    },
    { label: "New Coupon", icon: Tag, color: "primary", onClick: () => onNavigate("coupons") },
    {
      label: "View Store",
      icon: ExternalLink,
      color: "primary",
      onClick: () => window.open("/", "_blank"),
    },
  ];

  return (
    <div>
      <div className="mb-10 relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card to-secondary/40 p-8 md:p-10">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-gold/10 blur-3xl pointer-events-none" />
        <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-2 relative">Overview</p>
        <h1 className="font-serif text-4xl md:text-5xl text-foreground relative">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-2 relative">
          Welcome back. Here's what's happening with your store today.
        </p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        {cards.map((c) => (
          <div
            key={c.label}
            className="relative overflow-hidden bg-card border border-border/60 rounded-xl p-5 md:p-6 hover:border-gold/50 hover:shadow-[0_8px_30px_-12px_oklch(0_0_0/0.15)] hover:-translate-y-0.5 transition-all duration-500 group"
          >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light">
                {c.label}
              </span>
              <div className="w-9 h-9 rounded-full bg-gold/10 flex items-center justify-center group-hover:bg-gold/20 transition-colors">
                <c.icon size={15} className="text-gold" strokeWidth={1.6} />
              </div>
            </div>
            <p className="font-serif text-2xl md:text-3xl text-foreground">{c.value}</p>
            {c.hint && <p className="text-[10px] text-muted-foreground mt-1.5">{c.hint}</p>}
          </div>
        ))}
      </div>

      {/* Cancelled callout */}
      <div className="mb-8 flex items-center justify-between gap-4 p-5 md:p-6 rounded-xl border border-destructive/30 bg-destructive/5">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-destructive/15 flex items-center justify-center">
            <X size={18} className="text-destructive" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[10px] tracking-[0.25em] uppercase text-destructive/80 font-light">
              Cancelled Orders
            </p>
            <p className="font-serif text-2xl md:text-3xl text-foreground">
              {stats.cancelledOrders}
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate("orders")}
          className="text-[11px] tracking-[0.18em] uppercase text-destructive hover:underline"
        >
          Review →
        </button>
      </div>

      {/* Period revenue */}
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground mb-4">
          Revenue Overview
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {periodCards.map((p) => (
            <div
              key={p.label}
              className="bg-card border border-border/60 rounded-xl p-5 hover:border-gold/40 transition-colors"
            >
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2">
                {p.label}
              </p>
              <p className="font-serif text-xl md:text-2xl text-foreground">
                {formatPrice(p.revenue)}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {p.orders} {p.orders === 1 ? "order" : "orders"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent orders */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground">
            Recent Orders
          </p>
          <button
            onClick={() => onNavigate("orders")}
            className="text-[11px] tracking-[0.18em] uppercase text-gold hover:underline"
          >
            View all →
          </button>
        </div>
        <div className="bg-card border border-border/60 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>
          ) : recent.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No orders yet.</div>
          ) : (
            <div className="divide-y divide-border/60">
              {recent.map((o) => (
                <button
                  key={o.id}
                  onClick={() => onNavigate("orders")}
                  className="w-full flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors text-left"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                      #{o.id.slice(0, 8)}
                    </span>
                    <span className="text-sm truncate">{o.customer_name}</span>
                    <span
                      className={`px-2 py-0.5 text-[10px] rounded shrink-0 ${statusColors[o.status] || "bg-secondary"}`}
                    >
                      {o.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      {new Date(o.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-sm font-medium">{formatPrice(o.total)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <p className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground mb-4">
          Quick Actions
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {actions.map((a) => (
            <button
              key={a.label}
              onClick={a.onClick}
              className={`flex items-center gap-3 px-4 md:px-5 py-4 border rounded-xl transition-all duration-300 text-left text-[11px] tracking-[0.18em] uppercase font-light hover:-translate-y-0.5 ${
                a.color === "gold"
                  ? "bg-gold text-primary border-gold hover:bg-gold-light shadow-[0_6px_20px_-8px_oklch(0.78_0.15_85)]"
                  : "bg-card text-foreground border-border hover:border-gold hover:text-gold"
              }`}
            >
              <a.icon size={14} strokeWidth={1.6} />
              <span className="hidden sm:inline">{a.label}</span>
              <span className="sm:hidden text-[10px]">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ===== PRODUCTS ===== */
function ProductsTab() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { categories: dbCategories } = useCategories();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setSaveError("");
    const { data, error } = await mongo
      .from("products")
      .select("*")
      .order("sort_order")
      .order("created_at", { ascending: false });
    if (error) {
      setSaveError(
        "Could not connect to MongoDB. Product changes cannot be saved until backend database access is restored.",
      );
    }
    setProducts(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSave = async () => {
    if (!editingProduct?.name || !editingProduct?.slug) {
      setSaveError("Product name and slug are required.");
      return;
    }
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    const sizes = editingProduct.sizes || [];
    const colors = editingProduct.colors || [];

    // size_stock (legacy) — preserve for backward compat
    const existingStock = (editingProduct.size_stock as Record<string, number>) || {};
    const sizeStock: Record<string, number> = {};
    sizes.forEach((s) => {
      sizeStock[s] = existingStock[s] ?? 0;
    });

    // variant_stock — only keep keys for current color|size combinations
    const incomingVariant = (editingProduct.variant_stock as Record<string, number>) || {};
    const variantStock: Record<string, number> = {};
    colors.forEach((c) => {
      sizes.forEach((s) => {
        const key = `${c}|${s}`;
        variantStock[key] = incomingVariant[key] ?? 0;
      });
    });

    // images: ensure main image_url matches first of images array
    const images = (editingProduct.images || []).filter(Boolean);
    const mainImage = images[0] || editingProduct.image_url || null;

    if (isNew) {
      const { error } = await mongo.from("products").insert({
        name: editingProduct.name!,
        slug: editingProduct.slug!,
        description: editingProduct.description || "",
        details: (editingProduct as Product).details || "",
        price: editingProduct.price || 0,
        original_price: editingProduct.original_price || null,
        category: editingProduct.category || "men",
        sizes,
        colors,
        image_url: mainImage,
        images,
        badge: editingProduct.badge || null,
        in_stock: editingProduct.in_stock ?? true,
        featured: editingProduct.featured ?? false,
        size_stock: sizeStock,
        variant_stock: variantStock,
        meta_catalog_enabled: editingProduct.meta_catalog_enabled ?? false,
        meta_catalog_set: editingProduct.meta_catalog_set || editingProduct.category || "",
      });
      if (error) {
        setSaving(false);
        setSaveError(error.message || "Could not add the product. Check backend and MongoDB connection.");
        return;
      }
      setSaveSuccess("Product added successfully.");
    } else {
      const { id, created_at, updated_at, ...rest } = editingProduct as Product;
      const { error } = await mongo
        .from("products")
        .update({
          ...rest,
          image_url: mainImage,
          images,
          size_stock: sizeStock,
          variant_stock: variantStock,
        })
        .eq("id", id);
      if (error) {
        setSaving(false);
        setSaveError(error.message || "Could not update the product.");
        return;
      }
      setSaveSuccess("Product updated successfully.");
    }
    setSaving(false);
    setEditingProduct(null);
    setIsNew(false);
    await fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    await mongo.from("products").delete().eq("id", id);
    fetchProducts();
  };

  if (editingProduct) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">
            {isNew ? "Add Product" : "Edit Product"}
          </h1>
          <button
            onClick={() => {
              setEditingProduct(null);
              setIsNew(false);
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>
        {saveError && (
          <p role="alert" className="mb-4 max-w-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {saveError}
          </p>
        )}
        {saveSuccess && (
          <p role="status" className="mb-4 max-w-2xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-600">
            {saveSuccess}
          </p>
        )}
        <div className="bg-card border border-border p-6 space-y-4 max-w-2xl">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Name *</label>
              <input
                type="text"
                value={editingProduct.name || ""}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    name: e.target.value,
                    slug:
                      editingProduct.slug ||
                      e.target.value
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                        .replace(/[^a-z0-9-]/g, ""),
                  })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Slug *</label>
              <input
                type="text"
                value={editingProduct.slug || ""}
                onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
          </div>
          <div>
            <label className="text-xs letter-wide mb-2 block">
              Description (short tagline shown above options)
            </label>
            <textarea
              value={editingProduct.description || ""}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, description: e.target.value })
              }
              rows={3}
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold resize-none"
              placeholder="A short summary that appears below the product name."
            />
          </div>
          <div>
            <label className="text-xs letter-wide mb-2 block">
              Details (fabric, fit, care — long-form)
            </label>
            <textarea
              value={(editingProduct as Product).details || ""}
              onChange={(e) =>
                setEditingProduct({
                  ...editingProduct,
                  details: e.target.value,
                } as Partial<Product>)
              }
              rows={6}
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold resize-none"
              placeholder={
                "e.g.\n• 100% premium cotton, 240 GSM\n• Relaxed boxy fit\n• Machine wash cold, tumble dry low"
              }
            />
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Each new line shows as a bullet on the product page.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Price (৳)</label>
              <input
                type="number"
                value={editingProduct.price || 0}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, price: parseInt(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Original Price</label>
              <input
                type="number"
                value={editingProduct.original_price || ""}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    original_price: parseInt(e.target.value) || null,
                  })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Category</label>
              {(() => {
                const fallbackOptions =
                  dbCategories.length === 0
                    ? [
                        { slug: "men", name: "Men" },
                        { slug: "women", name: "Women" },
                        { slug: "new-arrivals", name: "New Arrivals" },
                        { slug: "accessories", name: "Accessories" },
                      ]
                    : dbCategories.map((c) => ({ slug: c.slug, name: c.name }));
                const currentSlug = editingProduct.category || "";
                const hasMatch = fallbackOptions.some((o) => o.slug === currentSlug);
                const options =
                  hasMatch || !currentSlug
                    ? fallbackOptions
                    : [{ slug: currentSlug, name: currentSlug }, ...fallbackOptions];
                const selectedValue = currentSlug || fallbackOptions[0]?.slug || "men";
                // Ensure state matches what's actually selected (auto-fix when no match)
                if (!currentSlug && selectedValue) {
                  setTimeout(
                    () =>
                      setEditingProduct((prev) =>
                        prev && !prev.category ? { ...prev, category: selectedValue } : prev,
                      ),
                    0,
                  );
                }
                return (
                  <select
                    value={selectedValue}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold bg-transparent"
                  >
                    {options.map((o) => (
                      <option key={o.slug} value={o.slug}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                );
              })()}
              <p className="text-[11px] text-muted-foreground mt-1">
                Manage list in Categories tab.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Sizes (comma separated)</label>
              <input
                type="text"
                value={(editingProduct.sizes || []).join(", ")}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    sizes: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="S, M, L, XL"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Colors (comma separated)</label>
              <input
                type="text"
                value={(editingProduct.colors || []).join(", ")}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    colors: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="Black, Navy"
              />
            </div>
          </div>
          <div>
            <label className="text-xs letter-wide mb-2 block">Badge</label>
            <input
              type="text"
              value={editingProduct.badge || ""}
              onChange={(e) =>
                setEditingProduct({ ...editingProduct, badge: e.target.value || null })
              }
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold max-w-xs"
              placeholder="New, Best Seller..."
            />
          </div>

          {/* Multi-image upload — supports both file upload AND URL paste (3-5 images recommended) */}
          <MultiImageUpload
            value={
              editingProduct.images || (editingProduct.image_url ? [editingProduct.image_url] : [])
            }
            onChange={(urls) =>
              setEditingProduct({
                ...editingProduct,
                images: urls,
                image_url: urls[0] || null,
              })
            }
            max={5}
            folder="products"
            label="Product Images (upload or paste URL — up to 5)"
          />

          {/* Color + Size variant stock matrix */}
          <div>
            <label className="text-xs letter-wide mb-2 block">Stock per Color × Size</label>
            <VariantStockGrid
              colors={editingProduct.colors || []}
              sizes={editingProduct.sizes || []}
              value={(editingProduct.variant_stock as Record<string, number>) || {}}
              onChange={(next) => setEditingProduct({ ...editingProduct, variant_stock: next })}
            />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editingProduct.in_stock ?? true}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, in_stock: e.target.checked })
                }
                className="accent-gold"
              />
              In Stock (master toggle)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editingProduct.featured ?? false}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, featured: e.target.checked })
                }
                className="accent-gold"
              />
              Featured
            </label>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors disabled:opacity-50"
            >
              <Save size={14} /> {saving ? "Saving..." : "Save Product"}
            </button>
            <button
              onClick={() => {
                setEditingProduct(null);
                setIsNew(false);
              }}
              className="px-8 py-3 border border-border text-xs letter-wide hover:bg-secondary transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
        <h1 className="font-serif text-2xl md:text-3xl text-foreground">Products</h1>
        <button
          onClick={() => {
            setEditingProduct({
              category: dbCategories[0]?.slug || "men",
              sizes: ["S", "M", "L", "XL"],
              colors: [],
              in_stock: true,
              featured: false,
            });
            setIsNew(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gold text-primary text-xs letter-wide hover:bg-gold-light transition-colors"
        >
          <Plus size={14} /> Add Product
        </button>
      </div>
      {saveError && (
        <p role="alert" className="mb-4 border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {saveError}
        </p>
      )}
      {saveSuccess && (
        <p role="status" className="mb-4 border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-600">
          {saveSuccess}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div key={p.id} className="bg-card border border-border p-3">
                <div className="flex gap-3">
                  {p.image_url && (
                    <img
                      src={p.image_url}
                      alt=""
                      className="w-14 h-16 object-cover bg-secondary shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{p.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{p.slug}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
                      <span className="capitalize text-muted-foreground">{p.category}</span>
                      <span className="font-medium">{formatPrice(p.price)}</span>
                      <span className="flex items-center gap-1">
                        <span
                          className={`inline-block w-2 h-2 rounded-full ${p.in_stock ? "bg-green-500" : "bg-red-500"}`}
                        />
                        {p.in_stock ? "In stock" : "Out"}
                      </span>
                      {p.featured && <span className="text-gold">★ Featured</span>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setEditingProduct(p);
                        setIsNew(false);
                      }}
                      className="p-2 hover:bg-secondary rounded"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="p-2 hover:bg-destructive/10 text-destructive rounded"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden md:block bg-card border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs letter-wide text-muted-foreground">
                  <th className="text-left p-4">Product</th>
                  <th className="text-left p-4">Category</th>
                  <th className="text-right p-4">Price</th>
                  <th className="text-center p-4">Stock</th>
                  <th className="text-center p-4">Featured</th>
                  <th className="text-right p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {p.image_url && (
                          <img
                            src={p.image_url}
                            alt=""
                            className="w-10 h-12 object-cover bg-secondary"
                          />
                        )}
                        <div>
                          <p className="font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 capitalize">{p.category}</td>
                    <td className="p-4 text-right">{formatPrice(p.price)}</td>
                    <td className="p-4 text-center">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${p.in_stock ? "bg-green-500" : "bg-red-500"}`}
                      />
                    </td>
                    <td className="p-4 text-center">{p.featured ? "★" : "—"}</td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setEditingProduct(p);
                            setIsNew(false);
                          }}
                          className="p-2 hover:bg-secondary rounded transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="p-2 hover:bg-destructive/10 text-destructive rounded transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/* ===== ORDERS ===== */
function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const { data } = await mongo
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    setOrders(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateStatus = async (id: string, status: string) => {
    await mongo.from("orders").update({ status }).eq("id", id);
    fetchOrders();
  };

  const deleteOrder = async (id: string) => {
    if (!confirm("Permanently delete this order? This cannot be undone.")) return;
    await mongo.from("orders").delete().eq("id", id);
    fetchOrders();
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    shipped: "bg-purple-100 text-purple-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  return (
    <div>
      <h1 className="font-serif text-2xl md:text-3xl text-foreground mb-8">Orders</h1>
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">No orders yet.</div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="bg-card border border-border">
              <button
                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                className="w-full flex items-center justify-between gap-3 p-3 md:p-4 text-left"
              >
                <div className="flex items-center gap-2 md:gap-6 min-w-0 flex-1 flex-wrap">
                  <span className="text-[11px] md:text-xs text-muted-foreground font-mono shrink-0">
                    {order.id.slice(0, 8)}
                  </span>
                  <span className="text-sm font-medium truncate">{order.customer_name}</span>
                  <span
                    className={`px-2 py-0.5 text-[10px] md:text-xs rounded shrink-0 ${statusColors[order.status] || "bg-secondary"}`}
                  >
                    {order.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 md:gap-4 shrink-0">
                  <span className="text-sm font-medium">{formatPrice(order.total)}</span>
                  {expandedOrder === order.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </button>
              {expandedOrder === order.id && (
                <div className="border-t border-border p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Order ID</span>
                      <span className="font-mono text-xs break-all">{order.id}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">
                        Customer Name
                      </span>
                      <span>{order.customer_name}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Phone</span>
                      <span>{order.customer_phone}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Email</span>
                      <span>{order.customer_email || "—"}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Payment</span>
                      <span className="uppercase">{order.payment_method}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Status</span>
                      <span className="capitalize">{order.status}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Date</span>
                      <span>{new Date(order.created_at).toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Last Updated</span>
                      <span>{new Date(order.updated_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">Address</span>
                    <span className="text-sm">{order.shipping_address}</span>
                  </div>
                  {order.notes && (
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1">Notes</span>
                      <span className="text-sm">{order.notes}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-xs text-muted-foreground block mb-2">Items</span>
                    <div className="space-y-1">
                      {getOrderItems(order.items).map((item, i) => (
                        <div
                          key={i}
                          className="text-sm flex justify-between gap-4 border-b border-border/40 pb-2 last:border-0"
                        >
                          <span>
                            {item.name}{" "}
                            {item.size || item.color
                              ? `(${[item.size, item.color].filter(Boolean).join(" / ")})`
                              : ""}{" "}
                            × {item.quantity}
                          </span>
                          <span>{formatPrice(item.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-border pt-4 text-sm">
                    <div>
                      <span className="text-xs text-muted-foreground block mb-2">Coupon</span>
                      {order.coupon_code ? (
                        <div className="inline-flex items-center gap-2 border border-gold/30 bg-gold/10 px-3 py-2 text-gold">
                          <Tag size={13} /> {order.coupon_code} —{" "}
                          {formatPrice(order.discount_amount)} off
                        </div>
                      ) : (
                        <span className="text-muted-foreground">No coupon applied</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span>{formatPrice(order.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Shipping</span>
                        <span>{formatPrice(order.shipping_fee)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Discount</span>
                        <span>-{formatPrice(order.discount_amount)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-foreground border-t border-border/60 pt-2">
                        <span>Total</span>
                        <span>{formatPrice(order.total)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 items-center">
                    {["pending", "confirmed", "shipped", "delivered", "cancelled"].map((s) => (
                      <button
                        key={s}
                        onClick={() => updateStatus(order.id, s)}
                        disabled={order.status === s}
                        className={`px-3 py-1.5 text-xs capitalize border transition-colors ${
                          order.status === s
                            ? "bg-primary text-primary-foreground"
                            : "border-border hover:bg-secondary"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                    <button
                      onClick={() => deleteOrder(order.id)}
                      className="ml-auto flex items-center gap-2 px-3 py-1.5 text-xs border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 size={12} /> Delete Order
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ===== CUSTOMERS ===== */
type CustomerOrder = {
  id: string;
  total: number;
  status: string;
  created_at: string;
  items: import("@/integrations/mongodb/types").Json;
  shipping_address: string;
  payment_method: string;
};
type CustomerRow = {
  key: string;
  user_id: string | null;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  joined: string | null;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  orders: CustomerOrder[];
};

function CustomersTab() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [profilesRes, ordersRes] = await Promise.all([
        mongo.from("profiles").select("*").order("created_at", { ascending: false }),
        mongo
          .from("orders")
          .select(
            "id, user_id, customer_name, customer_phone, customer_email, shipping_address, total, status, created_at, items, payment_method",
          )
          .order("created_at", { ascending: false }),
      ]);
      const profiles = profilesRes.data || [];
      const orders = ordersRes.data || [];

      const map = new Map<string, CustomerRow>();
      // Seed with profiles
      for (const p of profiles) {
        const key = p.user_id;
        map.set(key, {
          key,
          user_id: p.user_id,
          full_name: p.full_name || "—",
          phone: p.phone || "",
          email: "",
          address: p.address || "",
          joined: p.created_at,
          orderCount: 0,
          totalSpent: 0,
          lastOrderAt: null,
          orders: [],
        });
      }
      // Merge orders
      for (const o of orders) {
        const key = o.user_id || `guest:${o.customer_phone || o.customer_email || o.id}`;
        let row = map.get(key);
        if (!row) {
          row = {
            key,
            user_id: o.user_id,
            full_name: o.customer_name || "—",
            phone: o.customer_phone || "",
            email: o.customer_email || "",
            address: o.shipping_address || "",
            joined: null,
            orderCount: 0,
            totalSpent: 0,
            lastOrderAt: null,
            orders: [],
          };
          map.set(key, row);
        }
        row.orderCount += 1;
        row.totalSpent += o.total || 0;
        if (!row.lastOrderAt || new Date(o.created_at) > new Date(row.lastOrderAt))
          row.lastOrderAt = o.created_at;
        if (!row.phone && o.customer_phone) row.phone = o.customer_phone;
        if (!row.email && o.customer_email) row.email = o.customer_email;
        if (!row.address && o.shipping_address) row.address = o.shipping_address;
        if ((row.full_name === "—" || !row.full_name) && o.customer_name)
          row.full_name = o.customer_name;
        row.orders.push({
          id: o.id,
          total: o.total,
          status: o.status,
          created_at: o.created_at,
          items: o.items,
          shipping_address: o.shipping_address,
          payment_method: o.payment_method,
        });
      }

      const list = Array.from(map.values()).sort((a, b) => {
        if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
        const at = a.lastOrderAt || a.joined || "";
        const bt = b.lastOrderAt || b.joined || "";
        return bt.localeCompare(at);
      });
      setCustomers(list);
      setLoading(false);
    })();
  }, []);

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
        <h1 className="font-serif text-2xl md:text-3xl text-foreground">Customers</h1>
        <input
          type="text"
          placeholder="Search name, phone, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary w-full sm:w-64"
        />
      </div>
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground py-10 text-center">No customers found.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const isOpen = expanded === c.key;
            return (
              <div key={c.key} className="bg-card border border-border rounded-md overflow-hidden">
                <button
                  onClick={() => setExpanded(isOpen ? null : c.key)}
                  className="w-full text-left p-3 md:p-4 hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">{c.full_name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {c.phone || "No phone"}
                        {c.email ? ` • ${c.email}` : ""}
                      </p>
                      {c.user_id ? null : (
                        <span className="inline-block mt-1 text-[9px] uppercase tracking-[0.15em] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                          Guest
                        </span>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-medium">৳{c.totalSpent.toLocaleString()}</p>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mt-0.5">
                        {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                      </p>
                    </div>
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t border-border bg-background/40 p-3 md:p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                          Phone
                        </p>
                        <p>{c.phone || "—"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                          Email
                        </p>
                        <p className="break-all">{c.email || "—"}</p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                          Address
                        </p>
                        <p className="text-muted-foreground">{c.address || "—"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                          Joined
                        </p>
                        <p>{c.joined ? new Date(c.joined).toLocaleDateString() : "—"}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">
                          Last Order
                        </p>
                        <p>{c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString() : "—"}</p>
                      </div>
                    </div>

                    {c.orders.length > 0 && (
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2">
                          Order History
                        </p>
                        <div className="space-y-2">
                          {c.orders.map((o) => {
                            const items = getOrderItems(o.items);
                            return (
                              <div key={o.id} className="border border-border rounded p-3 bg-card">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                  <div className="min-w-0">
                                    <p className="text-xs font-mono text-muted-foreground truncate">
                                      #{o.id.slice(0, 8)}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground">
                                      {new Date(o.created_at).toLocaleString()}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[9px] uppercase tracking-[0.15em] px-1.5 py-0.5 rounded bg-muted">
                                      {o.status}
                                    </span>
                                    <span className="text-sm font-medium">
                                      ৳{(o.total || 0).toLocaleString()}
                                    </span>
                                  </div>
                                </div>
                                {items.length > 0 && (
                                  <ul className="text-xs text-muted-foreground space-y-1">
                                    {items.map((it, idx) => (
                                      <li key={idx} className="flex justify-between gap-2">
                                        <span className="truncate">
                                          {it.name}
                                          {it.size ? ` • ${it.size}` : ""}
                                          {it.color ? ` • ${it.color}` : ""}
                                          {it.quantity ? ` × ${it.quantity}` : ""}
                                        </span>
                                        {it.price != null && (
                                          <span className="shrink-0">
                                            ৳{(it.price * (it.quantity || 1)).toLocaleString()}
                                          </span>
                                        )}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                                <p className="text-[10px] text-muted-foreground mt-2">
                                  {o.payment_method?.toUpperCase()} • {o.shipping_address}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ===== COUPONS ===== */
type Coupon = Tables<"coupons">;

function CouponsTab() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Coupon> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    const { data } = await mongo
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });
    setCoupons(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handleSave = async () => {
    if (!editing?.code) return;
    const normalizedCode = editing.code.trim().toUpperCase();
    if (!normalizedCode) return;
    if (isNew) {
      await mongo.from("coupons").insert({
        code: normalizedCode,
        discount_type: editing.discount_type || "percentage",
        discount_value: editing.discount_value || 0,
        min_order_amount: editing.min_order_amount || 0,
        usage_limit: editing.usage_limit || null,
        active: editing.active ?? true,
        expires_at: editing.expires_at || null,
      });
    } else {
      const { id, created_at, updated_at, times_used, ...rest } = editing as Coupon;
      await mongo
        .from("coupons")
        .update({ ...rest, code: normalizedCode })
        .eq("id", id);
    }
    setEditing(null);
    setIsNew(false);
    fetchCoupons();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this coupon?")) return;
    await mongo.from("coupons").delete().eq("id", id);
    fetchCoupons();
  };

  if (editing) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
          <h1 className="font-serif text-2xl md:text-3xl text-foreground">
            {isNew ? "Add Coupon" : "Edit Coupon"}
          </h1>
          <button
            onClick={() => {
              setEditing(null);
              setIsNew(false);
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>
        <div className="bg-card border border-border p-6 space-y-4 max-w-2xl">
          <div>
            <label className="text-xs letter-wide mb-2 block">Coupon Code *</label>
            <input
              type="text"
              value={editing.code || ""}
              onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold uppercase"
              placeholder="WELCOME10"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Discount Type</label>
              <select
                value={editing.discount_type || "percentage"}
                onChange={(e) => setEditing({ ...editing, discount_type: e.target.value })}
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold bg-transparent"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Discount Value *</label>
              <input
                type="number"
                value={editing.discount_value || 0}
                onChange={(e) =>
                  setEditing({ ...editing, discount_value: parseInt(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs letter-wide mb-2 block">Min Order Amount (৳)</label>
              <input
                type="number"
                value={editing.min_order_amount || 0}
                onChange={(e) =>
                  setEditing({ ...editing, min_order_amount: parseInt(e.target.value) || 0 })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <div>
              <label className="text-xs letter-wide mb-2 block">Usage Limit (optional)</label>
              <input
                type="number"
                value={editing.usage_limit || ""}
                onChange={(e) =>
                  setEditing({ ...editing, usage_limit: parseInt(e.target.value) || null })
                }
                className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
                placeholder="Unlimited"
              />
            </div>
          </div>
          <div>
            <label className="text-xs letter-wide mb-2 block">Expires At (optional)</label>
            <input
              type="datetime-local"
              value={editing.expires_at ? editing.expires_at.slice(0, 16) : ""}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  expires_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                })
              }
              className="w-full px-3 py-2.5 border border-border text-sm focus:outline-none focus:border-gold"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editing.active ?? true}
              onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              className="accent-gold"
            />
            Active
          </label>
          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground text-xs letter-wide hover:bg-gold hover:text-primary transition-colors"
            >
              <Save size={14} /> Save Coupon
            </button>
            <button
              onClick={() => {
                setEditing(null);
                setIsNew(false);
              }}
              className="px-8 py-3 border border-border text-xs letter-wide hover:bg-secondary transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 md:mb-8">
        <h1 className="font-serif text-2xl md:text-3xl text-foreground">Coupons</h1>
        <button
          onClick={() => {
            setEditing({
              discount_type: "percentage",
              discount_value: 10,
              min_order_amount: 0,
              active: true,
            });
            setIsNew(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gold text-primary text-xs letter-wide hover:bg-gold-light transition-colors"
        >
          <Plus size={14} /> Add Coupon
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : coupons.length === 0 ? (
        <div className="bg-card border border-border text-center py-16 text-muted-foreground">
          No coupons yet. Create one to start offering discounts.
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="md:hidden space-y-3">
            {coupons.map((c) => {
              const expired = c.expires_at && new Date(c.expires_at) < new Date();
              return (
                <div key={c.id} className="bg-card border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono font-semibold tracking-wider text-sm">{c.code}</p>
                      <p className="text-xs mt-1">
                        {c.discount_type === "percentage"
                          ? `${c.discount_value}%`
                          : formatPrice(c.discount_value)}{" "}
                        OFF
                      </p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[11px] text-muted-foreground">
                        <span>
                          Min: {c.min_order_amount > 0 ? formatPrice(c.min_order_amount) : "—"}
                        </span>
                        <span>
                          Used: {c.times_used}
                          {c.usage_limit ? ` / ${c.usage_limit}` : ""}
                        </span>
                      </div>
                      <span
                        className={`inline-block mt-2 px-2 py-0.5 text-[10px] rounded ${
                          expired
                            ? "bg-red-100 text-red-800"
                            : c.active
                              ? "bg-green-100 text-green-800"
                              : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {expired ? "Expired" : c.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setEditing(c);
                          setIsNew(false);
                        }}
                        className="p-2 hover:bg-secondary rounded"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="p-2 hover:bg-destructive/10 text-destructive rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Desktop table */}
          <div className="hidden md:block bg-card border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs letter-wide text-muted-foreground">
                  <th className="text-left p-4">Code</th>
                  <th className="text-left p-4">Discount</th>
                  <th className="text-right p-4">Min Order</th>
                  <th className="text-center p-4">Used</th>
                  <th className="text-center p-4">Status</th>
                  <th className="text-right p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const expired = c.expires_at && new Date(c.expires_at) < new Date();
                  return (
                    <tr key={c.id} className="border-b border-border/50 hover:bg-secondary/30">
                      <td className="p-4 font-mono font-semibold tracking-wider">{c.code}</td>
                      <td className="p-4">
                        {c.discount_type === "percentage"
                          ? `${c.discount_value}%`
                          : formatPrice(c.discount_value)}{" "}
                        OFF
                      </td>
                      <td className="p-4 text-right">
                        {c.min_order_amount > 0 ? formatPrice(c.min_order_amount) : "—"}
                      </td>
                      <td className="p-4 text-center">
                        {c.times_used}
                        {c.usage_limit ? ` / ${c.usage_limit}` : ""}
                      </td>
                      <td className="p-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 text-xs rounded ${
                            expired
                              ? "bg-red-100 text-red-800"
                              : c.active
                                ? "bg-green-100 text-green-800"
                                : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {expired ? "Expired" : c.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditing(c);
                              setIsNew(false);
                            }}
                            className="p-2 hover:bg-secondary rounded"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(c.id)}
                            className="p-2 hover:bg-destructive/10 text-destructive rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/* ===== SETTINGS — General store config ===== */
function SettingsTab() {
  const defaults: Record<string, string> = {
    brand_name: "JHAKKAS",
    marquee_enabled: "true",
    marquee_text: "✦ FREE SHIPPING ON ORDERS OVER ৳5,000 ✦ NEW ARRIVALS EVERY WEEK",
    marquee_speed: "18",
    marquee_hero_speed: "18",
    top_strip_text: "Free shipping over ৳5,000",
    contact_phone: "+880 1700-000000",
    contact_email: "hello@jhakkas.com",
    contact_whatsapp: "8801700000000",
    contact_address: "Gulshan Avenue, Dhaka, Bangladesh",
    contact_hours: "Sat - Thu: 10AM - 9PM",
    social_instagram: "https://instagram.com",
    social_facebook: "https://facebook.com",
    social_youtube: "https://youtube.com",
    social_tiktok: "https://tiktok.com",
    shipping_fee: "120",
    free_shipping_threshold: "5000",
    default_theme: "light",
    allow_theme_toggle: "true",
    menu_background_url: "",
    menu_background_opacity: "0.35",
    menu_title: "Streetwear, redefined",
    menu_subtitle: "Bangladeshi fashion crafted for the bold. Free shipping over ৳5,000.",
    trust_badge_1: "Free Delivery",
    trust_badge_2: "30-Day Returns",
    trust_badge_3: "Secure Payment",
    low_stock_threshold: "5",
    meta_pixel_enabled: "false",
    meta_pixel_id: "",
    meta_capi_enabled: "false",
  };
  const [settings, setSettings] = useState<Record<string, string>>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    mongo
      .from("site_settings")
      .select("key, value")
      .then(({ data }) => {
        const next = { ...defaults };
        (data || []).forEach((row) => {
          if (row.key in next) {
            next[row.key] = typeof row.value === "string" ? row.value : JSON.stringify(row.value);
          }
        });
        setSettings(next);
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    try {
      const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));
      const { error } = await mongo.from("site_settings").upsert(rows, { onConflict: "key" });
      if (error) throw error;
      invalidateSiteSettings();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      console.error("Failed to save site settings", error);
      setSaveError("Could not save settings. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const update = (k: string, v: string) => setSettings((s) => ({ ...s, [k]: v }));

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-2">Configuration</p>
        <h1 className="font-serif text-4xl md:text-5xl text-foreground">Store Settings</h1>
        <p className="text-sm text-muted-foreground mt-2">
          General configuration: brand, contact, shipping, theme.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <SettingCard icon={Share2} title="Meta Ads & Pixel">
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Meta Pixel
            </label>
            <select
              value={settings.meta_pixel_enabled}
              onChange={(e) => update("meta_pixel_enabled", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            >
              <option value="false">Disabled</option>
              <option value="true">Enabled</option>
            </select>
          </div>
          <Field
            label="Meta Pixel ID"
            value={settings.meta_pixel_id}
            onChange={(value) => update("meta_pixel_id", value.replace(/\D/g, ""))}
            placeholder="Example: 123456789012345"
          />
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Server-side Events (Conversions API)
            </label>
            <select
              value={settings.meta_capi_enabled}
              onChange={(e) => update("meta_capi_enabled", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            >
              <option value="false">Disabled</option>
              <option value="true">Enabled</option>
            </select>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Add the Pixel ID from Meta Events Manager, then save. Tracking starts only after a
            visitor allows advertising cookies. Events include PageView, ViewContent, AddToCart,
            InitiateCheckout, and Purchase. Manage catalog products and the scheduled feed in the
            Meta Ads & Catalog tab. Never enter an access token here.
            Conversions API needs <code>META_CAPI_ACCESS_TOKEN</code> in Fly.io secrets.
          </p>
        </SettingCard>

        <SettingCard icon={Type} title="Branding & Marquee">
          <Field
            label="Brand Name"
            value={settings.brand_name}
            onChange={(v) => update("brand_name", v)}
          />
          <Field
            label="Top Strip Text (desktop only)"
            value={settings.top_strip_text}
            onChange={(v) => update("top_strip_text", v)}
          />
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Marquee Bar
            </label>
            <select
              value={settings.marquee_enabled}
              onChange={(e) => update("marquee_enabled", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            >
              <option value="true">On — show scrolling bar</option>
              <option value="false">Off — hide scrolling bar</option>
            </select>
          </div>
          <Field
            label="Marquee Text (scrolling bar)"
            value={settings.marquee_text}
            onChange={(v) => update("marquee_text", v)}
            textarea
          />
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Top Marquee Speed (sec/loop) — small bar under navbar
            </label>
            <input
              type="number"
              min={4}
              max={120}
              step={1}
              value={settings.marquee_speed}
              onChange={(e) => update("marquee_speed", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            />
          </div>
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Hero Marquee Speed (sec/loop) — giant bar under hero banner
            </label>
            <input
              type="number"
              min={4}
              max={120}
              step={1}
              value={settings.marquee_hero_speed}
              onChange={(e) => update("marquee_hero_speed", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            />
            <p className="text-[11px] text-muted-foreground mt-2">
              Lower = faster. Try 8 (fast), 18 (default), 40 (slow).
            </p>
          </div>
        </SettingCard>

        <SettingCard icon={Palette} title="Theme & Appearance">
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Default Theme
            </label>
            <select
              value={settings.default_theme}
              onChange={(e) => update("default_theme", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            >
              <option value="light">White & Black (Light)</option>
              <option value="dark">Black & White (Dark)</option>
            </select>
            <p className="text-[11px] text-muted-foreground mt-2">
              First-time visitors see this theme.
            </p>
          </div>
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Allow Theme Toggle
            </label>
            <select
              value={settings.allow_theme_toggle}
              onChange={(e) => update("allow_theme_toggle", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            >
              <option value="true">Yes — show toggle in navbar</option>
              <option value="false">No — force default theme</option>
            </select>
          </div>
        </SettingCard>

        <SettingCard icon={Type} title="Menu Overlay Text">
          <Field
            label="Menu Title (shown center of menu overlay)"
            value={settings.menu_title}
            onChange={(v) => update("menu_title", v)}
          />
          <Field
            label="Menu Subtitle / Description"
            value={settings.menu_subtitle}
            onChange={(v) => update("menu_subtitle", v)}
            textarea
          />
        </SettingCard>

        <SettingCard icon={Palette} title="Menu Background Image">
          <p className="text-[11px] text-muted-foreground -mt-2">
            Upload an image to show as background inside the dropdown menu (on top of the brand
            splash).
          </p>
          <ImageUpload
            label="Menu Background"
            value={settings.menu_background_url}
            onChange={(v) => update("menu_background_url", v)}
            folder="menu"
            bucket="site-assets"
          />
          <div>
            <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
              Image Opacity (0 - 1)
            </label>
            <input
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={settings.menu_background_opacity}
              onChange={(e) => update("menu_background_opacity", e.target.value)}
              className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background focus:outline-none focus:border-gold transition-colors"
            />
            <p className="text-[11px] text-muted-foreground mt-2">
              Lower = more subtle. 0.35 is a good default.
            </p>
          </div>
        </SettingCard>

        <SettingCard icon={Phone} title="Contact Info">
          <Field
            label="Phone"
            value={settings.contact_phone}
            onChange={(v) => update("contact_phone", v)}
          />
          <Field
            label="Email"
            value={settings.contact_email}
            onChange={(v) => update("contact_email", v)}
          />
          <Field
            label="WhatsApp Number (with country code, no +)"
            value={settings.contact_whatsapp}
            onChange={(v) => update("contact_whatsapp", v)}
            placeholder="8801700000000"
          />

          <Field
            label="Business Hours"
            value={settings.contact_hours}
            onChange={(v) => update("contact_hours", v)}
          />
        </SettingCard>

        <SettingCard icon={Share2} title="Social Links">
          <Field
            label="Instagram URL"
            value={settings.social_instagram}
            onChange={(v) => update("social_instagram", v)}
          />
          <Field
            label="Facebook URL"
            value={settings.social_facebook}
            onChange={(v) => update("social_facebook", v)}
          />
          <Field
            label="YouTube URL"
            value={settings.social_youtube}
            onChange={(v) => update("social_youtube", v)}
          />
          <Field
            label="TikTok URL"
            value={settings.social_tiktok}
            onChange={(v) => update("social_tiktok", v)}
          />
        </SettingCard>

        <SettingCard icon={ShoppingCart} title="Shipping & Checkout">
          <Field
            label="Shipping Fee (৳)"
            value={settings.shipping_fee}
            onChange={(v) => update("shipping_fee", v.replace(/\D/g, ""))}
            placeholder="120"
          />
          <Field
            label="Free Shipping Threshold (৳)"
            value={settings.free_shipping_threshold}
            onChange={(v) => update("free_shipping_threshold", v.replace(/\D/g, ""))}
            placeholder="5000"
          />
          <p className="text-[11px] text-muted-foreground">
            Orders above this amount get free shipping.
          </p>
          <Field
            label="Low Stock Threshold"
            value={settings.low_stock_threshold}
            onChange={(v) => update("low_stock_threshold", v.replace(/\D/g, ""))}
            placeholder="5"
          />
          <p className="text-[11px] text-muted-foreground">
            Show "Low Stock" badge when remaining units are at or below this number.
          </p>
        </SettingCard>

        <SettingCard icon={Shield} title="Product Page Trust Badges">
          <Field
            label="Badge 1 Text"
            value={settings.trust_badge_1}
            onChange={(v) => update("trust_badge_1", v)}
            placeholder="Free Delivery"
          />
          <Field
            label="Badge 2 Text"
            value={settings.trust_badge_2}
            onChange={(v) => update("trust_badge_2", v)}
            placeholder="30-Day Returns"
          />
          <Field
            label="Badge 3 Text"
            value={settings.trust_badge_3}
            onChange={(v) => update("trust_badge_3", v)}
            placeholder="Secure Payment"
          />
          <p className="text-[11px] text-muted-foreground">
            Shown below the price on every product page.
          </p>
        </SettingCard>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-10 py-3.5 bg-primary text-primary-foreground text-[11px] tracking-[0.2em] uppercase font-light hover:bg-gold hover:text-primary transition-all duration-300 disabled:opacity-50"
        >
          <Save size={14} strokeWidth={1.6} /> {saving ? "Saving..." : "Save All Settings"}
        </button>
        {saved && (
          <span className="text-xs text-gold tracking-wide">
            ✓ Saved successfully — refresh to see changes
          </span>
        )}
        {saveError && (
          <span role="alert" className="text-xs text-destructive">
            {saveError}
          </span>
        )}
      </div>
    </div>
  );
}

/* ===== APPEARANCE — Page content (Hero, Featured, Editorial, About, Contact, Footer) ===== */
function AppearanceTab() {
  const defaults: Record<string, string> = {
    // Hero
    hero_eyebrow: "New Collection 2026",
    hero_title: "Elevate Your Style",
    hero_subtitle: "Curated luxury fashion for those who dare to stand apart.",
    hero_cta_text: "Shop Collection",
    hero_image_url: "",
    hero_image_url_2: "",
    hero_image_url_3: "",
    hero_image_url_4: "",
    hero_image_mobile_url: "",
    hero_image_mobile_url_2: "",
    hero_image_mobile_url_3: "",
    hero_image_mobile_url_4: "",
    // Help / info pages
    page_shipping_eyebrow: "Delivery",
    page_shipping_title: "Shipping Info",
    page_shipping_body: "",
    page_returns_eyebrow: "Easy Returns",
    page_returns_title: "Returns & Exchange",
    page_returns_body: "",
    page_size_eyebrow: "Find Your Fit",
    page_size_title: "Size Guide",
    page_size_body: "",
    page_faq_eyebrow: "Help Center",
    page_faq_title: "Frequently Asked Questions",
    page_faq_body: "",
    page_privacy_eyebrow: "Your Privacy",
    page_privacy_title: "Privacy Policy",
    page_privacy_body: "",
    page_terms_eyebrow: "The Fine Print",
    page_terms_title: "Terms & Conditions",
    page_terms_body: "",
    // About page images
    about_image_1: "",
    about_image_2: "",
    // Featured
    featured_eyebrow: "Curated for You",
    featured_section_title: "Featured Collection",
    // Unisex strip
    unisex_eyebrow: "One Family · One Fit",
    unisex_title: "Unisex by design",
    unisex_subtitle:
      "Every piece in the drop is cut for everyone. No men's. No women's. Just yours.",
    // Editorial
    editorial_title: "The Jhakkas Drop",
    editorial_description:
      "An exclusive capsule collection that pushes the boundaries of modern luxury. Each piece is meticulously crafted in limited quantities — once they're gone, they're gone.",
    editorial_cta: "Shop the Drop",
    editorial_image_url: "",
    // Lookbook (4 customizable images + custom title/eyebrow)
    lookbook_eyebrow: "Lookbook",
    lookbook_title: "In the wild",
    lookbook_image_1: "",
    lookbook_image_2: "",
    lookbook_image_3: "",
    lookbook_image_4: "",
    // Legacy single-image fallback
    lookbook_image_url: "",
    // Homepage video (Drop Reel)
    home_video_url: "",
    home_video_poster: "",
    home_video_title: "Watch the drop",
    home_video_description: "",
    // About
    about_eyebrow: "Our Story",
    about_title: "About Jhakkas",
    about_subtitle: "Where timeless craftsmanship meets modern luxury.",
    about_story1_title: "Crafted with Purpose",
    about_story1_body:
      "Born from a vision to make fashion accessible without compromise, Jhakkas represents the new standard of modern luxury.",
    about_stat1_value: "100%",
    about_stat1_label: "Quality Fabrics",
    about_stat2_value: "50K+",
    about_stat2_label: "Happy Customers",
    about_stat3_value: "2023",
    about_stat3_label: "Founded",
    about_promise_title: "Our Promise",
    // Contact
    contact_eyebrow: "Get in Touch",
    contact_title: "Contact Us",
    contact_subtitle: "We'd love to hear from you. Reach out for any questions or feedback.",
    // Footer
    newsletter_title: "Join the Jhakkas Club",
    newsletter_description:
      "Be the first to know about new drops, exclusive offers, and members-only events.",
    footer_tagline: "Where timeless craftsmanship meets modern luxury.",
    footer_copyright: "© 2026 Jhakkas. All rights reserved.",
    // Promo
    promo_banner_text: "",
    // Trust strip (4 cards under hero)
    trust_1_label: "Free shipping ৳5k+",
    trust_1_sub: "Across Bangladesh",
    trust_2_label: "30-day returns",
    trust_2_sub: "No questions asked",
    trust_3_label: "Secure checkout",
    trust_3_sub: "bKash · Nagad · Card",
    trust_4_label: "Drop every Friday",
    trust_4_sub: "Limited capsule",
  };
  const [settings, setSettings] = useState<Record<string, string>>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    mongo
      .from("site_settings")
      .select("key, value")
      .then(({ data }) => {
        const next = { ...defaults };
        (data || []).forEach((row) => {
          if (row.key in next) {
            next[row.key] = typeof row.value === "string" ? row.value : JSON.stringify(row.value);
          }
        });
        setSettings(next);
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));
    await mongo.from("site_settings").upsert(rows, { onConflict: "key" });
    invalidateSiteSettings();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const update = (k: string, v: string) => setSettings((s) => ({ ...s, [k]: v }));

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-2">Content Editor</p>
        <h1 className="font-serif text-4xl md:text-5xl text-foreground">Page Content</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Edit every visible text & image across the website.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <SettingCard icon={ImageIcon} title="Homepage — Hero (Desktop)">
          <Field
            label="Eyebrow Text"
            value={settings.hero_eyebrow}
            onChange={(v) => update("hero_eyebrow", v)}
          />
          <Field
            label="Main Title"
            value={settings.hero_title}
            onChange={(v) => update("hero_title", v)}
          />
          <Field
            label="Subtitle"
            value={settings.hero_subtitle}
            onChange={(v) => update("hero_subtitle", v)}
            textarea
          />
          <Field
            label="CTA Button Text"
            value={settings.hero_cta_text}
            onChange={(v) => update("hero_cta_text", v)}
          />
          <p className="text-[11px] text-muted-foreground -mt-1">
            Desktop / tablet hero images. Recommended: landscape (16:9 or wider).
          </p>
          <ImageUpload
            label="Desktop Hero 1 (main)"
            value={settings.hero_image_url}
            onChange={(v) => update("hero_image_url", v)}
            folder="hero"
          />
          <ImageUpload
            label="Desktop Hero 2 (optional)"
            value={settings.hero_image_url_2}
            onChange={(v) => update("hero_image_url_2", v)}
            folder="hero"
          />
          <ImageUpload
            label="Desktop Hero 3 (optional)"
            value={settings.hero_image_url_3}
            onChange={(v) => update("hero_image_url_3", v)}
            folder="hero"
          />
          <ImageUpload
            label="Desktop Hero 4 (optional)"
            value={settings.hero_image_url_4}
            onChange={(v) => update("hero_image_url_4", v)}
            folder="hero"
          />
          <p className="text-[11px] text-muted-foreground">
            Add 2–4 images for an auto-rotating hero slider. Leave extras blank to show only the
            first.
          </p>
        </SettingCard>

        <SettingCard icon={ImageIcon} title="Homepage — Hero (Mobile)">
          <p className="text-[11px] text-muted-foreground -mt-2">
            Mobile-only hero images. Recommended: portrait (9:16 or 4:5). If left blank, the desktop
            images will be used on mobile too.
          </p>
          <ImageUpload
            label="Mobile Hero 1 (main)"
            value={settings.hero_image_mobile_url}
            onChange={(v) => update("hero_image_mobile_url", v)}
            folder="hero"
          />
          <ImageUpload
            label="Mobile Hero 2 (optional)"
            value={settings.hero_image_mobile_url_2}
            onChange={(v) => update("hero_image_mobile_url_2", v)}
            folder="hero"
          />
          <ImageUpload
            label="Mobile Hero 3 (optional)"
            value={settings.hero_image_mobile_url_3}
            onChange={(v) => update("hero_image_mobile_url_3", v)}
            folder="hero"
          />
          <ImageUpload
            label="Mobile Hero 4 (optional)"
            value={settings.hero_image_mobile_url_4}
            onChange={(v) => update("hero_image_mobile_url_4", v)}
            folder="hero"
          />
        </SettingCard>

        <SettingCard icon={LayoutDashboard} title="Homepage — Featured Section">
          <Field
            label="Featured Eyebrow"
            value={settings.featured_eyebrow}
            onChange={(v) => update("featured_eyebrow", v)}
          />
          <Field
            label="Featured Title"
            value={settings.featured_section_title}
            onChange={(v) => update("featured_section_title", v)}
          />
          <Field
            label="Promo Banner Text (optional)"
            value={settings.promo_banner_text}
            onChange={(v) => update("promo_banner_text", v)}
            textarea
          />
        </SettingCard>

        <SettingCard icon={Type} title="Homepage — Unisex Strip">
          <Field
            label="Eyebrow (small text above)"
            value={settings.unisex_eyebrow}
            onChange={(v) => update("unisex_eyebrow", v)}
          />
          <Field
            label="Title"
            value={settings.unisex_title}
            onChange={(v) => update("unisex_title", v)}
          />
          <Field
            label="Subtitle"
            value={settings.unisex_subtitle}
            onChange={(v) => update("unisex_subtitle", v)}
            textarea
          />
        </SettingCard>

        <SettingCard icon={LayoutDashboard} title="Homepage — Editorial Block">
          <Field
            label="Editorial Title"
            value={settings.editorial_title}
            onChange={(v) => update("editorial_title", v)}
          />
          <Field
            label="Editorial Description"
            value={settings.editorial_description}
            onChange={(v) => update("editorial_description", v)}
            textarea
          />
          <Field
            label="Editorial CTA"
            value={settings.editorial_cta}
            onChange={(v) => update("editorial_cta", v)}
          />
          <ImageUpload
            label="Editorial Image (upload or paste URL)"
            value={settings.editorial_image_url}
            onChange={(v) => update("editorial_image_url", v)}
            folder="editorial"
          />
        </SettingCard>

        <SettingCard icon={ImageIcon} title="Homepage — Lookbook">
          <Field
            label="Section Eyebrow (small text)"
            value={settings.lookbook_eyebrow}
            onChange={(v) => update("lookbook_eyebrow", v)}
          />
          <Field
            label="Section Title"
            value={settings.lookbook_title}
            onChange={(v) => update("lookbook_title", v)}
          />
          <p className="text-[11px] text-muted-foreground mt-2">
            Suggested image ratios for best results:
            <br />• <strong>Image 1</strong> (large left, hero): <strong>3:4 portrait</strong> (e.g.
            900×1200)
            <br />• <strong>Image 2, 3, 4</strong>: <strong>3:2 landscape</strong> (e.g. 1200×800)
          </p>
          <ImageUpload
            label="Lookbook Image 1 — Hero (3:4 portrait)"
            value={settings.lookbook_image_1}
            onChange={(v) => update("lookbook_image_1", v)}
            folder="lookbook"
          />
          <ImageUpload
            label="Lookbook Image 2 (3:2 landscape)"
            value={settings.lookbook_image_2}
            onChange={(v) => update("lookbook_image_2", v)}
            folder="lookbook"
          />
          <ImageUpload
            label="Lookbook Image 3 (3:2 landscape)"
            value={settings.lookbook_image_3}
            onChange={(v) => update("lookbook_image_3", v)}
            folder="lookbook"
          />
          <ImageUpload
            label="Lookbook Image 4 (3:2 landscape)"
            value={settings.lookbook_image_4}
            onChange={(v) => update("lookbook_image_4", v)}
            folder="lookbook"
          />
        </SettingCard>

        <SettingCard icon={ImageIcon} title="Homepage — Drop Reel (Video)">
          <Field
            label="Section Title"
            value={settings.home_video_title}
            onChange={(v) => update("home_video_title", v)}
          />
          <Field
            label="Section Description"
            value={settings.home_video_description}
            onChange={(v) => update("home_video_description", v)}
            textarea
          />
          <VideoUpload
            label="Video (upload .mp4/.webm or paste URL)"
            value={settings.home_video_url}
            onChange={(v) => update("home_video_url", v)}
            folder="videos"
            maxSizeMB={50}
          />
          <ImageUpload
            label="Video Poster Image (optional — shows before play)"
            value={settings.home_video_poster}
            onChange={(v) => update("home_video_poster", v)}
            folder="videos"
          />
          <p className="text-[11px] text-muted-foreground">
            Leave the video URL blank to hide the &quot;Drop Reel&quot; section from the homepage.
          </p>
        </SettingCard>

        <SettingCard icon={Users} title="About Page">
          <Field
            label="Eyebrow"
            value={settings.about_eyebrow}
            onChange={(v) => update("about_eyebrow", v)}
          />
          <Field
            label="Title"
            value={settings.about_title}
            onChange={(v) => update("about_title", v)}
          />
          <Field
            label="Subtitle"
            value={settings.about_subtitle}
            onChange={(v) => update("about_subtitle", v)}
            textarea
          />
          <Field
            label="Story Section Title"
            value={settings.about_story1_title}
            onChange={(v) => update("about_story1_title", v)}
          />
          <Field
            label="Story Body"
            value={settings.about_story1_body}
            onChange={(v) => update("about_story1_body", v)}
            textarea
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Stat 1 Value"
              value={settings.about_stat1_value}
              onChange={(v) => update("about_stat1_value", v)}
            />
            <Field
              label="Stat 1 Label"
              value={settings.about_stat1_label}
              onChange={(v) => update("about_stat1_label", v)}
            />
            <Field
              label="Stat 2 Value"
              value={settings.about_stat2_value}
              onChange={(v) => update("about_stat2_value", v)}
            />
            <Field
              label="Stat 2 Label"
              value={settings.about_stat2_label}
              onChange={(v) => update("about_stat2_label", v)}
            />
            <Field
              label="Stat 3 Value"
              value={settings.about_stat3_value}
              onChange={(v) => update("about_stat3_value", v)}
            />
            <Field
              label="Stat 3 Label"
              value={settings.about_stat3_label}
              onChange={(v) => update("about_stat3_label", v)}
            />
          </div>
          <Field
            label="Promise Section Title"
            value={settings.about_promise_title}
            onChange={(v) => update("about_promise_title", v)}
          />
          <p className="text-[11px] text-muted-foreground mt-2">
            Recommended ratio: <strong>4:5 portrait</strong> (e.g. 1200×1500).
          </p>
          <ImageUpload
            label="About — Image 1 (Story section)"
            value={settings.about_image_1}
            onChange={(v) => update("about_image_1", v)}
            folder="about"
          />
          <ImageUpload
            label="About — Image 2 (Promise section)"
            value={settings.about_image_2}
            onChange={(v) => update("about_image_2", v)}
            folder="about"
          />
        </SettingCard>

        <SettingCard icon={Phone} title="Contact Page">
          <Field
            label="Eyebrow"
            value={settings.contact_eyebrow}
            onChange={(v) => update("contact_eyebrow", v)}
          />
          <Field
            label="Title"
            value={settings.contact_title}
            onChange={(v) => update("contact_title", v)}
          />
          <Field
            label="Subtitle"
            value={settings.contact_subtitle}
            onChange={(v) => update("contact_subtitle", v)}
            textarea
          />
          <Field
            label="Info Section Heading"
            value={settings.contact_section_title}
            onChange={(v) => update("contact_section_title", v)}
            placeholder="Reach Out"
          />
          <Field
            label="Email Label"
            value={settings.contact_email_label}
            onChange={(v) => update("contact_email_label", v)}
            placeholder="Email"
          />
          <Field
            label="Phone Label"
            value={settings.contact_phone_label}
            onChange={(v) => update("contact_phone_label", v)}
            placeholder="Phone"
          />
          <Field
            label="Hours Label"
            value={settings.contact_hours_label}
            onChange={(v) => update("contact_hours_label", v)}
            placeholder="Hours"
          />
          <Field
            label="Form Heading"
            value={settings.contact_form_title}
            onChange={(v) => update("contact_form_title", v)}
            placeholder="Send a Message"
          />
          <Field
            label="Submit Button Label"
            value={settings.contact_submit_label}
            onChange={(v) => update("contact_submit_label", v)}
            placeholder="Send Message"
          />
          <Field
            label="Form Note (below button)"
            value={settings.contact_form_note}
            onChange={(v) => update("contact_form_note", v)}
            textarea
          />
          <p className="text-[11px] text-muted-foreground">
            Phone, email & hours values are managed in Settings tab.
          </p>
        </SettingCard>

        <SettingCard icon={Phone} title="Home — Contact Strip">
          <Field
            label="Eyebrow"
            value={settings.home_locator_eyebrow}
            onChange={(v) => update("home_locator_eyebrow", v)}
            placeholder="Contact"
          />
          <Field
            label="Title"
            value={settings.home_locator_title}
            onChange={(v) => update("home_locator_title", v)}
            placeholder="Get in touch with us"
          />
          <Field
            label="Subtitle"
            value={settings.home_locator_subtitle}
            onChange={(v) => update("home_locator_subtitle", v)}
            textarea
          />
          <Field
            label="Button Label"
            value={settings.home_locator_cta}
            onChange={(v) => update("home_locator_cta", v)}
            placeholder="Contact us"
          />
        </SettingCard>

        <SettingCard icon={Type} title="Help Pages — Shipping / Returns / Size Guide / FAQ">
          <p className="text-[11px] text-muted-foreground -mt-2">
            Edit the public help pages linked in the footer. Leave body blank to use the built-in
            default.
          </p>

          <div className="space-y-3 border-l-2 border-border pl-3">
            <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-blu">
              Shipping (/shipping)
            </p>
            <Field
              label="Eyebrow"
              value={settings.page_shipping_eyebrow}
              onChange={(v) => update("page_shipping_eyebrow", v)}
            />
            <Field
              label="Title"
              value={settings.page_shipping_title}
              onChange={(v) => update("page_shipping_title", v)}
            />
            <Field
              label="Body"
              value={settings.page_shipping_body}
              onChange={(v) => update("page_shipping_body", v)}
              textarea
            />
          </div>

          <div className="space-y-3 border-l-2 border-border pl-3">
            <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-blu">
              Returns (/returns)
            </p>
            <Field
              label="Eyebrow"
              value={settings.page_returns_eyebrow}
              onChange={(v) => update("page_returns_eyebrow", v)}
            />
            <Field
              label="Title"
              value={settings.page_returns_title}
              onChange={(v) => update("page_returns_title", v)}
            />
            <Field
              label="Body"
              value={settings.page_returns_body}
              onChange={(v) => update("page_returns_body", v)}
              textarea
            />
          </div>

          <div className="space-y-3 border-l-2 border-border pl-3">
            <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-blu">
              Size Guide (/size-guide)
            </p>
            <Field
              label="Eyebrow"
              value={settings.page_size_eyebrow}
              onChange={(v) => update("page_size_eyebrow", v)}
            />
            <Field
              label="Title"
              value={settings.page_size_title}
              onChange={(v) => update("page_size_title", v)}
            />
            <Field
              label="Body"
              value={settings.page_size_body}
              onChange={(v) => update("page_size_body", v)}
              textarea
            />
          </div>

          <div className="space-y-3 border-l-2 border-border pl-3">
            <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-blu">
              FAQ (/faq)
            </p>
            <Field
              label="Eyebrow"
              value={settings.page_faq_eyebrow}
              onChange={(v) => update("page_faq_eyebrow", v)}
            />
            <Field
              label="Title"
              value={settings.page_faq_title}
              onChange={(v) => update("page_faq_title", v)}
            />
            <Field
              label="Body"
              value={settings.page_faq_body}
              onChange={(v) => update("page_faq_body", v)}
              textarea
            />
          </div>

          <div className="space-y-3 border-l-2 border-blu/40 pl-3">
            <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-blu">
              Privacy Policy (/privacy)
            </p>
            <Field
              label="Eyebrow"
              value={settings.page_privacy_eyebrow}
              onChange={(v) => update("page_privacy_eyebrow", v)}
            />
            <Field
              label="Title"
              value={settings.page_privacy_title}
              onChange={(v) => update("page_privacy_title", v)}
            />
            <Field
              label="Body"
              value={settings.page_privacy_body}
              onChange={(v) => update("page_privacy_body", v)}
              textarea
            />
          </div>

          <div className="space-y-3 border-l-2 border-blu/40 pl-3">
            <p className="font-mono-street text-[10px] tracking-[0.2em] uppercase text-blu">
              Terms & Conditions (/terms)
            </p>
            <Field
              label="Eyebrow"
              value={settings.page_terms_eyebrow}
              onChange={(v) => update("page_terms_eyebrow", v)}
            />
            <Field
              label="Title"
              value={settings.page_terms_title}
              onChange={(v) => update("page_terms_title", v)}
            />
            <Field
              label="Body"
              value={settings.page_terms_body}
              onChange={(v) => update("page_terms_body", v)}
              textarea
            />
          </div>
        </SettingCard>

        <SettingCard icon={LayoutDashboard} title="Footer & Newsletter">
          <Field
            label="Newsletter Title"
            value={settings.newsletter_title}
            onChange={(v) => update("newsletter_title", v)}
          />
          <Field
            label="Newsletter Description"
            value={settings.newsletter_description}
            onChange={(v) => update("newsletter_description", v)}
            textarea
          />
          <Field
            label="Footer Tagline"
            value={settings.footer_tagline}
            onChange={(v) => update("footer_tagline", v)}
          />
          <Field
            label="Copyright Text"
            value={settings.footer_copyright}
            onChange={(v) => update("footer_copyright", v)}
          />
        </SettingCard>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-10 py-3.5 bg-primary text-primary-foreground text-[11px] tracking-[0.2em] uppercase font-light hover:bg-gold hover:text-primary transition-all duration-300 disabled:opacity-50"
        >
          <Save size={14} strokeWidth={1.6} /> {saving ? "Saving..." : "Save All Content"}
        </button>
        {saved && (
          <span className="text-xs text-gold tracking-wide">
            ✓ Saved successfully — refresh to see changes
          </span>
        )}
      </div>
    </div>
  );
}

function SettingCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card border border-border/60 p-6 md:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-gold/10 flex items-center justify-center">
          <Icon size={16} className="text-gold" strokeWidth={1.6} />
        </div>
        <h2 className="font-serif text-xl text-foreground">{title}</h2>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  textarea?: boolean;
}) {
  return (
    <div>
      <label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-light mb-2 block">
        {label}
      </label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          placeholder={placeholder}
          className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background text-foreground focus:outline-none focus:border-gold transition-colors resize-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3.5 py-3 border border-border/70 text-sm bg-background text-foreground focus:outline-none focus:border-gold transition-colors"
        />
      )}
    </div>
  );
}
/* ===== ROLES & STAFF MANAGEMENT (admin-only) ===== */
type RoleRow = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  roles: ("admin" | "moderator" | "owner")[];
};

function RolesTab() {
  const { user } = useAuth();
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [profilesRes, rolesRes] = await Promise.all([
      mongo
        .from("profiles")
        .select("user_id, full_name, email, phone")
        .order("created_at", { ascending: false }),
      mongo.from("user_roles").select("user_id, role"),
    ]);
    const profiles = profilesRes.data || [];
    const roles = rolesRes.data || [];
    const map = new Map<string, RoleRow>();
    for (const p of profiles) {
      map.set(p.user_id, {
        user_id: p.user_id,
        full_name: p.full_name,
        email: p.email,
        phone: p.phone,
        roles: [],
      });
    }
    for (const r of roles) {
      let row = map.get(r.user_id);
      if (!row) {
        row = { user_id: r.user_id, full_name: null, email: null, phone: null, roles: [] };
        map.set(r.user_id, row);
      }
      if (r.role === "admin" || r.role === "moderator" || r.role === "owner") {
        row.roles.push(r.role);
      }
    }
    setRows(Array.from(map.values()));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const assignRole = async (userId: string, role: "admin" | "moderator") => {
    setBusy(userId + ":" + role);
    const { error } = await mongo.from("user_roles").insert({ user_id: userId, role });
    setBusy(null);
    if (error) {
      alert("Failed to assign role: " + error.message);
      return;
    }
    load();
  };

  const removeRole = async (userId: string, role: "admin" | "moderator") => {
    if (userId === user?.id && role === "admin") {
      if (!confirm("Are you sure you want to remove YOUR OWN admin access? You'll be locked out."))
        return;
    } else {
      if (!confirm(`Remove ${role} role from this user?`)) return;
    }
    setBusy(userId + ":-" + role);
    const { error } = await mongo
      .from("user_roles")
      .delete()
      .eq("user_id", userId)
      .eq("role", role);
    setBusy(null);
    if (error) {
      alert("Failed to remove role: " + error.message);
      return;
    }
    load();
  };

  const q = search.trim().toLowerCase();
  const staffRows = rows.filter((r) => r.roles.length > 0);
  const filteredAll = q
    ? rows.filter(
        (r) =>
          (r.email || "").toLowerCase().includes(q) ||
          (r.full_name || "").toLowerCase().includes(q) ||
          (r.phone || "").toLowerCase().includes(q),
      )
    : [];

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl md:text-3xl text-foreground">Roles & Staff</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Grant admin or moderator access. Moderators can manage orders, support chat, reviews and
          view customers.
        </p>
      </div>

      {/* Current staff */}
      <div className="mb-10">
        <h2 className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">
          Current Staff
        </h2>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : staffRows.length === 0 ? (
          <div className="text-sm text-muted-foreground border border-border bg-card p-6 text-center">
            No staff members yet.
          </div>
        ) : (
          <div className="space-y-2">
            {staffRows.map((r) => (
              <div
                key={r.user_id}
                className="bg-card border border-border p-4 flex flex-wrap items-center gap-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {r.full_name || "—"}
                    {r.user_id === user?.id && (
                      <span className="ml-2 text-[10px] tracking-widest uppercase text-gold">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {r.email || "no email"}
                    {r.phone ? ` • ${r.phone}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.roles.map((role) => {
                    const isOwnerRow = r.roles.includes("owner");
                    const isMainAdmin =
                      r.email?.trim().toLowerCase() === "samyalhasansaif@gmail.com";
                    const locked = isOwnerRow || isMainAdmin;
                    return (
                      <span
                        key={role}
                        className={`inline-flex items-center gap-1.5 text-[10px] tracking-widest uppercase px-2 py-1 ${
                          role === "owner"
                            ? "bg-foreground text-background"
                            : role === "admin"
                              ? "bg-gold text-black"
                              : "bg-secondary text-foreground border border-border"
                        }`}
                      >
                        {role}
                        {!locked && (role === "admin" || role === "moderator") && (
                          <button
                            onClick={() => removeRole(r.user_id, role)}
                            disabled={busy === r.user_id + ":-" + role}
                            className="hover:text-destructive disabled:opacity-50"
                            title={`Remove ${role}`}
                          >
                            <X size={11} />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Search & grant */}
      <div>
        <h2 className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">
          Grant Role to User
        </h2>
        <div className="relative mb-4 max-w-md">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, name or phone..."
            className="w-full pl-9 pr-3 py-2.5 border border-border text-sm bg-background focus:outline-none focus:border-gold"
          />
        </div>

        {!q ? (
          <p className="text-xs text-muted-foreground italic">
            Type to find a registered user, then assign admin or moderator.
          </p>
        ) : filteredAll.length === 0 ? (
          <div className="text-sm text-muted-foreground border border-border bg-card p-6 text-center">
            No users matched. The person must sign up first.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredAll.slice(0, 20).map((r) => {
              const isAdminAlready = r.roles.includes("admin");
              const isModAlready = r.roles.includes("moderator");
              const isOwner = r.roles.includes("owner");
              return (
                <div
                  key={r.user_id}
                  className="bg-card border border-border p-4 flex flex-wrap items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {r.full_name || "—"}
                      {isOwner && (
                        <span className="ml-2 text-[10px] tracking-widest uppercase bg-foreground text-background px-1.5 py-0.5">
                          Owner
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.email || "no email"}
                      {r.phone ? ` • ${r.phone}` : ""}
                    </p>
                  </div>
                  {isOwner ? (
                    <span className="text-[10px] tracking-widest uppercase text-muted-foreground italic">
                      Protected · cannot be modified
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => assignRole(r.user_id, "admin")}
                        disabled={isAdminAlready || busy === r.user_id + ":admin"}
                        className="px-3 py-1.5 text-[10px] tracking-widest uppercase bg-gold text-black hover:bg-gold-light disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isAdminAlready ? "Admin ✓" : "Make Admin"}
                      </button>
                      <button
                        onClick={() => assignRole(r.user_id, "moderator")}
                        disabled={isModAlready || busy === r.user_id + ":moderator"}
                        className="px-3 py-1.5 text-[10px] tracking-widest uppercase border border-border bg-background hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isModAlready ? "Moderator ✓" : "Make Moderator"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {filteredAll.length > 20 && (
              <p className="text-[11px] text-muted-foreground text-center pt-2">
                Showing first 20 of {filteredAll.length} matches. Refine your search.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
