import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { MessageCircle, X, Send, Lock, ArrowUpRight, Maximize2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useChatSession } from "@/hooks/use-chat-session";
import { useAdmin } from "@/hooks/use-admin";

export function ChatWidget() {
  const { user } = useAuth();
  useAdmin(); // keep hook order stable
  const location = useLocation();

  // Hide widget only on admin page & dedicated chat page.
  // Always show otherwise — including for admins on customer pages and after login.
  const hidden = location.pathname.startsWith("/admin") || location.pathname === "/chat";

  if (hidden) return null;

  return <ChatWidgetPanel user={user} />;
}

function ChatWidgetPanel({ user }: { user: ReturnType<typeof useAuth>["user"] }) {
  const [open, setOpen] = useState(false);
  const { session, messages, sendMessage } = useChatSession();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages.length]);

  const closed = session?.status === "closed";
  const canSend = !!user && (!session || session.status === "open");

  const handleSend = async () => {
    const text = input.trim();
    if (!text || !canSend) return;
    setSending(true);
    try {
      await sendMessage(text);
      setInput("");
    } catch (e) {
      console.error("[ChatWidget] send failed", e);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Toggle */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open support chat"
        className="fixed bottom-20 right-5 md:bottom-6 md:right-6 z-[100] w-14 h-14 !rounded-full shadow-2xl flex items-center justify-center hover:scale-105 transition-transform border-2 bg-white text-[#ff1744] border-[#ff1744] shadow-[0_0_20px_rgba(255,23,68,0.6)] dark:bg-black dark:text-[#39ff14] dark:border-[#39ff14] dark:shadow-[0_0_20px_rgba(57,255,20,0.6)]"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-36 right-5 md:bottom-24 md:right-6 z-[100] w-[92vw] max-w-sm h-[70vh] max-h-[560px] bg-card text-card-foreground border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-primary text-primary-foreground flex items-center justify-between">
            <div>
              <p className="font-serif text-sm tracking-wide">Jhakkas Support</p>
              <p className="text-[10px] opacity-70 uppercase tracking-[0.2em]">
                {closed ? "Chat closed" : "We reply ASAP"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/chat"
                onClick={() => setOpen(false)}
                aria-label="Open full chat"
                title="Open full view"
                className="p-1 rounded hover:bg-primary-foreground/10 transition-colors"
              >
                <Maximize2 size={16} />
              </Link>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          {!user ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3">
              <Lock size={28} className="opacity-60" />
              <p className="text-sm">Please log in to chat with us.</p>
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="text-xs uppercase tracking-[0.2em] underline text-primary"
              >
                Log in
              </Link>
            </div>
          ) : (
            <>
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-3 space-y-2 bg-background/50"
              >
                <div className="mr-auto bg-muted text-foreground rounded-lg px-3 py-2 text-sm max-w-[88%] border border-border/60">
                  <p className="text-[9px] uppercase tracking-[0.2em] opacity-70 mb-1">
                    Jhakkas Team
                  </p>
                  <p className="whitespace-pre-wrap break-words">
                    Leave your message here. Our team will get back to your question as soon as
                    possible.
                  </p>
                  <Link
                    to="/chat"
                    onClick={() => setOpen(false)}
                    className="mt-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-primary hover:underline"
                  >
                    View full <ArrowUpRight size={12} />
                  </Link>
                </div>
                {messages.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center mt-4">
                    Send a message to start the conversation.
                  </p>
                )}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                      m.sender_role === "customer"
                        ? "ml-auto bg-primary text-primary-foreground"
                        : "mr-auto bg-muted text-foreground"
                    }`}
                  >
                    {m.sender_role === "admin" && (
                      <p className="text-[9px] uppercase tracking-[0.2em] opacity-70 mb-1">
                        Jhakkas Team
                      </p>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.message}</p>
                  </div>
                ))}
                {closed && (
                  <p className="text-xs text-center text-muted-foreground pt-2 border-t border-border mt-3">
                    This chat was closed by Jhakkas Team. Send a new message to start a fresh chat.
                  </p>
                )}
              </div>

              {/* Input */}
              <div className="p-2 border-t border-border bg-card flex gap-2">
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
                  placeholder={closed ? "Start a new chat..." : "Type a message..."}
                  className="flex-1 px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
                  disabled={sending}
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={sending || !input.trim()}
                  className="px-3 bg-primary text-primary-foreground rounded-md disabled:opacity-50"
                  aria-label="Send"
                >
                  <Send size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
