import { getBackendUrl, getDatabaseAccessToken } from "@/integrations/firebase/client";
import type { Database } from "@/integrations/mongodb/types";

type Operator = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "in" | "is";
type Filter = { field: string; operator: Operator; value: unknown };
type DatabaseError = Error & { details?: string; hint?: string; code?: string };
type Result<T> =
  | { data: T; error: null; count?: number }
  | { data: null; error: DatabaseError; count?: number };
type Tables = Database["public"]["Tables"];
type Views = Database["public"]["Views"];
type RelationName = keyof Tables | keyof Views;
type RelationRow<Name extends RelationName> = Name extends keyof Tables
  ? Tables[Name]["Row"]
  : Name extends keyof Views
    ? Views[Name]["Row"]
    : never;
type FunctionName = keyof Database["public"]["Functions"];
type FunctionArgs<Name extends FunctionName> = Database["public"]["Functions"][Name]["Args"];
type FunctionReturn<Name extends FunctionName> = Database["public"]["Functions"][Name]["Returns"];
type QueryMode = "many" | "single" | "maybeSingle";
type ResultData<Row, Mode extends QueryMode> = Mode extends "single"
  ? Row
  : Mode extends "maybeSingle"
    ? Row | null
    : Row[];
type QueryPayload = {
  collection: string;
  operation: "select" | "insert" | "update" | "delete" | "upsert";
  filters: Filter[];
  columns?: string;
  search?: string;
  sort: Array<{ field: string; ascending: boolean }>;
  limit?: number;
  head?: boolean;
  data?: unknown;
  conflict?: string;
};

