# NovaCart — QA Automation Test Store

A static, dependency-free demo storefront built for testing UI automation: **locator
self-healing**, shadow DOM piercing, nested iframe switching, file uploads, multi-step
form flows and dynamic waits.

No build step, no server code, no npm install. Drop the folder in a GitHub repo, turn on
GitHub Pages, and you have a public URL you can point any automation tool at.

---

## 1 · Deploy to GitHub Pages

```bash
# in an empty folder
git init
# copy every file from this package in here, keeping the folder structure
git add .
git commit -m "NovaCart QA test store"
git branch -M main
git remote add origin https://github.com/<YOUR-USER>/<YOUR-REPO>.git
git push -u origin main
```

Then in the repo on github.com:

**Settings → Pages → Build and deployment**
- Source: **Deploy from a branch**
- Branch: **main**, folder: **/ (root)**
- Save

After a minute or two your site is live at:

```
https://<YOUR-USER>.github.io/<YOUR-REPO>/
```

Everything uses relative paths, so it works at a repo subpath without any config.
A `.nojekyll` file is included so GitHub serves the folders as-is.

> Prefer drag-and-drop? Netlify Drop, Vercel, Cloudflare Pages and Surge all work the
> same way — the site is plain static files.

### Run it locally

```bash
cd novacart
python3 -m http.server 8080
# open http://localhost:8080
```

Use a local server rather than `file://` — iframes and web components need an origin.

---

## 2 · Pages

| Page | URL | What it exercises |
|---|---|---|
| Shop | `index.html` | Product grid, search, native select, range slider, switch, custom listbox dropdown, hover mega-menu, lazy-loaded block, newsletter **iframe** |
| Product | `product.html?sku=NX-700` | Image gallery, colour swatches, **shadow-DOM quantity stepper**, tabs, accordion, **shadow-DOM review form**, slotted light DOM, mini-cart drawer, custom modal |
| Cart | `cart.html` | Editable table, quantity steppers, sortable headers, row + bulk select, remove with custom modal, **native `window.confirm()`**, promo codes, live totals |
| Checkout | `checkout.html` | 5-step wizard, field validation, type-ahead autocomplete, conditional blocks, **payment iframe → nested 3-D Secure iframe**, uploads (click / hidden input / drag-drop / multiple), signature canvas, enabled-state gate |
| Confirmation | `confirmation.html` | Generated order number, status timeline, receipt download, print, star feedback |
| Account | `login.html` | Auth gate, **password field inside a shadow root**, failed-login banner, registration with live password-strength meter, **closed shadow root** |
| Playground | `playground.html` | 16 sections cataloguing every control type with its locators |
| Scenarios | `scenarios.html` | 87 self-heal test scenarios, filterable, with pass/fail tracking and CSV/JSON export |

### Test credentials

| What | Value |
|---|---|
| Login | `qa@novacart.test` / `Test@1234` |
| Card — approved | `4242 4242 4242 4242` |
| Card — declined | `4000 0000 0000 0002` |
| Expiry / CVC | `12/30` / `123` |
| 3-D Secure code | `123456` |
| Nested-frame code | `DEEP-42` |
| Promo codes | `SAVE10` · `NOVA25` · `FLAT15` · `FREESHIP` |

---

## 3 · Chaos Mode — the point of the whole thing

A dark bar sits at the top of every page. Turn it on and the page **rewrites its own
locators on every load**, so a recorded script breaks and your self-healing engine has
to earn its keep.

| Level | What changes on load |
|---|---|
| **light** | every `id` replaced with a random token; a noise class appended and class order shuffled |
| **medium** | the above, plus `name` randomised, `data-testid` **removed**, placeholders reworded, and button labels swapped for synonyms (`Add to cart` → `Add to bag`) |
| **heavy** | the above, plus extra wrapper `<div>`s injected, sibling order shuffled in marked containers, and **hidden decoy elements that steal the original `id`** |

