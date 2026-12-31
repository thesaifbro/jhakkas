import { randomUUID } from "node:crypto";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { Filter, Document } from "mongodb";
import { verifyFirebaseIdToken } from "../lib/firebase-admin";
import { getMongoDatabase, isMongoAdmin } from "../lib/mongo";

type FilterItem = { field: string; operator: string; value: unknown };
type QueryRequest = {
  collection: string;
  operation: "select" | "insert" | "update" | "delete" | "upsert";
  filters?: FilterItem[];
  search?: string;
  sort?: Array<{ field: string; ascending: boolean }>;
  limit?: number;
  columns?: string;
  head?: boolean;
  data?: unknown;
  conflict?: string;
};
type ParsedSearch = { fields: string[]; value: string };

const publicCollections = new Set([
  "categories",
  "products",
  "flash_sales",
  "flash_sale_products",
  "site_settings",
  "size_charts",
  "product_reviews_public",
  "review_replies",
]);

const protectedCollections = new Set([
  "profiles",
  "orders",
  "wishlists",
  "chat_sessions",
  "chat_messages",
  "notifications",
  "product_reviews",
  "user_roles",
  "coupons",
]);

const safeField = /^[a-zA-Z][a-zA-Z0-9_]*$/;
const allowedOperators = new Set(["eq", "neq", "gt", "gte", "lt", "lte", "in", "is"]);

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

function safeFilters(filters: unknown): FilterItem[] | null {
  if (filters === undefined) return [];
  if (!Array.isArray(filters) || filters.length > 50) return null;
  const parsed: FilterItem[] = [];
  for (const filter of filters) {
    if (
      typeof filter !== "object" ||
      filter === null ||
      !("field" in filter) ||
      typeof filter.field !== "string" ||
      !safeField.test(filter.field) ||
      !("operator" in filter) ||
      typeof filter.operator !== "string" ||
      !allowedOperators.has(filter.operator) ||
      !("value" in filter)
    ) {
      return null;
    }
    if (filter.operator === "in" && (!Array.isArray(filter.value) || filter.value.length > 200)) {
      return null;
    }
    parsed.push({
      field: filter.field,
      operator: filter.operator,
      value: filter.value,
    });
  }
  return parsed;
}

function buildFilter(filters: FilterItem[], search?: ParsedSearch): Filter<Document> {
  const clauses: Document[] = filters.map(({ field, operator, value }) => {
    const mongoOperator: Record<string, string> = {
      eq: "$eq",
      neq: "$ne",
      gt: "$gt",
      gte: "$gte",
      lt: "$lt",
      lte: "$lte",
      in: "$in",
      is: "$eq",
    };
    return { [field]: { [mongoOperator[operator]]: value } };
  });

  if (search?.value) {
    const escaped = search.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    clauses.push({
      $or: search.fields.map((field) => ({ [field]: { $regex: escaped, $options: "i" } })),
    });
  }
  if (clauses.length === 0) return {};
  return clauses.length === 1 ? clauses[0] : { $and: clauses };
}

function parseSearch(value: unknown): ParsedSearch | null | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length > 500) return null;
  const parts = value.split(",");
  const fields: string[] = [];
  let text: string | null = null;
  for (const part of parts) {
    const match = /^([a-zA-Z][a-zA-Z0-9_]*)\.ilike\.%(.*)%$/.exec(part);
    if (!match || match[2].length > 100) return null;
    fields.push(match[1]);
    text ??= match[2];
  }
  if (!fields.length || text === null) return null;
  return { fields, value: text };
}

function projectionFromColumns(columns: unknown): Record<string, 1> | undefined | null {
  if (columns === undefined || columns === "*" || columns === "") return undefined;
  if (typeof columns !== "string") return null;
  const fields = columns.split(",").map((field) => field.trim());
  if (fields.some((field) => !safeField.test(field))) return null;
  return Object.fromEntries([...fields, "id"].map((field) => [field, 1]));
}

async function userSessionIds(uid: string): Promise<string[]> {
  const db = await getMongoDatabase();
  const sessions = await db
    .collection("chat_sessions")
    .find({ user_id: uid }, { projection: { id: 1 } })
    .toArray();
  return sessions.map((session) => String(session.id));
}

