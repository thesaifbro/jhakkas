import "dotenv/config";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { handleMetaCatalog } from "./handlers/meta-catalog";
import {
  handleFirebaseSession,
  handlePhonePasswordLogin,
  handlePhonePasswordRegistration,
} from "./handlers/firebase-auth";
import { handleMongoQuery, handleMongoRpc } from "./handlers/mongo-api";
import { handleOrderNotification } from "./handlers/order-notification";
import { getMongoDatabase } from "./lib/mongo";
import { handleMetaEvent } from "./handlers/meta-events";
import { handleMetaSettingsGet, handleMetaSettingsSave } from "./handlers/meta-settings";

const port = Number(process.env.PORT ?? 8081);
const maxRequestBodyBytes = 2 * 1024 * 1024;

class PayloadTooLargeError extends Error {}

const postHandlers: Record<string, (request: Request) => Promise<Response>> = {
  "/meta/events": handleMetaEvent,
};

const authHandlers: Record<string, (request: Request) => Promise<Response>> = {
  "/auth/session": handleFirebaseSession,
  "/auth/phone/password/register": handlePhonePasswordRegistration,
  "/auth/phone/password/login": handlePhonePasswordLogin,
  "/functions/notify-order": handleOrderNotification,
  "/meta/settings": handleMetaSettingsSave,
};

const databaseHandlers: Record<string, (request: Request) => Promise<Response>> = {
  "/db/query": handleMongoQuery,
  "/db/rpc": handleMongoRpc,
};

function isAllowedAuthOrigin(origin: string | undefined) {
  if (!origin) return true;
  const allowedOrigins = (process.env.FRONTEND_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.push("http://localhost:8080", "http://localhost:5173");
  }
  for (const allowedOrigin of allowedOrigins) {
    if (allowedOrigin === origin) return true;
    if (allowedOrigin.includes("*")) {
      const [prefix, suffix = ""] = allowedOrigin.split("*", 2);
      if (origin.startsWith(prefix) && origin.endsWith(suffix)) return true;
    }
  }
  return false;
}

async function toWebRequest(incoming: IncomingMessage): Promise<Request> {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) {
    if (value) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }

  const method = incoming.method ?? "GET";
  const init: RequestInit = { method, headers };

  if (method !== "GET" && method !== "HEAD") {
    const chunks: Buffer[] = [];
    let bodySize = 0;
    for await (const chunk of incoming) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bodySize += buffer.length;
      if (bodySize > maxRequestBodyBytes) {
        throw new PayloadTooLargeError("Request body exceeds the 2 MB limit");
      }
      chunks.push(buffer);
    }
    init.body = Buffer.concat(chunks).toString("utf8");
  }

  return new Request(new URL(incoming.url ?? "/", "http://localhost"), init);
}

async function writeResponse(response: Response, outgoing: ServerResponse) {
  outgoing.statusCode = response.status;
  response.headers.forEach((value, name) => outgoing.setHeader(name, value));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}

