import { verifyFirebaseIdToken } from "../lib/firebase-admin";
import { getMongoDatabase, isMongoAdmin } from "../lib/mongo";

async function readJson(request: Request): Promise<Record<string, unknown> | Response> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return Response.json({ error: "Invalid request body" }, { status: 400 });
    }
    return body as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON request body" }, { status: 400 });
  }
}

async function verifyAdmin(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }
  try {
    const decoded = await verifyFirebaseIdToken(authorization.slice(7));
    if (!(await isMongoAdmin(decoded.uid, decoded.email))) {
      return Response.json({ error: "Admin access required" }, { status: 403 });
    }
    return decoded;
  } catch {
    return Response.json({ error: "Firebase session is invalid or expired" }, { status: 401 });
  }
}

export async function handleMetaSettingsGet(request: Request): Promise<Response> {
  const admin = await verifyAdmin(request);
  if (admin instanceof Response) return admin;
  try {
    const db = await getMongoDatabase();
    const settings = await db.collection("meta_settings").findOne({ key: "meta" });
    return Response.json({
      pixel_id: typeof settings?.pixel_id === "string" ? settings.pixel_id : "",
      access_token_configured: typeof settings?.access_token === "string" && settings.access_token.length > 0,
    });
  } catch (error) {
    console.error("Could not load Meta settings", error);
    return Response.json({ error: "Could not load Meta settings" }, { status: 503 });
  }
}

export async function handleMetaSettingsSave(request: Request): Promise<Response> {
  const admin = await verifyAdmin(request);
  if (admin instanceof Response) return admin;
  const body = await readJson(request);
  if (body instanceof Response) return body;

  const pixelId = typeof body.pixel_id === "string" ? body.pixel_id.replace(/\D/g, "") : "";
  const accessToken = typeof body.access_token === "string" ? body.access_token.trim() : "";
  if (!pixelId) return Response.json({ error: "A valid Meta Pixel ID is required" }, { status: 400 });

  try {
    const db = await getMongoDatabase();
    const existing = await db.collection("meta_settings").findOne({ key: "meta" });
    await db.collection("meta_settings").updateOne(
      { key: "meta" },
      {
        $set: {
          pixel_id: pixelId,
          ...(accessToken ? { access_token: accessToken } : {}),
          updated_at: new Date().toISOString(),
        },
        $setOnInsert: { created_at: new Date().toISOString() },
      },
      { upsert: true },
    );
    return Response.json({
      status: "ok",
      pixel_id: pixelId,
      access_token_configured:
        accessToken.length > 0 ||
        (typeof existing?.access_token === "string" && existing.access_token.length > 0),
    });
  } catch (error) {
    console.error("Could not save Meta settings", error);
    return Response.json({ error: "Could not save Meta settings" }, { status: 503 });
  }
}