async function authorizeQuery(
  collection: string,
  operation: QueryRequest["operation"],
  uid: string | null,
  admin: boolean,
  filters: FilterItem[],
  data: unknown,
): Promise<{ filter: Filter<Document>; error?: Response }> {
  const filter = buildFilter(filters);
  if (admin) return { filter };
  if (Array.isArray(data)) {
    return { filter, error: jsonError("Batch writes require admin access", 403) };
  }

  if (publicCollections.has(collection)) {
    if (operation !== "select") return { filter, error: jsonError("Admin access required", 403) };
    if (collection === "product_reviews_public") {
      return { filter: { $and: [filter, { approved: true }] } };
    }
    return { filter };
  }

  if (!uid || !protectedCollections.has(collection)) {
    return { filter, error: jsonError("Access denied", 403) };
  }

  if (collection === "profiles" || collection === "wishlists" || collection === "orders") {
    if (collection === "orders" && operation !== "select") {
      return { filter, error: jsonError("Orders must be placed through checkout", 403) };
    }
    const write = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    if (write && "user_id" in write && write.user_id !== uid) {
      return { filter, error: jsonError("Cannot write another user's data", 403) };
    }
    if (write && operation !== "select") write.user_id = uid;
    if (operation === "insert" && write && collection !== "profiles") {
      (write as Record<string, unknown>).user_id = uid;
    }
    return { filter: { $and: [filter, { user_id: uid }] } };
  }

  if (collection === "user_roles") {
    if (operation !== "select") return { filter, error: jsonError("Admin access required", 403) };
    return { filter: { $and: [filter, { user_id: uid }] } };
  }

  if (collection === "notifications") {
    if (operation === "insert") return { filter, error: jsonError("Access denied", 403) };
    return { filter: { $and: [filter, { user_id: uid }] } };
  }

  if (collection === "product_reviews") {
    if (operation === "insert") {
      if (!data || typeof data !== "object")
        return { filter, error: jsonError("Invalid review", 400) };
      const review = data as Record<string, unknown>;
      if (review.user_id && review.user_id !== uid) {
        return { filter, error: jsonError("Cannot write another user's review", 403) };
      }
      review.user_id = uid;
      review.approved = false;
      return { filter };
    }
    if (operation === "select") {
      return {
        filter: { $and: [filter, { $or: [{ approved: true }, { user_id: uid }] }] },
      };
    }
    return { filter, error: jsonError("Admin access required", 403) };
  }

  if (collection === "chat_sessions") {
    const write = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    if (operation === "insert") {
      if (write?.user_id && write.user_id !== uid) {
        return { filter, error: jsonError("Cannot create another user's chat", 403) };
      }
      if (write) write.user_id = uid;
    }
    if (write && operation !== "select") write.user_id = uid;
    return { filter: { $and: [filter, { user_id: uid }] } };
  }

  if (collection === "chat_messages") {
    const sessionIds = await userSessionIds(uid);
    const write = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
    if (operation === "insert") {
      if (
        !write ||
        typeof write.session_id !== "string" ||
        !sessionIds.includes(write.session_id)
      ) {
        return { filter, error: jsonError("Chat session not found", 403) };
      }
      if (write.sender_user_id && write.sender_user_id !== uid) {
        return { filter, error: jsonError("Cannot send as another user", 403) };
      }
      write.sender_user_id = uid;
      write.sender_role = "customer";
    }
    return {
      filter: { $and: [filter, { session_id: { $in: sessionIds } }] },
    };
  }

  return { filter, error: jsonError("Access denied", 403) };
}

function documentWithId(value: unknown): Document | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const doc = { ...(value as Record<string, unknown>) };
  if ("_id" in doc || Object.keys(doc).some((key) => key.startsWith("$") || key.includes("."))) {
    return null;
  }
  doc.id ??= randomUUID();
  const now = new Date().toISOString();
  doc.created_at ??= now;
  doc.updated_at ??= now;
  return doc;
}

async function insertNotifications(
  db: Awaited<ReturnType<typeof getMongoDatabase>>,
  notifications: Array<Omit<Document, "id" | "created_at" | "read">>,
  session?: import("mongodb").ClientSession,
) {
  if (!notifications.length) return;
  const now = new Date().toISOString();
  await db.collection("notifications").insertMany(
    notifications.map((notification) => ({
      ...notification,
      id: randomUUID(),
      read: false,
      created_at: now,
    })),
    session ? { session } : undefined,
  );
}