The state and the seed live in `localStorage`, so they survive navigation. The same seed
reproduces the same mutations — press **New seed** for a fresh scramble.

### The contract

```
data-qa   ->  NEVER mutated. Ground truth.
everything else  ->  fair game.
```

Application code only ever queries `[data-qa="…"]`, so the site keeps working perfectly
while its locators fall apart. ARIA wiring (`for`, `aria-controls`, …) is rewritten in
step with renamed ids, so the page stays valid and accessible — only the locator values
change.

### Scoring a heal automatically

When a node is mutated the previous value is kept on the element, so you can assert that
your engine healed to the *right* node without a human looking:

| Attribute | Holds |
|---|---|
| `data-original-id` | the `id` before chaos |
| `data-original-name` | the `name` before chaos |
| `data-was-testid` | the removed `data-testid` |
| `data-original-text` | the button label before the synonym swap |
| `data-chaos-decoy` | marks a planted decoy — healing onto one of these is a **false positive** |
| `data-chaos-wrapper` | marks an injected wrapper `div` |

A healed locator is correct when the element it resolves to has the expected
`data-qa`, and has no `data-chaos-decoy` attribute.

### Driving it from a test

```js
// before the first navigation
await page.goto(BASE);
await page.evaluate(() => localStorage.setItem('nc_chaos_level', 'heavy'));
await page.evaluate(() => localStorage.setItem('nc_chaos_seed', '12345')); // optional
await page.reload();
```

Levels: `off` · `light` · `medium` · `heavy`.

Read the current state from the `<html>` element: `data-chaos`, `data-chaos-seed`.

---

## 4 · Locator strategies and how they fare

| Strategy | Example | Survives chaos? |
|---|---|---|
| `data-qa` attribute | `[data-qa="pdp-add-to-cart"]` | **always** — ground truth |
| `id` | `#addToCart` | no — replaced, and decoys steal the old value at heavy |
| class | `.btn.btn-lg` | partly — style classes remain, order and extras change |
| `name` | `[name="firstName"]` | no — randomised from medium up |
| `data-testid` | `[data-testid="…"]` | no — stripped from medium up |
| visible text | `text=Add to cart` | no — swapped for a synonym from medium up |
| absolute XPath | `/html/body/div[2]/…/button` | no — wrappers and reordering break it |
| relative XPath on a stable anchor | `//*[@data-qa="cart-table"]//button` | yes |
| role + accessible name | `role=button[name="Quantity"]` | partly |

---

## 5 · Shadow DOM map

| Element | Path | Notes |
|---|---|---|
| `<nc-qty>` | `nc-qty >>> [data-qa="qty-input"]` | open root; also `qty-plus` / `qty-minus`. Value mirrored to the host's `value` attribute and a `nc-change` event |
| `<nc-secure-field>` | `nc-secure-field >>> [data-qa="secure-input"]` | open root; password field with a reveal toggle |
| `<nc-review-widget>` | `nc-review-widget >>> [data-qa="rw-star-5"]` | open root; rating, two text fields, submit |
| `<nc-address-card>` | `nc-address-card >>> nc-secure-field >>> [data-qa="secure-input"]` | **nested** — two boundaries to pierce |
| `<nc-slot-card>` | `[data-qa="pg-slotted-input"]` | light DOM projected through a `<slot>` — a normal query reaches it |
| `<nc-locked-box>` | unreachable | **closed** root, on purpose. Your framework should fail fast and clearly, not hang |

Playwright and Selenium 4 pierce open roots automatically. In plain JS:

```js
document.querySelector('nc-qty').shadowRoot.querySelector('[data-qa="qty-input"]')
```

---

## 6 · Iframe map

