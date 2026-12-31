import { useEffect, useState } from "react";
import { mongo } from "@/integrations/mongodb/client";
import { useAuth } from "@/hooks/use-auth";
import { Star, Send, MessageSquare } from "lucide-react";

interface Review {
  id: string;
  product_id: string;
  rating: number;
  title: string | null;
  comment: string;
  customer_name: string;
  created_at: string;
}

interface Reply {
  id: string;
  review_id: string;
  reply: string;
  created_at: string;
}

interface ProductReviewsProps {
  productId: string;
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [replies, setReplies] = useState<Record<string, Reply>>({});
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [checkingPurchase, setCheckingPurchase] = useState(true);
  const [showAll, setShowAll] = useState(false);

  // Auto-fill display name from profile / order history / email
  useEffect(() => {
    const fetchName = async () => {
      if (!user) {
        setName("");
        return;
      }
      const { data: profile } = await mongo
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      if (profile?.full_name) {
        setName(profile.full_name);
        return;
      }
      const { data: order } = await mongo
        .from("orders")
        .select("customer_name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (order?.customer_name) {
        setName(order.customer_name);
        return;
      }
      setName(user.displayName || user.email?.split("@")[0] || "Customer");
    };
    fetchName();
  }, [user]);

  // Check whether the logged-in user has actually purchased this product
  useEffect(() => {
    const checkPurchase = async () => {
      if (!user) {
        setHasPurchased(false);
        setCheckingPurchase(false);
        return;
      }
      setCheckingPurchase(true);
      const { data } = await mongo.from("orders").select("items, status").eq("user_id", user.id);
      const purchased = (data || []).some((o: { items: unknown; status: string }) => {
        if (o.status === "cancelled") return false;
        const items = Array.isArray(o.items) ? o.items : [];
        return items.some((it: { productId?: string }) => it?.productId === productId);
      });
      setHasPurchased(purchased);
      setCheckingPurchase(false);
    };
    checkPurchase();
  }, [user, productId]);

  const load = async () => {
    setLoading(true);
    const { data } = await mongo
      .from("product_reviews_public" as never)
      .select("id, product_id, rating, title, comment, customer_name, created_at")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });
    const reviewList = ((data as Review[]) || []).slice().sort((a, b) => {
      if (b.rating !== a.rating) return b.rating - a.rating;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    setReviews(reviewList);

    if (reviewList.length > 0) {
      const ids = reviewList.map((r) => r.id);
      const { data: rep } = await mongo
        .from("review_replies")
        .select("id, review_id, reply, created_at")
        .in("review_id", ids);
      const map: Record<string, Reply> = {};
      ((rep as Reply[]) || []).forEach((r) => (map[r.review_id] = r));
      setReplies(map);
    } else {
      setReplies({});
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !comment.trim() || !name.trim()) return;
    setSubmitting(true);
    await mongo.from("product_reviews").insert({
      product_id: productId,
      user_id: user.id,
      customer_name: name.trim(),
      rating,
      title: title.trim() || null,
      comment: comment.trim(),
      approved: false,
    });
    setSubmitting(false);
    setSubmitted(true);
    setTitle("");
    setComment("");
    setRating(5);
  };

  return (
    <div className="py-16 md:py-20 border-t border-border mt-12">
      <div className="text-center mb-12">
        <p className="eyebrow text-blu mb-3">From the Jhakkas Family</p>
        <h2 className="display-md text-foreground">What our Jhakkas Family says</h2>
        {reviews.length > 0 && (
          <div className="flex items-center justify-center gap-3 mt-5">
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  size={16}
                  className={i <= Math.round(avg) ? "fill-blu text-blu" : "text-border"}
                />
              ))}
            </div>
            <span className="text-sm font-light">
              {avg.toFixed(1)}{" "}
              <span className="text-muted-foreground">({reviews.length} from the family)</span>
            </span>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto px-2">
        {/* Reviews list */}
        <div className="order-2 md:order-1">
          {loading ? (
            <div className="text-center py-12">
              <div className="w-5 h-5 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border">
              <p className="text-sm text-muted-foreground font-light">
                Be the first in the Jhakkas Family to review this product.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {(showAll ? reviews : reviews.slice(0, 3)).map((r) => {
                const reply = replies[r.id];
                return (
                  <div key={r.id} className="border border-border/60 p-5">
                    <p className="font-display text-base text-foreground mb-1.5">
                      {r.customer_name}
                    </p>
                    <div className="flex items-center gap-2 mb-3">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          size={14}
                          className={i <= r.rating ? "fill-gold text-gold" : "text-border"}
                        />
                      ))}
                      <span className="text-xs text-muted-foreground ml-1">
                        {new Date(r.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {r.title && (
                      <h4 className="font-display text-lg text-foreground mb-2">{r.title}</h4>
                    )}
                    <p className="text-base text-foreground/85 font-light leading-relaxed">
                      {r.comment}
                    </p>

                    {reply && (
                      <div className="mt-4 ml-4 pl-4 border-l-2 border-blu/40 bg-secondary/40 p-3">
                        <div className="flex items-center gap-2 mb-1.5">
                          <MessageSquare size={11} className="text-blu" strokeWidth={2} />
                          <p className="eyebrow text-blu">
                            Jhakkas Team · {new Date(reply.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <p className="text-sm text-foreground/90 font-light leading-relaxed">
                          {reply.reply}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
              {reviews.length > 3 && (
                <button
                  onClick={() => setShowAll((v) => !v)}
                  className="w-full py-3 text-xs letter-wide uppercase border border-border hover:border-gold hover:text-gold transition-colors"
                >
                  {showAll ? "Show Less" : `See More (${reviews.length - 3})`}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Submit form */}
        <div className="order-1 md:order-2">
          <div className="bg-secondary/50 border border-border/70 p-6 md:p-8">
            <h3 className="font-display text-2xl text-foreground mb-1">Share Your Experience</h3>
            <p className="text-xs text-muted-foreground font-light mb-6">
              Only verified buyers can review. Reviews are moderated before appearing publicly.
            </p>

            {!user ? (
              <p className="text-sm text-muted-foreground font-light">
                Please{" "}
                <a href="/login" className="text-blu underline">
                  sign in
                </a>{" "}
                to write a review.
              </p>
            ) : checkingPurchase ? (
              <div className="py-6 flex justify-center">
                <div className="w-5 h-5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !hasPurchased ? (
              <div className="text-center py-6 border border-dashed border-border">
                <p className="text-sm text-muted-foreground font-light mb-2">
                  Only customers who purchased this product can leave a review.
                </p>
                <a href="/shop" className="text-xs text-blu underline">
                  Continue shopping
                </a>
              </div>
            ) : submitted ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-gold/15 rounded-full flex items-center justify-center mx-auto mb-4 border border-gold/30">
                  <Send size={16} className="text-gold" strokeWidth={1.5} />
                </div>
                <p className="font-display text-xl text-foreground mb-2">Thank You</p>
                <p className="text-xs text-muted-foreground">
                  Your review will appear once approved.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="eyebrow text-muted-foreground mb-2 block">Your Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        onMouseEnter={() => setHoverRating(i)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(i)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          size={22}
                          className={
                            i <= (hoverRating || rating) ? "fill-gold text-gold" : "text-border"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="eyebrow text-muted-foreground mb-2 block">Review *</label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                    rows={4}
                    maxLength={1000}
                    placeholder="Tell us what you loved..."
                    className="w-full px-3 py-2.5 bg-background border border-border text-sm focus:outline-none focus:border-gold transition-colors resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-luxury w-full disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