async function postJson<T>(path: string, body: unknown): Promise<Result<T>> {
  try {
    const token = await getDatabaseAccessToken();
    const response = await fetch(`${getBackendUrl()}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : `Database request failed (${response.status})`;
      return { data: null, error: new Error(message) };
    }
    if (typeof payload !== "object" || payload === null || !("data" in payload)) {
      return { data: null, error: new Error("Database server returned an invalid response") };
    }
    return {
      data: payload.data as T,
      error: null,
      ...("count" in payload && typeof payload.count === "number" ? { count: payload.count } : {}),
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error : new Error("Database request failed"),
    };
  }
}

class MongoQuery<Row = unknown, Mode extends QueryMode = "many"> implements PromiseLike<
  Result<ResultData<Row, Mode>>
> {
  private readonly payload: QueryPayload;
  private singleMode: "single" | "maybeSingle" | null = null;
  private execution?: Promise<Result<ResultData<Row, Mode>>>;

  constructor(collection: string) {
    this.payload = {
      collection,
      operation: "select",
      filters: [],
      sort: [],
    };
  }

  select(columns = "*", options?: { count?: "exact"; head?: boolean }) {
    this.payload.columns = columns;
    this.payload.head = options?.head ?? false;
    return this;
  }

  insert(data: unknown) {
    this.payload.operation = "insert";
    this.payload.data = data;
    return this;
  }

  update(data: unknown) {
    this.payload.operation = "update";
    this.payload.data = data;
    return this;
  }

  delete() {
    this.payload.operation = "delete";
    return this;
  }

  upsert(data: unknown, options?: { onConflict?: string }) {
    this.payload.operation = "upsert";
    this.payload.data = data;
    this.payload.conflict = options?.onConflict;
    return this;
  }

  eq(field: string, value: unknown) {
    return this.addFilter(field, "eq", value);
  }

  neq(field: string, value: unknown) {
    return this.addFilter(field, "neq", value);
  }

  gt(field: string, value: unknown) {
    return this.addFilter(field, "gt", value);
  }

  gte(field: string, value: unknown) {
    return this.addFilter(field, "gte", value);
  }

  lt(field: string, value: unknown) {
    return this.addFilter(field, "lt", value);
  }

  lte(field: string, value: unknown) {
    return this.addFilter(field, "lte", value);
  }

  in(field: string, value: unknown[]) {
    return this.addFilter(field, "in", value);
  }

  is(field: string, value: unknown) {
    return this.addFilter(field, "is", value);
  }

  or(search: string) {
    this.payload.search = search;
    return this;
  }

  order(field: string, options?: { ascending?: boolean }) {
    this.payload.sort.push({ field, ascending: options?.ascending ?? true });
    return this;
  }

  limit(limit: number) {
    this.payload.limit = limit;
    return this;
  }

  single(): MongoQuery<Row, "single"> {
    this.singleMode = "single";
    return this as unknown as MongoQuery<Row, "single">;
  }

  maybeSingle(): MongoQuery<Row, "maybeSingle"> {
    this.singleMode = "maybeSingle";
    return this as unknown as MongoQuery<Row, "maybeSingle">;
  }

  private addFilter(field: string, operator: Operator, value: unknown) {
    this.payload.filters.push({ field, operator, value });
    return this;
  }

  private execute(): Promise<Result<ResultData<Row, Mode>>> {
    if (!this.execution) {
      this.execution = postJson<unknown>("/db/query", this.payload).then((result) => {
        if (result.error) {
          return result as Result<ResultData<Row, Mode>>;
        }
        const rows = Array.isArray(result.data) ? result.data : [];
        if (this.singleMode === "single") {
          if (rows.length !== 1) {
            return {
              data: null,
              error: new Error(`Expected a single row but received ${rows.length}`),
            };
          }
          return { data: rows[0] as ResultData<Row, Mode>, error: null, count: result.count };
        }
        if (this.singleMode === "maybeSingle") {
          if (rows.length > 1) {
            return {
              data: null,
              error: new Error(`Expected at most one row but received ${rows.length}`),
            };
          }
          return {
            data: (rows[0] ?? null) as ResultData<Row, Mode>,
            error: null,
            count: result.count,
          };
        }
        if (this.payload.operation !== "select") {
          return result as Result<ResultData<Row, Mode>>;
        }
        return result as Result<ResultData<Row, Mode>>;
      });
    }
    return this.execution;
  }

  then<TResult1 = Result<ResultData<Row, Mode>>, TResult2 = never>(
    onfulfilled?:
      | ((value: Result<ResultData<Row, Mode>>) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

type ChangeCallback = (payload: { eventType: string; new: unknown; old: unknown }) => void;

class MongoChannel {
  private readonly subscriptions: Array<{
    event: string;
    table: string;
    filter?: string;
    callback: ChangeCallback;
    previous: Map<string, unknown> | null;
  }> = [];
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(readonly name: string) {}

  on(_type: string, config: Record<string, unknown>, callback: ChangeCallback) {
    if (typeof config.table !== "string")
      throw new Error("MongoDB subscription requires a table name");
    this.subscriptions.push({
      event: typeof config.event === "string" ? config.event : "*",
      table: config.table,
      filter: typeof config.filter === "string" ? config.filter : undefined,
      callback,
      previous: null,
    });
    return this;
  }

  subscribe() {
    if (!this.timer) {
      void this.poll();
      this.timer = setInterval(() => void this.poll(), 7000);
    }
    return this;
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async poll() {
    for (const subscription of this.subscriptions) {
      const query = new MongoQuery<Record<string, unknown>>(subscription.table).select("*");
      if (subscription.filter) {
        const match = /^([a-zA-Z][a-zA-Z0-9_]*)=eq\.(.*)$/.exec(subscription.filter);
        if (match) query.eq(match[1], match[2]);
      }
      const { data, error } = await query;
      if (error) {
        console.error("MongoDB change polling failed", error);
        continue;
      }
      const current = new Map((data ?? []).map((row) => [String(row.id), row]));
      if (subscription.previous) {
        for (const [id, row] of current) {
          const previous = subscription.previous.get(id);
          if (!previous) {
            if (subscription.event === "*" || subscription.event === "INSERT") {
              subscription.callback({ eventType: "INSERT", new: row, old: null });
            }
          } else if (
            JSON.stringify(previous) !== JSON.stringify(row) &&
            (subscription.event === "*" || subscription.event === "UPDATE")
          ) {
            subscription.callback({ eventType: "UPDATE", new: row, old: previous });
          }
        }
        for (const [id, row] of subscription.previous) {
          if (!current.has(id) && (subscription.event === "*" || subscription.event === "DELETE")) {
            subscription.callback({ eventType: "DELETE", new: {}, old: row });
          }
        }
      }
      subscription.previous = current;
    }
  }
}

class MongoClient {
  private readonly channels = new Set<MongoChannel>();

  from<Name extends RelationName>(collection: Name): MongoQuery<RelationRow<Name>> {
    return new MongoQuery<RelationRow<Name>>(collection);
  }

  rpc<Name extends FunctionName>(
    name: Name,
    args: FunctionArgs<Name>,
  ): Promise<Result<FunctionReturn<Name>>> {
    return postJson<FunctionReturn<Name>>("/db/rpc", { name, args });
  }

  channel(name: string) {
    const channel = new MongoChannel(name);
    this.channels.add(channel);
    return channel;
  }

  removeChannel(channel: MongoChannel) {
    channel.stop();
    this.channels.delete(channel);
    return Promise.resolve();
  }

  readonly functions = {
    invoke: async (name: string, options: { body?: unknown }) =>
      postJson<unknown>(`/functions/${encodeURIComponent(name)}`, options.body ?? {}),
  };
}

export const mongo = new MongoClient();
