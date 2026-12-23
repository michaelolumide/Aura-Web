# AURA Boutique — Website, Backend & Admin CMS

A production backend and admin CMS built around your existing boutique frontend. The bold, colourful design and every animation are untouched — I fixed several things that were "for show" (didn't actually work) and added a full backend so the store can be managed and actually process orders.

---

## What I found and fixed

1. **The Checkout button did nothing.** It existed in the markup with no click handler at all — clicking it was a dead end. Built a full checkout flow: clicking it opens an order form, submits to the backend, and the server re-verifies every price against the real product data before saving (so nobody can tamper with prices from the browser).
2. **The newsletter signup was fake.** It just checked for an "@" symbol and showed a canned "You're in!" message — nothing was ever saved anywhere. Now it actually stores subscribers, viewable/exportable from the dashboard.
3. **A dead link.** The "Shop Now" button in the nav pointed to `#booking` — a section that doesn't exist anywhere on the page (a leftover from a different template). Fixed to scroll to the actual product grid.
4. **No contact form existed** — only clickable links (WhatsApp/Instagram/email). Added a proper name/email/message form wired to your dashboard's Customer Messages.
5. **Add to Cart and the Wishlist heart were already genuinely functional** — I tested both directly in a browser to be sure, since I'd been burned by a similar-looking issue on a previous build. No bug there; they just needed the checkout step to complete the picture.

---

## What's included

- **Public website** (`/public`) — pulls products, testimonials, and lookbook gallery live from the API; falls back to the original hardcoded content automatically if the API is ever unreachable.
- **REST API** (`/routes`, `/controllers`)
- **Admin Dashboard** (`/admin`) — Dashboard Overview, Orders, Customer Messages, Products, Categories, Lookbook, Testimonials, Newsletter Subscribers, Social Links, Homepage Content, Contact Information, Media Library, Site Settings + SEO, Administrator Profile.
- **SQLite database** — a single file (`database/aura.db`).

---

## 1. Requirements

**Node.js 22.5 or newer.** Check with `node -v`.

## 2. Installation

```bash
cd aura-backend
npm install
npm run seed           # loads your current products/testimonials/lookbook into the database
npm run create-admin   # creates your login from .env (already filled in)
npm start
```

Visit:
- **Website:** http://localhost:3000
- **Admin Dashboard:** http://localhost:3000/admin/login.html — log in with **Aura Vibe** and the password you gave me.

## 3. Using the CMS

- **Products** — full control: name, description, price, sale price (shows automatically struck through), stock count (low-stock items surface as a warning on your dashboard overview), badge (New/Sale/Hot), and image — either upload a file or paste an image URL directly.
- **Orders** — every checkout lands here with status tracking (pending → confirmed → shipped → delivered). Export to CSV any time.
- **Homepage Content** — hero text and the sale banner's headline badge and description. The sale countdown timer can be pinned to a real end date here; leave it blank to keep the default rolling countdown.
- Everything else follows the same pattern as your other builds: edit, save, it's live immediately.

---

## 4. What you're missing — my honest list

You asked me to flag what's needed to make the whole thing work well. Here it is, roughly in priority order:

1. **All product photos are currently hotlinked from Unsplash stock photography**, not real photos of your actual products. I can't download and host these myself — my environment has no access to image hosting sites — so I left them as external links and allowed that specific domain through the site's security policy. This is fine for a demo, but **you should replace every product image with real photography of what you actually sell** before taking real orders. Do this from the Products page in your dashboard — upload directly, no code needed.

2. **The WhatsApp number, Instagram handle, and email are all placeholders** (`1234567890`, `@auraboutique`, `hello@auraboutique.com`) — none of these are real. Update them from the **Contact Information** page in your dashboard — it's a 2-minute fix, but it's the reason customers can't currently reach you.

3. **No payment processing.** The checkout form collects an order and saves it — it does not charge a card. Someone on your team needs to follow up on each order manually (call, invoice, or send a payment link) until you integrate a real payment gateway (Stripe is the simplest to add to a setup like this).

4. **No shipping cost or tax calculation.** The checkout total is just the sum of item prices. If you charge for shipping or need to add tax, that's a backend calculation to add once you know your real rates/carriers — happy to build it once you have those numbers.

5. **No order confirmation emails.** Right now, placing an order shows an on-page "success" message, but no actual email gets sent to the customer or to you. Adding email (e.g. via Resend, SendGrid, or a Gmail SMTP relay) is a clean addition once you pick a provider.

6. **No inventory decrement.** Stock counts are set manually in the dashboard; placing an order does not automatically reduce stock. For a small catalogue this is manageable by hand, but it's worth automating if order volume grows.

7. **Sizes and colors** — the database has fields ready for these (`sizes`, `colors` on each product) but the current product cards don't have a size/color picker in the UI. If your products need size/color selection before adding to cart, that's a frontend addition I can build once you confirm you want it.

None of this stops the site from working today — it's fully functional as delivered — but these are the gaps between "working demo" and "ready to actually sell and get paid."

---

## 5. Security features

Same standards as your other builds: bcrypt password hashing, httpOnly JWT cookies, CSRF protection, XSS sanitization, rate limiting on login and all public forms, validated file uploads, and a checkout flow that recalculates every price server-side rather than trusting whatever the browser sends — this specifically prevents someone from editing the page in dev tools to check out at a fake price.

---

## 6. Deployment

Same process as your other two sites — Node 22.5+, `npm start`, a process manager (PM2) and HTTPS for production. Back up `database/aura.db` and `uploads/` regularly; there's no separate database server to worry about.
