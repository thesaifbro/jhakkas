import { useEffect, useRef, useState, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "@/hooks/use-auth";
import type { Tables } from "@/integrations/mongodb/types";
import { Send, X, MessageCircle } from "lucide-react";

type Session = Tables<"chat_sessions">;
type Message = Tables<"chat_messages">;

export function SupportChatTab() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    let q = mongo.from("chat_sessions").select("*").order("last_message_at", { ascending: false });
    if (filter !== "all") q = q.eq("status", filter);
    const { data } = await q;
    setSessions(data ?? []);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  // Realtime: refresh session list on any change
  useEffect(() => {
    const ch = mongo
      .channel("admin-chat-sessions")
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_sessions" }, () => {
        loadSessions();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, () => {
        loadSessions();
      })
      .subscribe();
    return () => {
      mongo.removeChannel(ch);
    };
  }, [loadSessions]);

  // Load active session messages + realtime
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await mongo
        .from("chat_messages")
        .select("*")
        .eq("session_id", activeId)
        .order("created_at", { ascending: true });
      if (!cancelled) setMessages(data ?? []);
    })();

    const ch = mongo
      .channel(`admin-chat-${activeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `session_id=eq.${activeId}`,
        },
        (payload) => {
          setMessages((prev) => {
            const m = payload.new as Message;
            if (prev.some((x) => x.id === m.id)) return prev;
            return [...prev, m];
          });
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      mongo.removeChannel(ch);
    };
  }, [activeId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length]);

  const activeSession = sessions.find((s) => s.id === activeId) || null;

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !activeId || !user) return;
    setSending(true);
    const { error } = await mongo.from("chat_messages").insert({
      session_id: activeId,
      sender_role: "admin",
      sender_user_id: user.id,
      message: text,
    });
    if (!error) setInput("");
    else console.error("[SupportChatTab] send failed", error);
    setSending(false);
  };

  const handleClose = async () => {
    if (!activeId) return;
    if (!confirm("Close this chat? Customer won't be able to reply until they start a new one."))
      return;
    const { error } = await mongo
      .from("chat_sessions")
      .update({ status: "closed" })
      .eq("id", activeId);
    if (error) console.error("[SupportChatTab] close failed", error);
    else loadSessions();
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-2xl mb-2">Support Chat</h2>
        <p className="text-xs text-muted-foreground tracking-wide">
          Reply to customer messages. Closing a chat blocks the customer from replying — they must
          open a new chat.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 h-[calc(100vh-12rem)] lg:h-[70vh] bg-card border border-border rounded-lg overflow-hidden">
        {/* Sessions list */}
        <div className={`border-r border-border flex-col ${activeId ? "hidden lg:flex" : "flex"}`}>
          <div className="p-3 border-b border-border flex gap-1">
            {(["open", "closed", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] rounded-sm ${
                  filter === f
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && <p className="p-4 text-xs text-muted-foreground">Loading...</p>}
            {!loading && sessions.length === 0 && (
              <p className="p-4 text-xs text-muted-foreground text-center">No chats here.</p>
            )}
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`w-full text-left p-3 border-b border-border hover:bg-muted transition-colors ${
                  activeId === s.id ? "bg-muted" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium truncate">{s.customer_name || "Customer"}</p>
                  <span
                    className={`text-[9px] uppercase tracking-[0.15em] px-1.5 py-0.5 rounded ${
                      s.status === "open"
                        ? "bg-green-500/15 text-green-600"
                        : "bg-muted-foreground/15 text-muted-foreground"
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {new Date(s.last_message_at).toLocaleString()}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Active conversation */}
        <div className={`flex-col min-w-0 min-h-0 ${activeId ? "flex" : "hidden lg:flex"}`}>
          {!activeSession ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <MessageCircle size={32} className="opacity-50" />
              <p className="text-sm">Select a chat from the list</p>
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    onClick={() => setActiveId(null)}
                    className="lg:hidden text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground shrink-0"
                    aria-label="Back to chats"
                  >
                    ← Back
                  </button>
                  <div className="min-w-0">
                    <p className="font-medium truncate">
                      {activeSession.customer_name || "Customer"}
                    </p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-[0.2em]">
                      {activeSession.status}
                    </p>
                  </div>
                </div>
                {activeSession.status === "open" && (
                  <button
                    onClick={handleClose}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] border border-destructive/50 text-destructive rounded-sm hover:bg-destructive/10 shrink-0"
                  >
                    <X size={12} /> <span className="hidden sm:inline">Close Chat</span>
                  </button>
                )}
              </div>

              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-2 bg-background/40"
              >
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                      m.sender_role === "admin"
                        ? "ml-auto bg-primary text-primary-foreground"
                        : "mr-auto bg-muted text-foreground"
                    }`}
                  >
                    <p className="text-[9px] uppercase tracking-[0.2em] opacity-70 mb-1">
                      {m.sender_role === "admin"
                        ? "Jhakkas Team"
                        : activeSession.customer_name || "Customer"}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{m.message}</p>
                    <p className="text-[9px] opacity-60 mt-1">
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))}
              </div>

              {activeSession.status === "open" ? (
                <div className="p-3 border-t border-border bg-card flex gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Reply as Jhakkas Team..."
                    className="flex-1 px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
                    disabled={sending}
                  />
                  <button
                    onClick={handleSend}
                    disabled={sending || !input.trim()}
                    className="px-4 bg-primary text-primary-foreground rounded-md disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    <Send size={16} /> Send
                  </button>
                </div>
              ) : (
                <div className="p-3 border-t border-border bg-muted text-center text-xs text-muted-foreground">
                  This chat is closed. The customer can start a new chat.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