| Frame | Where | Path |
|---|---|---|
| `#newsletterFrame` | `index.html` | top → frame |
| `#paymentFrame` | `checkout.html` step 3 | top → frame |
| `#threeDSFrame` | inside `#paymentFrame` | top → frame → **frame** |
| `#nestedOuterFrame` | `playground.html` §07 | top → frame |
| `#innerFrame` | inside `#nestedOuterFrame` | top → frame → **frame** |

All frames are same-origin, so you can switch in and query normally. Frames post results
back up with `postMessage`, which is what drives the “Card verified” banner on the
checkout page.

```python
# Playwright: two levels deep
pay = page.frame_locator('[data-qa="iframe-payment"]')
tds = pay.frame_locator('[data-qa="iframe-threeds"]')
tds.locator('[data-qa="tds-otp-1"]').fill("1")
```

```java
// Selenium
driver.switchTo().frame(driver.findElement(By.id("paymentFrame")));
driver.switchTo().frame(driver.findElement(By.id("threeDSFrame")));
// … then driver.switchTo().defaultContent();
```

---

## 7 · Upload targets

| Target | Where | Kind |
|---|---|---|
| `[data-qa="id-file"]` | checkout step 4 | visually hidden input behind a styled button |
| `[data-qa="multi-file"]` | checkout step 4 | multiple, fed by a drag-and-drop zone |
| `[data-qa="dropzone"]` | checkout step 4 | HTML5 drag-and-drop surface |
| `[data-qa="up-single"]` | playground §08 | plain visible input |
| `[data-qa="up-multi"]` | playground §08 | multiple |
| `[data-qa="up-image"]` | playground §08 | `accept="image/*"` with a live preview |
| `[data-qa="up-hidden"]` | playground §08 | hidden input + styled trigger |
| `[data-qa="pg-dz-input"]` | playground §08 | drop zone input |
| `[data-qa="prof-avatar-upload"]` | account page | simplest possible target |

Set files on the `input` directly — clicking a styled button opens the OS dialog, which
no driver can control:

```python
page.set_input_files('[data-qa="id-file"]', "passport.pdf")
page.set_input_files('[data-qa="multi-file"]', ["a.png", "b.csv"])
```

---

## 8 · Waits, dialogs and other timing targets

| Behaviour | Locator |
|---|---|
| Button enabled after 3 s | `[data-qa="btn-delayed"]` |
| Element appears after 2 s | `[data-qa="t-appeared"]` |
| Banner disappears after 3 s | `[data-qa="t-vanish"]` |
| Text changes every second | `[data-qa="t-ticker"]` |
| Node destroyed and rebuilt (stale reference) | `[data-qa="t-stale-btn"]` |
| Attribute flips through states | `[data-qa="t-state-badge"]` (`data-state`) |
| Infinite scroll | `[data-qa="t-scrollbox"]` |
| Lazy block, 1.5 s | `[data-qa="lazy-loaded"]` on the shop page |
| Spinner then result | `[data-qa="btn-loading"]` |
| Element moves on click | `[data-qa="btn-jumpy"]` |
| Button relabels itself | `[data-qa="btn-relabel"]` |

Native browser dialogs (driver must accept/dismiss, not click):
`[data-qa="dlg-alert"]`, `[data-qa="dlg-confirm"]`, `[data-qa="dlg-prompt"]`,
`[data-qa="dlg-delayed"]`, and **“Empty cart”** on the cart page.

