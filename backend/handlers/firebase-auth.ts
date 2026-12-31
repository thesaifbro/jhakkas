import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getFirebaseAdminAuth, verifyFirebaseIdToken } from "../lib/firebase-admin";
import { getMongoDatabase } from "../lib/mongo";

const scryptAsync = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });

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

function normalizePhone(value: unknown) {
  if (typeof value !== "string") return null;
  const phone = value.replace(/[\s()-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

function isValidPassword(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const length = [...value].length;
  return length >= 10 && length <= 128;
}

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function handleFirebaseSession(request: Request) {
  const decoded = await verifyBearer(request);
  if (decoded instanceof Response) return decoded;
  if (
    decoded.firebase?.sign_in_provider === "password" &&
    decoded.email &&
    !decoded.email_verified
  ) {
    return jsonError("Verify your email before using your account.", 403);
  }

  try {
    const db = await getMongoDatabase();
    const now = new Date().toISOString();
    await db.collection("profiles").updateOne(
      { user_id: decoded.uid },
      {
        $setOnInsert: {
          id: decoded.uid,
          user_id: decoded.uid,
          full_name: decoded.name ?? null,
          email: decoded.email ?? null,
          phone: decoded.phone_number ?? null,
          created_at: now,
        },
        $set: { updated_at: now },
      },
      { upsert: true },
    );
    const adminUids = (process.env.ADMIN_FIREBASE_UIDS ?? "")
      .split(",")
      .map((uid) => uid.trim())
      .filter(Boolean);
    const mainAdminEmail = (process.env.MAIN_ADMIN_EMAIL ?? "").trim().toLowerCase();
    const isMainAdmin =
      Boolean(mainAdminEmail) && (decoded.email?.trim().toLowerCase() ?? "") === mainAdminEmail;
    if (adminUids.includes(decoded.uid) || isMainAdmin) {
      await db.collection("user_roles").updateOne(
        { user_id: decoded.uid, role: "admin" },
        {
          $setOnInsert: {
            id: `${decoded.uid}:admin`,
            user_id: decoded.uid,
            role: "admin",
            created_at: now,
          },
        },
        { upsert: true },
      );
    }
    return Response.json({
      user_id: decoded.uid,
      expires_at: Number(decoded.exp),
    });
  } catch (error) {
    console.error("Firebase MongoDB session initialization failed", error);
    return Response.json({
      user_id: decoded.uid,
      expires_at: Number(decoded.exp),
    });
  }
}

export async function handlePhonePasswordRegistration(request: Request) {
  const decoded = await verifyBearer(request);
  if (decoded instanceof Response) return decoded;
  const body = await readJson(request);
  if (body instanceof Response) return body;
  if (!isValidPassword(body.password)) {
    return jsonError("Password must be between 10 and 128 characters", 400);
  }
  if (
    decoded.firebase?.sign_in_provider !== "phone" ||
    !decoded.phone_number ||
    decoded.phone_number !== normalizePhone(decoded.phone_number)
  ) {
    return jsonError("Verify your phone number by SMS before setting a password", 403);
  }

  try {
    const db = await getMongoDatabase();
    const salt = randomBytes(16);
    const passwordHash = await scryptAsync(body.password, salt);
    await db.collection("firebase_phone_passwords").updateOne(
      { firebase_uid: decoded.uid },
      {
        $set: {
          phone: decoded.phone_number,
          password_salt: salt.toString("hex"),
          password_hash: passwordHash.toString("hex"),
          updated_at: new Date().toISOString(),
        },
        $setOnInsert: { created_at: new Date().toISOString() },
      },
      { upsert: true },
    );
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Phone password registration failed", error);
    return jsonError("Could not finish setting up the phone account", 503);
  }
}

export async function handlePhonePasswordLogin(request: Request) {
  const body = await readJson(request);
  if (body instanceof Response) return body;
  const phone = normalizePhone(body.phone);
  if (!phone || !isValidPassword(body.password)) {
    return jsonError("Phone number or password is incorrect", 401);
  }

  try {
    const db = await getMongoDatabase();
    const ipAddress = request.headers.get("fly-client-ip") ?? "local";
    const phoneHash = hashValue(phone);
    const ipHash = hashValue(ipAddress);
    const now = new Date();
    const cutoff = new Date(now.getTime() - 15 * 60 * 1000);
    const attempt = await db.collection("firebase_phone_login_attempts").findOneAndUpdate(
      { phone_hash: phoneHash, ip_hash: ipHash },
      [
        {
          $set: {
            phone_hash: phoneHash,
            ip_hash: ipHash,
            attempts: {
              $cond: [
                { $lt: [{ $ifNull: ["$window_started_at", new Date(0)] }, cutoff] },
                1,
                { $add: [{ $ifNull: ["$attempts", 0] }, 1] },
              ],
            },
            window_started_at: {
              $cond: [
                { $lt: [{ $ifNull: ["$window_started_at", new Date(0)] }, cutoff] },
                now,
                { $ifNull: ["$window_started_at", now] },
              ],
            },
          },
        },
      ],
      { upsert: true, returnDocument: "after" },
    );
    if (Number(attempt?.attempts) > 5) {
      return jsonError("Too many attempts. Try again in 15 minutes.", 429);
    }

    const credential = await db.collection("firebase_phone_passwords").findOne({ phone });
    const salt = credential ? Buffer.from(credential.password_salt, "hex") : Buffer.alloc(16);
    const expected = credential ? Buffer.from(credential.password_hash, "hex") : Buffer.alloc(64);
    const actual = await scryptAsync(body.password, salt);
    if (!credential || expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return jsonError("Phone number or password is incorrect", 401);
    }

    const customToken = await getFirebaseAdminAuth().createCustomToken(credential.firebase_uid);
    return Response.json({ custom_token: customToken });
  } catch (error) {
    console.error("Phone password sign-in failed", error);
    return jsonError("Phone sign-in is temporarily unavailable", 503);
  }
}