async function handleRequest(incoming: IncomingMessage, outgoing: ServerResponse): Promise<void> {
  const url = new URL(incoming.url ?? "/", "http://localhost");

  if (url.pathname === "/meta/settings" && incoming.method === "GET") {
    const origin = incoming.headers.origin;
    if (!isAllowedAuthOrigin(origin)) {
      await writeResponse(
        Response.json({ error: "Origin is not allowed" }, { status: 403 }),
        outgoing,
      );
      return;
    }
    if (origin) outgoing.setHeader("Access-Control-Allow-Origin", origin);
    outgoing.setHeader("Vary", "Origin");
    await writeResponse(await handleMetaSettingsGet(await toWebRequest(incoming)), outgoing);
    return;
  }

  if (
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/db/") ||
    url.pathname.startsWith("/functions/")
  ) {
    const origin = incoming.headers.origin;
    if (!isAllowedAuthOrigin(origin)) {
      await writeResponse(
        Response.json({ error: "Origin is not allowed" }, { status: 403 }),
        outgoing,
      );
      return;
    }
    if (origin) outgoing.setHeader("Access-Control-Allow-Origin", origin);
    outgoing.setHeader("Vary", "Origin");
    outgoing.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    outgoing.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    outgoing.setHeader("Access-Control-Max-Age", "600");

    if (incoming.method === "OPTIONS") {
      outgoing.statusCode = 204;
      outgoing.end();
      return;
    }

    const handler = authHandlers[url.pathname] ?? databaseHandlers[url.pathname];
    if (!handler) {
      await writeResponse(Response.json({ error: "Not found" }, { status: 404 }), outgoing);
      return;
    }
    if (incoming.method !== "POST") {
      outgoing.setHeader("Allow", "POST, OPTIONS");
      await writeResponse(
        Response.json({ error: "Method not allowed" }, { status: 405 }),
        outgoing,
      );
      return;
    }
    await writeResponse(await handler(await toWebRequest(incoming)), outgoing);
    return;
  }

  if (url.pathname === "/health" && incoming.method === "GET") {
    try {
      await (await getMongoDatabase()).command({ ping: 1 });
      await writeResponse(
        Response.json({ status: "ok" }, { headers: { "Access-Control-Allow-Origin": "*" } }),
        outgoing,
      );
    } catch (error) {
      console.error("Backend health check failed", error);
      await writeResponse(
        Response.json(
          { status: "unavailable", error: "MongoDB is not ready" },
          { status: 503, headers: { "Access-Control-Allow-Origin": "*" } },
        ),
        outgoing,
      );
    }
    return;
  }

  if (url.pathname === "/meta/catalog.csv") {
    if (incoming.method !== "GET") {
      outgoing.setHeader("Allow", "GET");
      await writeResponse(
        Response.json({ error: "Method not allowed" }, { status: 405 }),
        outgoing,
      );
      return;
    }
    await writeResponse(await handleMetaCatalog(), outgoing);
    return;
  }

  const handler = postHandlers[url.pathname];
  if (!handler) {
    await writeResponse(Response.json({ error: "Not found" }, { status: 404 }), outgoing);
    return;
  }
  if (url.pathname === "/meta/events") {
    const origin = incoming.headers.origin;
    if (!isAllowedAuthOrigin(origin)) {
      await writeResponse(
        Response.json({ error: "Origin is not allowed" }, { status: 403 }),
        outgoing,
      );
      return;
    }
    if (origin) outgoing.setHeader("Access-Control-Allow-Origin", origin);
    outgoing.setHeader("Vary", "Origin");
    outgoing.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    outgoing.setHeader("Access-Control-Allow-Headers", "Content-Type");
    outgoing.setHeader("Access-Control-Max-Age", "600");
    if (incoming.method === "OPTIONS") {
      outgoing.statusCode = 204;
      outgoing.end();
      return;
    }
  }
  if (incoming.method !== "POST") {
    outgoing.setHeader("Allow", "POST");
    await writeResponse(Response.json({ error: "Method not allowed" }, { status: 405 }), outgoing);
    return;
  }

  await writeResponse(await handler(await toWebRequest(incoming)), outgoing);
}

createServer((incoming, outgoing) => {
  void handleRequest(incoming, outgoing).catch((error: unknown) => {
    console.error("Backend request failed", error);
    if (!outgoing.headersSent) {
      const status = error instanceof PayloadTooLargeError ? 413 : 500;
      outgoing.statusCode = status;
      outgoing.setHeader("Content-Type", "application/json; charset=utf-8");
      outgoing.end(
        JSON.stringify({
          error: status === 413 ? "Request body too large" : "Internal server error",
        }),
      );
    } else {
      outgoing.destroy();
    }
  });
}).listen(port, "0.0.0.0", () => {
  console.log(`Backend listening on 0.0.0.0:${port}`);
});
