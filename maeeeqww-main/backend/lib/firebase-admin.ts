import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { DecodedIdToken } from "firebase-admin/auth";
import { createPublicKey, verify } from "node:crypto";

let certificateCache: { expiresAt: number; certificates: Record<string, string> } | null = null;

async function verifyFirebaseIdTokenWithGoogleCertificates(token: string) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Missing FIREBASE_PROJECT_ID");

  const [headerSegment, payloadSegment, signatureSegment] = token.split(".");
  if (!headerSegment || !payloadSegment || !signatureSegment) throw new Error("Invalid token");

  const decodeSegment = (segment: string) =>
    JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as Record<string, unknown>;
  const header = decodeSegment(headerSegment);
  const payload = decodeSegment(payloadSegment);
  const kid = typeof header.kid === "string" ? header.kid : "";
  const now = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === "number" ? payload.exp : 0;
  const iat = typeof payload.iat === "number" ? payload.iat : 0;

  if (
    typeof payload.sub !== "string" ||
    !payload.sub ||
    typeof payload.aud !== "string" ||
    payload.aud !== projectId ||
    typeof payload.iss !== "string" ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    exp <= now ||
    iat > now + 300
  ) {
    throw new Error("Invalid Firebase token");
  }

  if (!certificateCache || certificateCache.expiresAt <= Date.now()) {
    const response = await fetch(
      "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com",
    );
    if (!response.ok) throw new Error("Could not load Firebase signing certificates");
    const certificates = (await response.json()) as Record<string, string>;
    const cacheControl = response.headers.get("cache-control");
    const maxAgeMatch = cacheControl?.match(/max-age=(\d+)/);
    const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
    certificateCache = {
      expiresAt: Date.now() + maxAge * 1000,
      certificates,
    };
  }

  const certificate = certificateCache.certificates[kid];
  if (!certificate) throw new Error("Firebase signing certificate not found");

  const signed = `${headerSegment}.${payloadSegment}`;
  const signature = Buffer.from(signatureSegment, "base64url");
  const valid = verify(
    "RSA-SHA256",
    Buffer.from(signed),
    createPublicKey(certificate),
    signature,
  );
  if (!valid) throw new Error("Invalid Firebase token signature");

  return payload;
}

function getServiceAccount() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccountJson) {
    throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON");
  }
  const decodedJson = serviceAccountJson.startsWith("BASE64:")
    ? Buffer.from(serviceAccountJson.slice("BASE64:".length), "base64").toString("utf8")
    : serviceAccountJson;
  const parsed: unknown = JSON.parse(decodedJson);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("project_id" in parsed) ||
    typeof parsed.project_id !== "string" ||
    !("client_email" in parsed) ||
    typeof parsed.client_email !== "string" ||
    !("private_key" in parsed) ||
    typeof parsed.private_key !== "string"
  ) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is invalid");
  }
  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: parsed.private_key,
  };
}

export function getFirebaseAdminAuth() {
  const app =
    getApps().find((candidate) => candidate.name === "jhakkas-firebase-admin") ??
    initializeApp({ credential: cert(getServiceAccount()) }, "jhakkas-firebase-admin");
  return getAuth(app);
}

export async function verifyFirebaseIdToken(token: string) {
  try {
    return await getFirebaseAdminAuth().verifyIdToken(token, true);
  } catch (error) {
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const payload = await verifyFirebaseIdTokenWithGoogleCertificates(token);
      const projectId = process.env.FIREBASE_PROJECT_ID ?? "";
      return {
        uid: String(payload.sub),
        aud: typeof payload.aud === "string" ? payload.aud : projectId,
        auth_time: typeof payload.auth_time === "number" ? payload.auth_time : 0,
        iat: typeof payload.iat === "number" ? payload.iat : 0,
        iss: typeof payload.iss === "string" ? payload.iss : "",
        sub: String(payload.sub),
        email: typeof payload.email === "string" ? payload.email : undefined,
        email_verified:
          typeof payload.email_verified === "boolean" ? payload.email_verified : undefined,
        name: typeof payload.name === "string" ? payload.name : undefined,
        phone_number: typeof payload.phone_number === "string" ? payload.phone_number : undefined,
        exp: typeof payload.exp === "number" ? payload.exp : 0,
        firebase: {
          sign_in_provider:
            typeof payload.firebase === "object" &&
            payload.firebase !== null &&
            typeof (payload.firebase as Record<string, unknown>).sign_in_provider === "string"
              ? ((payload.firebase as Record<string, unknown>).sign_in_provider as string)
              : undefined,
        },
      } as unknown as DecodedIdToken;
    }
    throw error;
  }
}
