import { useEffect, useState, useCallback, useRef } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "@/hooks/use-auth";
import type { Tables } from "@/integrations/mongodb/types";

export type ChatSession = Tables<"chat_sessions">;
export type ChatMessage = Tables<"chat_messages">;

/**
 * Manages the customer's current open chat session and its messages.
 * Realtime-enabled. One open session at a time per user.
 */
export function useChatSession() {
  const { user } = useAuth();
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const channelKeyRef = useRef(`chat-session-${Math.random().toString(36).slice(2)}`);

  // Load latest session for user
  const refresh = useCallback(async () => {
    if (!user) {
      setSession(null);
      setMessages([]);
      return;
    }
    setLoading(true);
    const { data: s } = await mongo
      .from("chat_sessions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    setSession(s ?? null);

    if (s) {
      const { data: msgs } = await mongo
        .from("chat_messages")
        .select("*")
        .eq("session_id", s.id)
        .order("created_at", { ascending: true });
      setMessages(msgs ?? []);
    } else {
      setMessages([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Realtime subscriptions
  useEffect(() => {
    if (!user || !session) return;

    const channel = mongo
      .channel(`${channelKeyRef.current}-${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `session_id=eq.${session.id}`,
        },
        (payload) => {
          setMessages((prev) => {
            const m = payload.new as ChatMessage;
            if (prev.some((x) => x.id === m.id)) return prev;
            return [...prev, m];
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_sessions",
          filter: `id=eq.${session.id}`,
        },
        (payload) => {
          setSession(payload.new as ChatSession);
        },
      )
      .subscribe();

    return () => {
      mongo.removeChannel(channel);
    };
  }, [user, session]);

  const startSession = useCallback(async () => {
    if (!user) throw new Error("Login required");
    const customerName =
      user.user_metadata.full_name || user.displayName || user.email || user.phone || "Customer";
    const { data, error } = await mongo
      .from("chat_sessions")
      .insert({ user_id: user.id, status: "open", customer_name: customerName })
      .select()
      .single();
    if (error) throw error;
    setSession(data);
    setMessages([]);
    return data;
  }, [user]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!user) throw new Error("Login required");
      let active = session;
      if (!active || active.status !== "open") {
        active = await startSession();
      }
      const { error } = await mongo.from("chat_messages").insert({
        session_id: active.id,
        sender_role: "customer",
        sender_user_id: user.id,
        message: text,
      });
      if (error) throw error;
    },
    [user, session, startSession],
  );

  return { session, messages, loading, sendMessage, startSession, refresh };
}