In-page equivalents: `[data-qa="dlg-modal"]`, `[data-qa="dlg-drawer"]`,
`[data-qa="dlg-native"]` (a real `<dialog>` element in the browser's top layer).

---

## 9 · Test scenarios

**[`SCENARIOS.md`](SCENARIOS.md)** lists **87 scenarios** across twelve suites — every way a locator
can break, where to reproduce it here, what a correct healer should do, and the defect it exposes
when it doesn't. The same list is browsable at **`scenarios.html`** in the running site, where you
can filter by suite, severity and status, record pass/fail/blocked per scenario with notes, and
export the results as CSV or JSON.

| Suite | Focus |
|---|---|
| A · Baseline & false-positive control | Does the healer stay asleep when nothing is broken, and fail honestly when the element is really gone |
| B · Single-attribute breakage | id, class, name, test id, text, placeholder, aria-label — one at a time |
| C · Structural & DOM-path breakage | Wrappers, reordering, re-parenting, stale nodes, row indexes |
| D · Ambiguity & decoy traps | Twelve identical buttons, four "Edit" links, hidden decoys with the original id |
| E · Shadow DOM boundaries | Open, nested, slotted and closed roots |
| F · Iframe boundaries | One level, two levels, late-appearing and reloaded frames |
| G · Async & timing | "Not found yet" must never be treated as "broken locator" |
| H · Control-type specific | Selects, uploads, canvas, OTP, sliders, tri-state checkboxes |
| I · Dialogs, overlays & occlusion | Found but not actionable |
| J · Assertion & verification healing | Including the worst bug of all: a healer that rewrites the expected value |
| K · Cross-run stability & persistence | Determinism, over-fitting, re-heal drift, cascades |
| L · Performance, cost & reporting | Time, model calls, large DOMs, review queues |

**The four numbers to report per release:**

| Metric | Target |
|---|---|
| Correct-heal rate — healed element's `data-qa` matches the recorded one | as high as possible |
| **Decoy hits** — heals landing on `[data-chaos-decoy]` | **0** |
| **False positives** — heal events during a run with Chaos `off` | **0** |
| p95 time to heal | within your CI budget |

A correct-heal rate means nothing without the decoy and false-positive columns beside it.

---

## 10 · A good first test

1. **Record** with Chaos Mode **off**:
   shop → filter *Desk* → sort *Price: low to high* → open a product → set quantity
   through the shadow stepper → add to cart → checkout → fill the address → pay in the
   iframe → confirm in the nested 3-D Secure frame → upload a document → sign →
   accept terms → place order → assert the order number on the confirmation page.
2. **Replay** at `medium`. Ids, names, `data-testid` and button text are all different.
3. **Replay** at `heavy`. Wrappers, reordered cards and decoy ids appear as well.
4. **Score** each heal: the healed element's `data-qa` must match what you recorded, and
   it must not carry `data-chaos-decoy`.
5. Press **New seed** and repeat — a different scramble from the same starting point.

---

## 11 · File layout

```
.
├── index.html              shop / catalog
├── product.html            product detail
├── cart.html               cart
├── checkout.html           5-step checkout
├── confirmation.html       order confirmation
├── login.html              sign in / register / profile
├── playground.html         element catalog (16 sections)
├── scenarios.html          87 self-heal scenarios + run tracker
├── SCENARIOS.md            the same catalog as a document
├── .nojekyll               tells GitHub Pages to serve folders as-is
├── frames/
│   ├── newsletter-frame.html
│   ├── payment-frame.html      contains the nested 3-D Secure frame
│   ├── 3ds-frame.html          depth 2
│   ├── nested-outer.html       depth 1
│   └── nested-inner.html       depth 2
└── assets/
    ├── css/styles.css
    ├── js/
    │   ├── app.js          chaos engine, cart store, header/footer, toasts, modals
    │   ├── components.js   the six shadow-DOM web components
    │   ├── data.js         catalog, countries, cities, reviews
    │   ├── playground.js   playground behaviour
    │   └── scenarios-data.js  the scenario catalog as data
    └── img/                12 product SVGs + placeholder
```

Nothing is loaded from a CDN, so the site works on a locked-down network and renders
identically offline.

---

## 12 · Notes

- State lives in `localStorage` (`nc_cart`, `nc_chaos_level`, `nc_chaos_seed`,
  `nc_scenario_results`) and
  `sessionStorage` (`nc_user`, `nc_order`). Clear them for a clean run.
- No payments are taken and no data leaves the browser — every "API call" is a `setTimeout`.
- The catalog, reviews and table rows are invented demo data.
