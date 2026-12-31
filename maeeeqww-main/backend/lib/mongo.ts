import { randomUUID } from "node:crypto";
import { MongoClient, type Db } from "mongodb";

type MongoGlobal = typeof globalThis & {
  __jhakkasMongoClient?: MongoClient;
  __jhakkasMongoConnection?: Promise<MongoClient>;
  __jhakkasMongoIndexes?: Promise<void>;
};

const mongoGlobal = globalThis as MongoGlobal;

export async function getMongoDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  const databaseName = process.env.MONGODB_DB;
  if (!uri || !databaseName) {
    throw new Error("MongoDB is not configured. Set MONGODB_URI and MONGODB_DB.");
  }

  if (!mongoGlobal.__jhakkasMongoClient) {
    mongoGlobal.__jhakkasMongoConnection ??= (async () => {
      try {
        return await new MongoClient(uri, {
          connectTimeoutMS: 5000,
          serverSelectionTimeoutMS: 5000,
        }).connect();
      } catch (error) {
        const match = uri.match(/^mongodb\+srv:\/\/([^@]+)@[^/]+(\/.*)?$/);
        if (!match) throw error;
        const credentials = match[1];
        const directUri =
          `mongodb://${credentials}@` +
          `ac-lwy6tkz-shard-00-00.lm8zhgv.mongodb.net:27017,` +
          `ac-lwy6tkz-shard-00-01.lm8zhgv.mongodb.net:27017,` +
          `ac-lwy6tkz-shard-00-02.lm8zhgv.mongodb.net:27017` +
          `/?authSource=admin&replicaSet=atlas-10jj80-shard-0&tls=true`;
        return await new MongoClient(directUri, {
          connectTimeoutMS: 10000,
          serverSelectionTimeoutMS: 10000,
        }).connect();
      }
    })();
    try {
      mongoGlobal.__jhakkasMongoClient = await mongoGlobal.__jhakkasMongoConnection;
    } catch (error) {
      mongoGlobal.__jhakkasMongoConnection = undefined;
      throw error;
    }
  }
  const db = mongoGlobal.__jhakkasMongoClient.db(databaseName);
  mongoGlobal.__jhakkasMongoIndexes ??= Promise.all([
    db.collection("products").createIndex({ id: 1 }, { unique: true }),
    db.collection("profiles").createIndex({ user_id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ user_id: 1, created_at: -1 }),
    db.collection("orders").createIndex({ customer_email: 1, created_at: -1 }),
    db.collection("orders").createIndex({ customer_phone: 1, created_at: -1 }),
    db.collection("site_settings").createIndex({ key: 1 }, { unique: true }),
    db.collection("coupons").createIndex({ code: 1 }, { unique: true }),
    db.collection("user_roles").createIndex({ user_id: 1, role: 1 }, { unique: true }),
    db.collection("chat_sessions").createIndex({ user_id: 1, status: 1, created_at: -1 }),
    db.collection("chat_messages").createIndex({ session_id: 1, created_at: 1 }),
    db.collection("wishlists").createIndex({ user_id: 1, created_at: -1 }),
    db.collection("notifications").createIndex({ user_id: 1, created_at: -1 }),
    db.collection("product_reviews").createIndex({ product_id: 1, created_at: -1 }),
    db.collection("product_reviews").createIndex({ user_id: 1, product_id: 1, approved: 1 }),
    db.collection("review_replies").createIndex({ review_id: 1 }),
    db.collection("flash_sale_products").createIndex({ flash_sale_id: 1 }),
    db.collection("firebase_phone_passwords").createIndex({ firebase_uid: 1 }, { unique: true }),
    db.collection("firebase_phone_passwords").createIndex({ phone: 1 }, { unique: true }),
    db
      .collection("firebase_phone_login_attempts")
      .createIndex({ phone_hash: 1, ip_hash: 1 }, { unique: true }),
    db.collection("email_queue").createIndex({ queue: 1, visible_at: 1, enqueued_at: 1 }),
    db.collection("email_send_log").createIndex(
      { message_id: 1, status: 1 },
      {
        unique: true,
        partialFilterExpression: { status: "sent", message_id: { $type: "string" } },
      },
    ),
    db.collection("sent_order_notifications").createIndex({ order_id: 1 }, { unique: true }),
  ]).then(async () => {
    const now = new Date().toISOString();
    await db.collection("coupons").updateOne(
      { code: "REVIEWDONE" },
      {
        $setOnInsert: {
          id: randomUUID(),
          code: "REVIEWDONE",
          discount_type: "percentage",
          discount_value: 10,
          min_order_amount: 0,
          active: true,
          times_used: 0,
          usage_limit: null,
          expires_at: null,
          created_at: now,
          updated_at: now,
        },
      },
      { upsert: true },
    );
  });
  try {
    await mongoGlobal.__jhakkasMongoIndexes;
  } catch (error) {
    mongoGlobal.__jhakkasMongoIndexes = undefined;
    throw error;
  }
  return db;
}

export async function isMongoAdmin(userId: string, email?: string | null): Promise<boolean> {
  const mainAdminEmail = (process.env.MAIN_ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (mainAdminEmail && email?.trim().toLowerCase() === mainAdminEmail) return true;
  const configuredAdmins = (process.env.ADMIN_FIREBASE_UIDS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (configuredAdmins.includes(userId)) return true;

  const db = await getMongoDatabase();
  return Boolean(
    await db.collection("user_roles").findOne({
      user_id: userId,
      role: "admin",
    }),
  );
}
