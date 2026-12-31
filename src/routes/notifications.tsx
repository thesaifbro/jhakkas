import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Check, Trash2, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { useAuth } from "@/hooks/use-auth";
import { mongo } from "@/integrations/mongodb/client";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Jhakkas" },
      {
        name: "description",
        content: "Your notifications: order updates, replies, drops and flash sales.",
      },
    ],
  }),
  component: NotificationsPage,
});

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  created_at: string;
}

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function NotificationsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    load();
    const channel = mongo.channel(
      `notif-page-${user.id}-${Math.random().toString(36).slice(2, 8)}`,
    );
    channel
      .on(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        "postgres_changes" as any,
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => load(),
      )
      .subscribe();
    return () => {
      mongo.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, authLoading]);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await mongo
      .from("notifications" as never)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(200);
    setItems((data as Notification[]) || []);
    setLoading(false);
  };

  const markRead = async (id: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (mongo.from("notifications" as never) as any).update({ read: true }).eq("id", id);
    setItems((s) => s.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const remove = async (id: string) => {
    await mongo
      .from("notifications" as never)
      .delete()
      .eq("id", id);
    setItems((s) => s.filter((n) => n.id !== id));
  };

  const markAllRead = async () => {
    if (!user) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (mongo.from("notifications" as never) as any)
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    setItems((s) => s.map((n) => ({ ...n, read: true })));
  };

  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="max-w-3xl mx-auto px-4 md:px-6 pt-28 md:pt-32 pb-16">
        <div className="flex items-center gap-3 mb-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono-street tracking-[0.18em] uppercase text-muted-foreground hover:text-blu transition-colors"
          >
            <ArrowLeft size={14} /> Back
          </Link>
        </div>
        <div className="flex items-end justify-between gap-4 flex-wrap mb-8">
          <div>
            <p className="font-mono-street text-[11px] tracking-[0.22em] uppercase text-blu mb-2">
              Inbox
            </p>
            <h1 className="display-md text-foreground">Notifications</h1>
            <p className="text-sm text-muted-foreground font-light mt-2">
              {unread > 0 ? `${unread} unread` : "All caught up"}
            </p>
          </div>
          {unread > 0 && (
            <button
              onClick={markAllRead}
              className="font-mono-street text-[11px] tracking-[0.18em] uppercase text-blu hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-blu border-t-transparent rounded-full animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-border rounded-xl">
            <Bell size={36} className="mx-auto text-muted-foreground/40 mb-4" strokeWidth={1.5} />
            <p className="font-display text-2xl text-foreground mb-1">Nothing here yet</p>
            <p className="text-sm text-muted-foreground font-light">
              Order updates, replies and drops will appear here.
            </p>
          </div>
        ) : (
          <ul className="border border-border rounded-xl overflow-hidden bg-card divide-y divide-border">
            {items.map((n) => (
              <li
                key={n.id}
                className={`group relative px-4 md:px-5 py-4 transition-colors ${
                  n.read ? "bg-transparent" : "bg-blu/5"
                } hover:bg-secondary/40`}
              >
                <div className="flex gap-3">
                  {!n.read && <span className="mt-2 w-2 h-2 rounded-full bg-blu shrink-0" />}
                  <div className="flex-1 min-w-0">
                    {n.link ? (
                      <a href={n.link} onClick={() => markRead(n.id)} className="block">
                        <p className="text-sm md:text-base font-semibold text-foreground">
                          {n.title}
                        </p>
                        <p className="text-xs md:text-sm text-muted-foreground mt-1 leading-relaxed">
                          {n.message}
                        </p>
                      </a>
                    ) : (
                      <>
                        <p className="text-sm md:text-base font-semibold text-foreground">
                          {n.title}
                        </p>
                        <p className="text-xs md:text-sm text-muted-foreground mt-1 leading-relaxed">
                          {n.message}
                        </p>
                      </>
                    )}
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 mt-2 font-mono-street">
                      {timeAgo(n.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    {!n.read && (
                      <button
                        onClick={() => markRead(n.id)}
                        aria-label="Mark read"
                        className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-blu transition-colors"
                      >
                        <Check size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => remove(n.id)}
                      aria-label="Delete"
                      className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