async function processChatMessages(
  db: Awaited<ReturnType<typeof getMongoDatabase>>,
  docs: Document[],
) {
  const session = db.client.startSession();
  try {
    await session.withTransaction(async () => {
      for (const message of docs) {
        const chatSession = await db
          .collection("chat_sessions")
          .findOne({ id: message.session_id }, { session });
        if (!chatSession) throw new Error("Chat session not found");
      }
      await db.collection("chat_messages").insertMany(docs, { session });
      for (const message of docs) {
        const chatSession = await db
          .collection("chat_sessions")
          .findOne({ id: message.session_id }, { session });
        if (!chatSession) continue;
        const now = new Date().toISOString();
        await db
          .collection("chat_sessions")
          .updateOne(
            { id: message.session_id },
            { $set: { last_message_at: now, updated_at: now } },
            { session },
          );

        if (message.sender_role === "customer") {
          const admins = await db
            .collection("user_roles")
            .find({ role: "admin" }, { projection: { user_id: 1 }, session })
            .toArray();
          await insertNotifications(
            db,
            admins.map((admin) => ({
              user_id: admin.user_id,
              type: "chat_message",
              title: "New customer message",
              message: `${chatSession.customer_name || "Customer"}: ${String(message.message).slice(0, 80)}`,
              link: "/admin?tab=support",
              metadata: { session_id: message.session_id },
            })),
            session,
          );
        } else {
          await insertNotifications(
            db,
            [
              {
                user_id: chatSession.user_id,
                type: "chat_reply",
                title: "Jhakkas Team replied",
                message: String(message.message).slice(0, 100),
                link: "/chat",
                metadata: { session_id: message.session_id },
              },
            ],
            session,
          );
        }
      }
    });
  } finally {
    await session.endSession();
  }
}

async function notifyReviewReplies(
  db: Awaited<ReturnType<typeof getMongoDatabase>>,
  docs: Document[],
  session?: import("mongodb").ClientSession,
) {
  const notifications: Array<Omit<Document, "id" | "created_at" | "read">> = [];
  for (const reply of docs) {
    const review = await db
      .collection("product_reviews")
      .findOne({ id: reply.review_id }, { session });
    if (!review?.user_id) continue;
    const product = await db.collection("products").findOne({ id: review.product_id }, { session });
    if (!product) continue;
    notifications.push({
      user_id: review.user_id,
      type: "review_reply",
      title: "Admin replied to your review",
      message: `Your review on "${product.name}" got a reply.`,
      link: `/product/${product.slug}`,
      metadata: { review_id: reply.review_id, product_id: review.product_id },
    });
  }
  await insertNotifications(db, notifications, session);
}

async function applyAdminUpdates(
  db: Awaited<ReturnType<typeof getMongoDatabase>>,
  collectionName: string,
  filter: Filter<Document>,
  updates: Document,
) {
  const session = db.client.startSession();
  try {
    let modifiedCount = 0;
    await session.withTransaction(async () => {
      const currentRows = await db.collection(collectionName).find(filter, { session }).toArray();
      const result = await db
        .collection(collectionName)
        .updateMany(filter, { $set: updates }, { session });
      modifiedCount = result.modifiedCount;

      const notifications: Array<Omit<Document, "id" | "created_at" | "read">> = [];
      for (const current of currentRows) {
        if (
          collectionName === "orders" &&
          updates.status !== undefined &&
          current.status !== updates.status &&
          current.user_id
        ) {
          notifications.push({
            user_id: current.user_id,
            type: "order_status",
            title: `Order ${String(updates.status).toUpperCase()}`,
            message: `Your order #${String(current.id).slice(0, 8)} is now ${updates.status}.`,
            link: "/account?tab=orders",
            metadata: { order_id: current.id, status: updates.status },
          });
          if (updates.status === "delivered") {
            notifications.push({
              user_id: current.user_id,
              type: "delivery_success",
              title: "Delivery Successful",
              message: `Your order #${String(current.id).slice(0, 8)} has been delivered successfully. Thank you for shopping with Jhakkas!`,
              link: "/account?tab=orders",
              metadata: { order_id: current.id },
            });
            for (const item of Array.isArray(current.items) ? current.items : []) {
              const productId = item?.productId;
              if (typeof productId !== "string") continue;
              const product = await db
                .collection("products")
                .findOne({ id: productId }, { session });
              if (!product) continue;
              notifications.push({
                user_id: current.user_id,
                type: "review_request",
                title: "Share your experience",
                message: `How was "${product.name}"? Leave a review and earn a coupon for your next order!`,
                link: `/product/${product.slug}`,
                metadata: {
                  order_id: current.id,
                  product_id: productId,
                  reward: "REVIEWDONE",
                },
              });
            }
          }
        }

        if (
          collectionName === "product_reviews" &&
          updates.approved === true &&
          !current.approved
        ) {
          const product = await db
            .collection("products")
            .findOne({ id: current.product_id }, { session });
          if (current.user_id) {
            notifications.push({
              user_id: current.user_id,
              type: "review_approved_coupon",
              title: "Thank you! Here is your reward",
              message: `Your review on "${product?.name || "our product"}" is approved. Use code REVIEWDONE on your next order for 10% off! (Valid only on your 2nd order.)`,
              link: "/shop",
              metadata: {
                review_id: current.id,
                product_id: current.product_id,
                coupon_code: "REVIEWDONE",
              },
            });
          }
        }
      }
      await insertNotifications(db, notifications, session);
    });
    return modifiedCount;
  } finally {
    await session.endSession();
  }
}

