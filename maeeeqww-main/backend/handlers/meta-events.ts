import { getMongoDatabase } from "../lib/mongo";

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function readJson(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return jsonError("Invalid request body", 400);
    }
    return body as Record<string, unknown>;
  } catch {
    return jsonError("Invalid JSON request body", 400);
  }
}

export async function handleMetaEvent(request: Request): Promise<Response> {
  const body = await readJson(request);
  if (body instanceof Response) return body;

  let storedSettings: { pixel_id?: unknown; access_token?: unknown } | null = null;
  try {
    const db = await getMongoDatabase();
    storedSettings = (await db
      .collection("meta_settings")
      .findOne({ key: "meta" })) as unknown as {
      pixel_id?: unknown;
      access_token?: unknown;
    } | null;
  } catch (error) {
    console.error("Could not load stored Meta settings", error);
  }
  const token =
    (typeof storedSettings?.access_token === "string" && storedSettings.access_token
      ? storedSettings.access_token
      : process.env.META_CAPI_ACCESS_TOKEN) ?? "";
  const pixelId =
    (typeof body.pixel_id === "string" && /^\d+$/.test(body.pixel_id)
      ? body.pixel_id
      : typeof storedSettings?.pixel_id === "string"
        ? storedSettings.pixel_id
        : process.env.META_PIXEL_ID) ?? "";
  const eventName = typeof body.event_name === "string" ? body.event_name : "";
  const eventId = typeof body.event_id === "string" ? body.event_id : "";
  if (!token || !pixelId) {
    return jsonError("Meta Conversions API is not configured", 503);
  }
  if (!["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase"].includes(eventName)) {
    return jsonError("Unsupported Meta event", 400);
  }
  if (!eventId) return jsonError("Event ID is required", 400);

  const customData =
    typeof body.custom_data === "object" &&
    body.custom_data !== null &&
    !Array.isArray(body.custom_data)
      ? (body.custom_data as Record<string, unknown>)
      : {};

  const payload = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        event_source_url:
          typeof body.event_source_url === "string" ? body.event_source_url : undefined,
        action_source: "website",
        custom_data: customData,
        user_data: {
          client_ip_address:
            request.headers.get("fly-client-ip") ??
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
            undefined,
          client_user_agent: request.headers.get("user-agent") ?? undefined,
        },
      },
    ],
  };

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, access_token: token }),
    },
  );
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    console.error("Meta Conversions API rejected event", result);
    return jsonError("Meta rejected the event", 502);
  }
  return Response.json({ status: "ok", result });
}
