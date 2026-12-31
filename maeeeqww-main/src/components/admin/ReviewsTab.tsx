import { useEffect, useState, useCallback } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "@/hooks/use-auth";
import { Check, Trash2, Star, MessageSquare, Send } from "lucide-react";

interface ReviewRow {
  id: string;
  product_id: string;
  rating: number;
  title: string | null;
  comment: string;
  customer_name: string;
  approved: boolean;
  created_at: string;
  user_id: string;
}

interface ReplyRow {
  id: string;
  review_id: string;
  reply: string;
  created_at: string;
}

export function ReviewsTab() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [replies, setReplies] = useState<Record<string, ReplyRow>>({});
  const [productMap, setProductMap] = useState<Record<string, string>>({});
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [showFake, setShowFake] = useState(false);
  const [fake, setFake] = useState({
    product_id: "",
    customer_name: "",
    rating: 5,
    title: "",
    comment: "",
  });
  const [postingFake, setPostingFake] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: rev }, { data: rep }, { data: prods }] = await Promise.all([
      mongo.from("product_reviews").select("*").order("created_at", { ascending: false }),
      mongo.from("review_replies").select("*"),
      mongo.from("products").select("id, name"),
    ]);
    setReviews((rev as ReviewRow[]) || []);
    const r: Record<string, ReplyRow> = {};
    ((rep as ReplyRow[]) || []).forEach((x: ReplyRow) => (r[x.review_id] = x));
    setReplies(r);
    const pm: Record<string, string> = {};
    (prods || []).forEach((p) => (pm[p.id] = p.name));
    setProductMap(pm);
    setProducts((prods as { id: string; name: string }[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = reviews.filter((r) => {
    if (filter === "pending") return !r.approved;
    if (filter === "approved") return r.approved;
    return true;
  });

  const approve = async (id: string) => {
    setBusy(id);
    await mongo.from("product_reviews").update({ approved: true }).eq("id", id);
    setBusy(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    setBusy(id);
    await mongo.from("product_reviews").delete().eq("id", id);
    setBusy(null);
    load();
  };

  const submitReply = async (reviewId: string) => {
    const text = (replyDrafts[reviewId] || "").trim();
    if (!text || !user) return;
    setBusy(reviewId);
    const existing = replies[reviewId];
    if (existing) {
      await mongo.from("review_replies").update({ reply: text }).eq("id", existing.id);
    } else {
      await mongo.from("review_replies").insert({
        review_id: reviewId,
        admin_user_id: user.id,
        reply: text,
      });
    }
    setReplyDrafts({ ...replyDrafts, [reviewId]: "" });
    setBusy(null);
    load();
  };

  const removeReply = async (replyId: string) => {
    if (!confirm("Delete this reply?")) return;
    await mongo.from("review_replies").delete().eq("id", replyId);
    load();
  };

  const submitFake = async () => {
    if (!fake.product_id || !fake.customer_name.trim() || !fake.comment.trim()) {
      alert("Product, name, and comment are required");
      return;
    }
    setPostingFake(true);
    const { error } = await mongo.from("product_reviews").insert({
      product_id: fake.product_id,
      user_id: null,
      customer_name: fake.customer_name.trim(),
      rating: fake.rating,
      title: fake.title.trim() || null,
      comment: fake.comment.trim(),
      approved: true,
    });
    setPostingFake(false);
    if (error) {
      alert("Failed: " + error.message);
      return;
    }
    setFake({ product_id: "", customer_name: "", rating: 5, title: "", comment: "" });
    setShowFake(false);
    load();
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl md:text-3xl text-foreground">Reviews</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Approve, reply, or delete customer reviews. Replies notify the reviewer.
        </p>
      </div>

      <div className="flex gap-2 mb-6">
        {(["pending", "approved", "all"] as const).map((f) => {
          const count = reviews.filter((r) =>
            f === "pending" ? !r.approved : f === "approved" ? r.approved : true,
          ).length;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 text-xs letter-wide capitalize border transition-colors ${
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:bg-secondary"
              }`}
            >
              {f} ({count})
            </button>
          );
        })}
      </div>

      <div className="mb-6 border border-border bg-card">
        <button
          onClick={() => setShowFake((v) => !v)}
          className="w-full px-4 py-3 text-left text-xs letter-wide uppercase flex items-center justify-between hover:bg-secondary"
        >
          <span>+ Add Manual Review (auto-approved)</span>
          <span className="text-muted-foreground">{showFake ? "−" : "+"}</span>
        </button>
        {showFake && (
          <div className="p-4 border-t border-border space-y-3">
            <div className="grid md:grid-cols-2 gap-3">
              <select
                value={fake.product_id}
                onChange={(e) => setFake({ ...fake, product_id: e.target.value })}
                className="px-3 py-2 border border-border text-sm bg-background"
              >
                <option value="">Select product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Customer name"
                value={fake.customer_name}
                onChange={(e) => setFake({ ...fake, customer_name: e.target.value })}
                className="px-3 py-2 border border-border text-sm bg-background"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Rating:</span>
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" onClick={() => setFake({ ...fake, rating: i })}>
                  <Star
                    size={18}
                    className={i <= fake.rating ? "fill-gold text-gold" : "text-border"}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Title (optional)"
              value={fake.title}
              onChange={(e) => setFake({ ...fake, title: e.target.value })}
              className="w-full px-3 py-2 border border-border text-sm bg-background"
            />
            <textarea
              placeholder="Review comment"
              rows={3}
              value={fake.comment}
              onChange={(e) => setFake({ ...fake, comment: e.target.value })}
              className="w-full px-3 py-2 border border-border text-sm bg-background resize-none"
            />
            <button
              onClick={submitFake}
              disabled={postingFake}
              className="px-4 py-2 bg-gold text-primary text-xs letter-wide uppercase hover:bg-gold-light disabled:opacity-50"
            >
              {postingFake ? "Posting..." : "Post Review"}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      ) : visible.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-border bg-card">
          No reviews to show.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((r) => {
            const reply = replies[r.id];
            return (
              <div key={r.id} className="bg-card border border-border p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{r.customer_name}</span>
                      <span className="text-xs text-muted-foreground">
                        on {productMap[r.product_id] || "—"}
                      </span>
                      {!r.approved && (
                        <span className="px-2 py-0.5 text-[10px] tracking-widest uppercase bg-yellow-100 text-yellow-800">
                          Pending
                        </span>
                      )}
                    </div>
                    <div className="flex gap-0.5 mb-2">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          size={12}
                          className={i <= r.rating ? "fill-gold text-gold" : "text-border"}
                        />
                      ))}
                    </div>
                    {r.title && <h4 className="font-medium text-sm mb-1">{r.title}</h4>}
                    <p className="text-sm text-muted-foreground">{r.comment}</p>
                    <p className="text-[10px] text-muted-foreground mt-2">
                      {new Date(r.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    {!r.approved && (
                      <button
                        onClick={() => approve(r.id)}
                        disabled={busy === r.id}
                        className="p-2 bg-green-100 text-green-800 hover:bg-green-200 rounded"
                        title="Approve"
                      >
                        <Check size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => remove(r.id)}
                      disabled={busy === r.id}
                      className="p-2 hover:bg-destructive/10 text-destructive rounded"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Reply */}
                <div className="border-t border-border pt-3 mt-3">
                  {reply ? (
                    <div className="bg-secondary/50 p-3 mb-2 flex items-start gap-2">
                      <MessageSquare size={12} className="text-gold mt-1" />
                      <div className="flex-1">
                        <p className="text-[10px] tracking-widest uppercase text-muted-foreground mb-1">
                          Admin reply · {new Date(reply.created_at).toLocaleDateString()}
                        </p>
                        <p className="text-sm">{reply.reply}</p>
                      </div>
                      <button
                        onClick={() => removeReply(reply.id)}
                        className="text-destructive hover:bg-destructive/10 p-1 rounded"
                        title="Delete reply"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ) : null}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={reply ? "Edit your reply..." : "Reply to this review..."}
                      value={replyDrafts[r.id] || ""}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [r.id]: e.target.value })}
                      className="flex-1 px-3 py-2 border border-border text-sm bg-background focus:outline-none focus:border-gold"
                    />
                    <button
                      onClick={() => submitReply(r.id)}
                      disabled={busy === r.id || !(replyDrafts[r.id] || "").trim()}
                      className="px-4 py-2 bg-gold text-primary text-xs letter-wide hover:bg-gold-light flex items-center gap-2 disabled:opacity-50"
                    >
                      <Send size={12} /> {reply ? "Update" : "Reply"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