async function runQuery(
  request: QueryRequest,
  uid: string | null,
  admin: boolean,
): Promise<Response> {
  if (
    typeof request.collection !== "string" ||
    (!publicCollections.has(request.collection) && !protectedCollections.has(request.collection))
  ) {
    return jsonError("Unknown collection", 400);
  }
  if (!["select", "insert", "update", "delete", "upsert"].includes(request.operation)) {
    return jsonError("Unsupported database operation", 400);
  }

  const filters = safeFilters(request.filters);
  const search = parseSearch(request.search);
  const projection = projectionFromColumns(request.columns);
  if (
    !filters ||
    search === null ||
    projection === null ||
    (request.sort !== undefined &&
      (!Array.isArray(request.sort) ||
        request.sort.length > 10 ||
        request.sort.some((item) => !item || !safeField.test(item.field)))) ||
    (request.limit !== undefined &&
      (!Number.isInteger(request.limit) || request.limit < 1 || request.limit > 1000))
  ) {
    return jsonError("Invalid query", 400);
  }
  const access = await authorizeQuery(
    request.collection,
    request.operation,
    uid,
    admin,
    filters,
    request.data,
  );
  if (access.error) return access.error;

  const db = await getMongoDatabase();
  const collection = db.collection(request.collection);
  const searchFilter = search ? buildFilter([], search) : null;
  const filter = searchFilter ? { $and: [access.filter, searchFilter] } : access.filter;
  const storageCollection =
    request.collection === "product_reviews_public" ? db.collection("product_reviews") : collection;

  if (request.operation === "select") {
    const query = storageCollection.find(filter, projection ? { projection } : undefined);
    for (const sort of request.sort ?? []) query.sort(sort.field, sort.ascending ? 1 : -1);
    const limit = Number.isInteger(request.limit)
      ? Math.min(Math.max(request.limit!, 1), 1000)
      : 500;
    const [rawData, count] = await Promise.all([
      request.head ? Promise.resolve([]) : query.limit(limit).toArray(),
      storageCollection.countDocuments(filter),
    ]);
    const publicRows =
      request.collection === "product_reviews_public"
        ? rawData.map((row) =>
            Object.fromEntries(
              Object.entries(row).filter(([field]) =>
                [
                  "id",
                  "product_id",
                  "rating",
                  "title",
                  "comment",
                  "customer_name",
                  "created_at",
                ].includes(field),
              ),
            ),
          )
        : request.collection === "review_replies"
          ? rawData.map((row) =>
              Object.fromEntries(
                Object.entries(row).filter(([field]) =>
                  ["id", "review_id", "reply", "created_at"].includes(field),
                ),
              ),
            )
          : rawData;
    return Response.json({ data: publicRows, count });
  }

  if (request.operation === "insert") {
    const values = Array.isArray(request.data) ? request.data : [request.data];
    if (values.length === 0 || values.length > 500) return jsonError("Invalid insert payload", 400);
    const docs = values.map(documentWithId);
    if (docs.some((doc) => !doc)) return jsonError("Invalid document", 400);
    if (request.collection === "chat_messages") {
      await processChatMessages(db, docs as Document[]);
    } else if (request.collection === "review_replies" && admin) {
      const session = db.client.startSession();
      try {
        await session.withTransaction(async () => {
          await collection.insertMany(docs as Document[], { session });
          await notifyReviewReplies(db, docs as Document[], session);
        });
      } finally {
        await session.endSession();
      }
    } else {
      await collection.insertMany(docs as Document[]);
    }
    return Response.json({ data: docs });
  }

  if (request.operation === "upsert") {
    const values = Array.isArray(request.data) ? request.data : [request.data];
    if (!values.length || values.length > 500) return jsonError("Invalid upsert payload", 400);
    const conflict = request.conflict ?? "id";
    if (!safeField.test(conflict)) return jsonError("Invalid conflict field", 400);
    const docs = values.map(documentWithId);
    if (docs.some((doc) => !doc)) return jsonError("Invalid document", 400);
    for (const doc of docs as Document[]) {
      const key = doc[conflict];
      if (key === undefined) return jsonError(`Missing ${conflict} conflict value`, 400);
      await collection.updateOne({ [conflict]: key }, { $set: doc }, { upsert: true });
    }
    return Response.json({ data: docs });
  }

  if (request.operation === "update") {
    const update = documentWithId(request.data);
    if (!update) return jsonError("Invalid update payload", 400);
    delete update.id;
    delete update.created_at;
    update.updated_at = new Date().toISOString();
    const modifiedCount =
      admin && ["orders", "product_reviews"].includes(request.collection)
        ? await applyAdminUpdates(db, request.collection, filter, update)
        : (await collection.updateMany(filter, { $set: update })).modifiedCount;
    return Response.json({ data: null, count: modifiedCount });
  }

  if (request.collection === "user_roles" && request.operation === "delete") {
    const mainAdminEmail = (process.env.MAIN_ADMIN_EMAIL ?? "").trim().toLowerCase();
    if (mainAdminEmail) {
      const targetFilter = request.filters?.find(
        (item) => item.field === "user_id" && item.operator === "eq",
      );
      const targetUserId =
        targetFilter && typeof targetFilter.value === "string" ? targetFilter.value : null;
      if (targetUserId) {
        const profile = await db.collection("profiles").findOne(
          { user_id: targetUserId },
          { projection: { email: 1 } },
        );
        if (profile?.email?.trim().toLowerCase() === mainAdminEmail) {
          return jsonError("The main administrator cannot be removed", 403);
        }
      }
    }
  }

  const result = await collection.deleteMany(filter);
  return Response.json({ data: null, count: result.deletedCount });
}

