## Goals

Four small, focused changes:

### 1. FAQ — bold the questions
File: `src/components/InfoPage.tsx` (used by `src/routes/faq.tsx`)

Currently the body is rendered as one block of `whitespace-pre-line` text, so questions and answers look the same. Update `InfoPage` to split the body on blank lines into Q/A blocks, and render the **first line of each block as a bold heading** (the question), with the remaining lines as the answer below it. Behavior stays identical for other info pages (privacy, terms, etc.) because they generally use single-paragraph blocks — but to be safe we'll only apply the bold-question styling on the FAQ route by adding an optional `boldFirstLine?: boolean` prop on `InfoPage` and passing `boldFirstLine` from `faq.tsx`.

### 2. ProductCard — fix Add / Buy / Wishlist buttons on the home/shop card

Currently both the "Add" and "Buy" overlay buttons just call `goToProduct` (navigate to the product detail page). The wishlist circle works, but the Add/Buy buttons are misleading.

Update `src/components/ProductCard.tsx`:

- **Add button** → cycle to the next preview image of the product (acts as image preview switcher) instead of navigating. If the product has only one image, it stays disabled / no-op.
- **Buy button** → keep current behavior: navigate to the product detail page (`/product/$productId`).
- **Wishlist heart** (already existing top-right `WishlistButton`) — leave as-is; it already adds to wishlist via the `useWishlist` hook. No change needed; just confirm the button is fully clickable (it already stops propagation).

Note: we will NOT add to cart from the card, because cart requires a size (and color when applicable) which the card cannot collect — adding without those would create broken cart items. Instead we repurpose "Add" as a preview-switcher as the user requested ("preview thike products er image change kora jay button thike").

### 3. Product detail — alert when size/color not selected

File: `src/routes/product.$productId.tsx`

Currently the Add to Cart and Buy Now buttons are simply disabled when size/color isn't picked, with no feedback. Update `handleAddToCart` and `handleBuyNow` so that:

- If `product.colors.length > 0` and `!selectedColor` → show toast: "Please select a color first"
- Else if `!selectedSize` → show toast: "Please select a size"
- Else if `currentStock < quantity` → toast: "Selected option is out of stock"
- Otherwise proceed.

Also remove the `disabled` attribute from the buttons (or keep visual disabled style only when truly out of stock) so the click handler runs and the toast can fire. Use the existing `sonner` toast via `import { toast } from "sonner"`.

### 4. Size Guide link → navigate to /size-guide

File: `src/routes/product.$productId.tsx`

The "Size Guide" button currently is a plain `<button>` with no handler. Replace it with a `<Link to="/size-guide">` so clicking it opens the existing size guide page.

## Files to edit

- `src/components/InfoPage.tsx` — add `boldFirstLine` rendering mode
- `src/routes/faq.tsx` — pass `boldFirstLine`
- `src/components/ProductCard.tsx` — wire Add → next image, keep Buy → navigate
- `src/routes/product.$productId.tsx` — toast validation + Size Guide link

No DB or backend changes.