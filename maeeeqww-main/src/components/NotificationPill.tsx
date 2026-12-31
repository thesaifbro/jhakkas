import { Bell, Check, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "@/hooks/use-auth";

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

export function NotificationPill() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((n) => !n.read).length;

  const load = async () => {
    if (!user) return;
    const { data } = await mongo
      .from("notifications" as never)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);
    setItems((data as Notification[]) || []);
  };

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    load();
    // Unique channel name per mount to avoid "add callbacks after subscribe" in StrictMode.
    const channel = mongo.channel(`notif-${user.id}-${Math.random().toString(36).slice(2, 8)}`);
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
  }, [user?.id]);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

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

  if (!user) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="nav-pill nav-pill-item w-11 h-11 md:w-12 md:h-12 flex items-center justify-center text-bone hover:text-blu shrink-0 relative"
      >
        <Bell size={17} strokeWidth={2} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-orng text-ink text-[10px] font-bold flex items-center justify-center rounded-full font-mono-street animate-pulse-glow">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-[340px] max-w-[calc(100vw-2rem)] bg-card border border-border shadow-2xl rounded-xl overflow-hidden z-[70]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/40">
            <p className="font-display text-sm uppercase tracking-wider">Notifications</p>
            <div className="flex items-center gap-2">
              {unread > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-[10px] tracking-wider uppercase text-blu hover:underline font-mono-street"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto scrollbar-thin">
            {items.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Bell
                  size={28}
                  className="mx-auto text-muted-foreground/40 mb-3"
                  strokeWidth={1.5}
                />
                <p className="text-sm text-muted-foreground font-light">You're all caught up.</p>
              </div>
            ) : (
              items.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className={`group relative px-4 py-3 border-b border-border/60 last:border-0 transition-colors ${
                    n.read ? "bg-transparent" : "bg-blu/5"
                  } hover:bg-secondary/40`}
                >
                  <div className="flex gap-3">
                    {!n.read && <span className="mt-1.5 w-2 h-2 rounded-full bg-blu shrink-0" />}
                    <div className="flex-1 min-w-0">
                      {n.link ? (
                        <a
                          href={n.link}
                          onClick={() => {
                            markRead(n.id);
                            setOpen(false);
                          }}
                          className="block"
                        >
                          <p className="text-sm font-medium text-foreground truncate">{n.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                            {n.message}
                          </p>
                        </a>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-foreground truncate">{n.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                            {n.message}
                          </p>
                        </>
                      )}
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70 mt-1.5 font-mono-street">
                        {timeAgo(n.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!n.read && (
                        <button
                          onClick={() => markRead(n.id)}
                          aria-label="Mark read"
                          className="p-1 hover:text-blu text-muted-foreground"
                        >
                          <Check size={13} />
                        </button>
                      )}
                      <button
                        onClick={() => remove(n.id)}
                        aria-label="Delete"
                        className="p-1 hover:text-destructive text-muted-foreground"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* View all link to dedicated notifications page */}
          <a
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block text-center px-4 py-3 border-t border-border bg-secondary/30 hover:bg-secondary/60 font-mono-street text-[11px] tracking-[0.2em] uppercase text-blu transition-colors"
          >
            View all
          </a>
        </div>
      )}
    </div>
  );
}