export async function handleMongoQuery(request: Request): Promise<Response> {
  const body = await readJson(request);
  if (body instanceof Response) return body;

  const query = body as unknown as QueryRequest;
  const publicRead = query.operation === "select" && publicCollections.has(query.collection);
  let uid: string | null = null;
  let admin = false;
  if (!publicRead) {
    const decoded = await verifyBearer(request);
    if (decoded instanceof Response) return decoded;
    uid = decoded.uid;
    admin = await isMongoAdmin(uid, decoded.email);
  }

  try {
    return await runQuery(query, uid, admin);
  } catch (error) {
    console.error("MongoDB query failed", error);
    return jsonError("Database request failed", 500);
  }
}

async function isReviewDoneEligible(uid: string, session?: import("mongodb").ClientSession) {
  const db = await getMongoDatabase();
  const existingOrders = await db
    .collection("orders")
    .find({ user_id: uid, status: { $ne: "cancelled" } }, { session })
    .sort({ created_at: 1 })
    .limit(2)
    .toArray();
  if (existingOrders.length !== 1 || existingOrders[0].status !== "delivered") return false;
  const productIds = (Array.isArray(existingOrders[0].items) ? existingOrders[0].items : [])
    .map((item: Document) => item.productId)
    .filter((productId: unknown): productId is string => typeof productId === "string");
  if (!productIds.length) return false;
  return Boolean(
    await db
      .collection("product_reviews")
      .findOne({ user_id: uid, product_id: { $in: productIds }, approved: true }, { session }),
  );
}

