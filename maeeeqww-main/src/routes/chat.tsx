import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Send, Lock, ArrowLeft, History, MessageCircle, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useChatSession } from "@/hooks/use-chat-session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { mongo } from "@/integrations/mongodb/client";
import type { Tables } from "@/integrations/mongodb/types";

type ChatSession = Tables<"chat_sessions">;
type ChatMessage = Tables<"chat_messages">;

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Support Chat — Jhakkas" },
      { name: "description", content: "Chat with the Jhakkas support team." },
    ],
  }),
  component: ChatPage,
  errorComponent: ChatRouteErrorComponent,
});

function ChatRouteErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-2xl mb-2">Chat unavailable</h1>
        <p className="text-sm text-muted-foreground mb-4">
          {error instanceof Error ? error.message : "Something went wrong loading chat."}
        </p>
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-none text-sm"
          >
            Try again
          </button>
          <Link to="/" className="px-4 py-2 border border-border rounded-none text-sm">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ChatPage() {
  const { user, loading: authLoading } = useAuth();
  const { session, messages, sendMessage } = useChatSession();
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Chat history (all sessions, including closed ones)
  const [history, setHistory] = useState<ChatSession[]>([]);
  const [viewingSessionId, setViewingSessionId] = useState<string | null>(null);
  const [viewingMessages, setViewingMessages] = useState<ChatMessage[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/login" });
    }
  }, [authLoading, user, navigate]);

  // Load all sessions for this user
  useEffect(() => {
    if (!user) return;
    mongo
      .from("chat_sessions")
      .select("*")
      .eq("user_id", user.id)
      .order("last_message_at", { ascending: false })
      .then(({ data }) => setHistory(data || []));
  }, [user, session?.id, session?.status]);

  // Load messages for a historical session being viewed
  useEffect(() => {
    if (!viewingSessionId) {
      setViewingMessages([]);
      return;
    }
    mongo
      .from("chat_messages")
      .select("*")
      .eq("session_id", viewingSessionId)
      .order("created_at", { ascending: true })
      .then(({ data }) => setViewingMessages(data || []));
  }, [viewingSessionId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length, viewingMessages.length, viewingSessionId]);

  const closed = session?.status === "closed";
  const isViewingHistory = viewingSessionId !== null && viewingSessionId !== session?.id;
  const displayedMessages = isViewingHistory ? viewingMessages : messages;

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;
    setSending(true);
    try {
      await sendMessage(text);
      setInput("");
      setViewingSessionId(null); // jump back to current
    } catch (e) {
      console.error("[ChatPage] send failed", e);
    } finally {
      setSending(false);
    }
  };

  const renderHistoryList = () => (
    <div className="space-y-1">
      <button
        onClick={() => {
          setViewingSessionId(null);
          setHistoryOpen(false);
        }}
        className={`w-full text-left px-3 py-2 rounded-none text-sm transition-colors ${
          !isViewingHistory ? "bg-primary text-primary-foreground" : "hover:bg-muted"
        }`}
      >
        <p className="font-medium">Current chat</p>
        <p className="text-[10px] uppercase tracking-[0.2em] opacity-70 mt-0.5">
          {session ? (session.status === "open" ? "Active" : "Closed") : "New conversation"}
        </p>
      </button>
      {history
        .filter((s) => s.id !== session?.id)
        .map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setViewingSessionId(s.id);
              setHistoryOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-none text-sm transition-colors ${
              viewingSessionId === s.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            }`}
          >
            <p className="truncate">{new Date(s.last_message_at).toLocaleDateString()}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] opacity-70 mt-0.5">
              {s.status === "open" ? "Open" : "Closed"} ·{" "}
              {new Date(s.last_message_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </button>
        ))}
      {history.length === 0 && (
        <p className="text-xs text-muted-foreground text-center py-4">No previous chats yet.</p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-28 md:pt-32 pb-12 px-4">
        <div className="max-w-5xl mx-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft size={14} /> Back
          </Link>

          <div className="grid md:grid-cols-[260px_1fr] gap-4 h-[70vh]">
            {/* History sidebar — desktop */}
            <aside className="hidden md:flex flex-col bg-card text-card-foreground border border-border rounded-none overflow-hidden">
              <div className="px-4 py-3 border-b border-border bg-muted/30">
                <p className="text-xs uppercase tracking-[0.2em] font-medium flex items-center gap-2">
                  <History size={14} /> Chat History
                </p>
              </div>
              <div className="flex-1 overflow-y-auto p-2">{renderHistoryList()}</div>
            </aside>

            {/* Main chat area */}
            <div className="bg-card text-card-foreground border border-border rounded-none overflow-hidden flex flex-col">
              <div className="px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between">
                <div>
                  <h1 className="font-serif text-xl">Jhakkas Support</h1>
                  <p className="text-[10px] uppercase tracking-[0.25em] opacity-70 mt-1">
                    {isViewingHistory
                      ? "Viewing past chat (read-only)"
                      : closed
                        ? "Last chat closed — send a message to start a new one"
                        : "We're here to help"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  className="md:hidden p-2 rounded-none hover:bg-primary-foreground/10"
                  aria-label="Show chat history"
                >
                  <History size={18} />
                </button>
              </div>

              {!user ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6">
                  <Lock size={32} className="opacity-60" />
                  <p>Please log in to start chatting.</p>
                  <Link to="/login" className="text-xs uppercase tracking-[0.2em] underline">
                    Log in
                  </Link>
                </div>
              ) : (
                <>
                  <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50"
                  >
                    {!isViewingHistory && (
                      <div className="mr-auto bg-muted text-foreground rounded-none px-4 py-3 text-sm max-w-[82%] border border-border/60">
                        <p className="text-[9px] uppercase tracking-[0.25em] opacity-70 mb-1">
                          Jhakkas Team
                        </p>
                        <p className="whitespace-pre-wrap break-words">
                          Leave your message here. Our team will get back to your question as soon
                          as possible.
                        </p>
                      </div>
                    )}
                    {displayedMessages.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center mt-6">
                        {isViewingHistory
                          ? "No messages in this chat."
                          : "Send your first message — our team will reply soon."}
                      </p>
                    )}
                    {displayedMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`max-w-[75%] rounded-none px-4 py-2 text-sm ${
                          m.sender_role === "customer"
                            ? "ml-auto bg-primary text-primary-foreground"
                            : "mr-auto bg-muted text-foreground"
                        }`}
                      >
                        {m.sender_role === "admin" && (
                          <p className="text-[9px] uppercase tracking-[0.25em] opacity-70 mb-1">
                            Jhakkas Team
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{m.message}</p>
                        <p className="text-[9px] opacity-60 mt-1">
                          {new Date(m.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    ))}
                    {isViewingHistory && (
                      <p className="text-xs text-center text-muted-foreground pt-3 border-t border-border mt-3">
                        This is a previous chat. Switch to "Current chat" to send a new message.
                      </p>
                    )}
                    {!isViewingHistory && closed && (
                      <p className="text-xs text-center text-muted-foreground pt-3 border-t border-border mt-3">
                        Previous chat was closed. Send a new message to start a fresh conversation.
                      </p>
                    )}
                  </div>

                  {!isViewingHistory && (
                    <div className="p-3 border-t border-border bg-card flex gap-2">
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          }
                        }}
                        placeholder="Type a message..."
                        className="flex-1 px-3 py-2 text-sm bg-background border border-border rounded-none focus:outline-none focus:ring-1 focus:ring-primary"
                        disabled={sending}
                      />
                      <button
                        type="button"
                        onClick={handleSend}
                        disabled={sending || !input.trim()}
                        className="px-4 bg-primary text-primary-foreground rounded-none disabled:opacity-50 inline-flex items-center gap-2"
                      >
                        <Send size={16} /> Send
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Mobile history drawer */}
      {historyOpen && (
        <div className="md:hidden fixed inset-0 z-[110] flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setHistoryOpen(false)} />
          <aside className="relative w-[80%] max-w-xs bg-card text-card-foreground p-4 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs uppercase tracking-[0.2em] font-medium flex items-center gap-2">
                <MessageCircle size={14} /> Chat History
              </p>
              <button onClick={() => setHistoryOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderHistoryList()}</div>
          </aside>
        </div>
      )}

      <Footer />
    </div>
  );
}
