import type { DecodedIdToken } from "firebase-admin/auth";
import { verifyFirebaseIdToken } from "../lib/firebase-admin";
import { getMongoDatabase } from "../lib/mongo";

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function verifyBearer(request: Request): Promise<DecodedIdToken | Response> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return jsonError("Authentication required", 401);
  try {
    return await verifyFirebaseIdToken(authorization.slice(7));
  } catch (error) {
    console.warn("Firebase token verification failed", error);
    return jsonError("Firebase session is invalid or expired", 401);
  }
}

function escapeHtml(value: unknown) {
  return String(value ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function handleOrderNotification(request: Request) {
  const decoded = await verifyBearer(request);
  if (decoded instanceof Response) return decoded;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body", 400);
  }
  if (
    typeof body !== "object" ||
    body === null ||
    !("orderId" in body) ||
    typeof body.orderId !== "string"
  ) {
    return jsonError("Invalid order notification request", 400);
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    return Response.json({ ok: true, skipped: true, reason: "telegram_not_configured" });
  }

  try {
    const db = await getMongoDatabase();
    const order = await db.collection("orders").findOne({
      id: body.orderId,
      user_id: decoded.uid,
    });
    if (!order) return jsonError("Order not found", 404);

    try {
      await db.collection("sent_order_notifications").insertOne({
        order_id: order.id,
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) {
        return Response.json({ ok: true, deduped: true });
      }
      throw error;
    }

    const items = Array.isArray(order.items)
      ? order.items
          .map(
            (item: Record<string, unknown>) =>
              `• ${escapeHtml(item.name)} (${escapeHtml(item.size || "-")}/${escapeHtml(item.color || "-")}) × ${escapeHtml(item.quantity)} — ৳${Number(item.price) * Number(item.quantity)}`,
          )
          .join("\n")
      : "—";
    const text = [
      "<b>New Order Received</b>",
      `Order ID: ${escapeHtml(order.id)}`,
      `Customer: ${escapeHtml(order.customer_name)}`,
      `Phone: ${escapeHtml(order.customer_phone)}`,
      `Email: ${escapeHtml(order.customer_email)}`,
      `Payment: ${escapeHtml(order.payment_method)}`,
      `Address: ${escapeHtml(order.shipping_address)}`,
      `Notes: ${escapeHtml(order.notes)}`,
      "",
      "<b>Items</b>",
      items,
      "",
      `Subtotal: ৳${Number(order.subtotal)}`,
      `Shipping: ৳${Number(order.shipping_fee)}`,
      `Discount: -৳${Number(order.discount_amount)}`,
      `<b>Total: ৳${Number(order.total)}</b>`,
    ].join("\n");
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
    if (!response.ok) {
      console.error("Telegram order notification failed", {
        status: response.status,
        body: await response.text(),
      });
      await db.collection("sent_order_notifications").deleteOne({ order_id: order.id });
      return jsonError("Could not send order notification", 502);
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Order notification failed", error);
    return jsonError("Could not send order notification", 500);
  }
}