async function validateCoupon(
  code: unknown,
  orderAmount: unknown,
  uid: string,
  session?: import("mongodb").ClientSession,
) {
  if (typeof code !== "string" || !code.trim()) return null;
  if (typeof orderAmount !== "number" || !Number.isFinite(orderAmount) || orderAmount < 0) {
    throw new Error("Invalid order amount");
  }
  const db = await getMongoDatabase();
  const coupon = await db.collection("coupons").findOne(
    {
      code: { $regex: `^${code.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      active: true,
    },
    { session },
  );
  if (!coupon) return null;
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) return null;
  if (coupon.usage_limit != null && coupon.times_used >= coupon.usage_limit) return null;
  if ((coupon.min_order_amount ?? 0) > orderAmount) return null;
  if (coupon.code.toUpperCase() === "REVIEWDONE" && !(await isReviewDoneEligible(uid, session))) {
    return null;
  }
  const discount =
    coupon.discount_type === "percentage"
      ? Math.round((orderAmount * coupon.discount_value) / 100)
      : coupon.discount_value;
  return [
    {
      id: coupon.id,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      discount_amount: Math.min(discount, orderAmount),
    },
  ];
}

async function trackOrder(args: Record<string, unknown>) {
  const db = await getMongoDatabase();
  const orderId = typeof args._order_id === "string" ? args._order_id.trim().toLowerCase() : "";
  const email = typeof args._email === "string" ? args._email.trim().toLowerCase() : "";
  const phone = typeof args._phone === "string" ? args._phone.replace(/\D/g, "") : "";
  if (!orderId && !email && !phone) return [];
  const filters: Document[] = [];
  if (orderId)
    filters.push({
      id: { $regex: `^${orderId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, $options: "i" },
    });
  if (email)
    filters.push({
      customer_email: {
        $regex: `^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });
  if (phone) filters.push({ customer_phone: { $regex: phone.split("").join("\\D*") } });
  return db.collection("orders").find({ $or: filters }).sort({ created_at: -1 }).limit(5).toArray();
}

async function placeOrder(args: Record<string, unknown>, uid: string) {
  const items = args._items;
  const required = ["_customer_name", "_customer_phone", "_shipping_address"];
  if (!Array.isArray(items) || items.length === 0 || items.length > 100)
    throw new Error("Cart is empty or too many items");
  if (required.some((key) => typeof args[key] !== "string" || !String(args[key]).trim())) {
    throw new Error("Missing required fields");
  }
  if (args._payment_method !== "cod") throw new Error("Invalid payment method");
  const shippingFee = Number(args._shipping_fee);
  if (!Number.isInteger(shippingFee) || shippingFee < 0) throw new Error("Invalid shipping fee");

  const db = await getMongoDatabase();
  const session = db.client.startSession();
  const orderId = randomUUID();
  try {
    let order: Document | undefined;
    await session.withTransaction(async () => {
      let subtotal = 0;
      const pricedItems: Document[] = [];
      for (const item of items) {
        if (
          typeof item !== "object" ||
          item === null ||
          typeof item.productId !== "string" ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 99
        )
          throw new Error("Invalid quantity or product");
        const product = await db
          .collection("products")
          .findOne({ id: item.productId }, { session });
        if (!product) throw new Error("Product not found");
        if (!product.in_stock) throw new Error(`Product out of stock: ${product.name}`);

        const size = typeof item.size === "string" ? item.size : "";
        const color = typeof item.color === "string" ? item.color : "";
        const variantKey = `${color}|${size}`;
        const stockField =
          product.variant_stock && Object.keys(product.variant_stock).length && color && size
            ? `variant_stock.${variantKey}`
            : product.size_stock && Object.keys(product.size_stock).length && size
              ? `size_stock.${size}`
              : null;
        if (stockField) {
          const current = Number(
            stockField.startsWith("variant_stock")
              ? product.variant_stock?.[variantKey]
              : product.size_stock?.[size],
          );
          if (current < item.quantity) {
            throw new Error(`Insufficient stock for ${product.name}${size ? ` (${size})` : ""}`);
          }
          const updateResult = await db.collection("products").updateOne(
            { id: item.productId, [stockField]: { $gte: item.quantity } },
            {
              $inc: { [stockField]: -item.quantity },
              $set: { updated_at: new Date().toISOString() },
            },
            { session },
          );
          if (!updateResult.modifiedCount)
            throw new Error(`Insufficient stock for ${product.name}`);
        }

        const quantity = item.quantity as number;
        subtotal += product.price * quantity;
        pricedItems.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          size: size || null,
          color: color || null,
          quantity,
        });
      }

      const couponCode = typeof args._coupon_code === "string" ? args._coupon_code.trim() : "";
      let discountAmount = 0;
      if (couponCode) {
        const validated = await validateCoupon(couponCode, subtotal, uid, session);
        const coupon = validated?.[0];
        if (!coupon) throw new Error("Invalid, expired, or minimum order not met");
        discountAmount = Number(coupon.discount_amount);
        const couponRecord = await db.collection("coupons").findOne({ id: coupon.id }, { session });
        if (!couponRecord) throw new Error("Invalid, expired, or minimum order not met");
        const couponUseFilter: Document = {
          id: coupon.id,
          active: true,
          times_used: couponRecord.times_used ?? 0,
        };
        if (couponRecord.usage_limit != null) {
          couponUseFilter.usage_limit = couponRecord.usage_limit;
          if (couponRecord.times_used >= couponRecord.usage_limit) {
            throw new Error("Invalid, expired, or minimum order not met");
          }
        }
        const couponUpdate = await db
          .collection("coupons")
          .updateOne(
            couponUseFilter,
            { $inc: { times_used: 1 }, $set: { updated_at: new Date().toISOString() } },
            { session },
          );
        if (!couponUpdate.modifiedCount) throw new Error("Coupon is no longer available");
      }

      const now = new Date().toISOString();
      order = {
        id: orderId,
        user_id: uid,
        status: "pending",
        customer_name: args._customer_name,
        customer_phone: args._customer_phone,
        customer_email: args._customer_email ?? null,
        shipping_address: args._shipping_address,
        payment_method: args._payment_method,
        notes: args._notes ?? null,
        items: pricedItems,
        subtotal,
        shipping_fee: shippingFee,
        discount_amount: discountAmount,
        total: Math.max(0, subtotal + shippingFee - discountAmount),
        coupon_code: couponCode || null,
        created_at: now,
        updated_at: now,
      };
      await db.collection("orders").insertOne(order, { session });
      const admins = await db
        .collection("user_roles")
        .find({ role: "admin" }, { projection: { user_id: 1 }, session })
        .toArray();
      await insertNotifications(
        db,
        admins.map((admin) => ({
          user_id: admin.user_id,
          type: "admin_new_order",
          title: "New order received",
          message: `Order #${orderId.slice(0, 8)} for ৳${order?.total ?? 0}`,
          link: "/admin",
          metadata: { order_id: orderId, total: order?.total ?? 0 },
        })),
        session,
      );
    });
    return orderId;
  } finally {
    await session.endSession();
  }
}

export async function handleMongoRpc(request: Request): Promise<Response> {
  const body = await readJson(request);
  if (body instanceof Response) return body;
  const name = body.name;
  const args = body.args;
  if (
    typeof name !== "string" ||
    typeof args !== "object" ||
    args === null ||
    Array.isArray(args)
  ) {
    return jsonError("Invalid RPC request", 400);
  }

  if (name === "track_order") {
    try {
      return Response.json({ data: await trackOrder(args as Record<string, unknown>) });
    } catch (error) {
      console.error("MongoDB order tracking failed", error);
      return jsonError("Could not look up order", 500);
    }
  }

  const decoded = await verifyBearer(request);
  if (decoded instanceof Response) return decoded;
  try {
    if (name === "validate_coupon") {
      return Response.json({
        data: await validateCoupon(
          (args as Record<string, unknown>)._code,
          (args as Record<string, unknown>)._order_amount,
          decoded.uid,
        ),
      });
    }
    if (name === "place_order") {
      const orderId = await placeOrder(args as Record<string, unknown>, decoded.uid);
      return Response.json({ data: orderId });
    }
    return jsonError("Unknown RPC function", 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database operation failed";
    console.error(`MongoDB RPC ${name} failed`, error);
    return jsonError(message, 400);
  }
}
