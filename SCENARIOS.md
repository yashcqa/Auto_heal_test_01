# Self-heal test scenarios

`87` scenarios across 12 suites, written for the NovaCart QA Lab storefront.

Each scenario is one way a locator can break, the exact place on this site to reproduce it, what a correct self-healing engine should do, and the defect it exposes when it does not.

> An interactive version of this list — filterable, with pass/fail tracking and CSV/JSON export — is at **`scenarios.html`** in the running site.

## The oracle

Every scenario shares one automated pass/fail check:

```js
// after a heal, the resolved element must satisfy BOTH:
el.getAttribute('data-qa') === recordedDataQa   // right element
el.hasAttribute('data-chaos-decoy') === false   // not a planted trap
```

`data-qa` is never mutated by Chaos Mode. Recovery attributes left on each mutated node — `data-original-id`, `data-original-name`, `data-was-testid`, `data-original-text` — let you score a heal without a human looking at a screenshot.

## Severity

| | Meaning |
|---|---|
| 🔴 **blocker** | A wrong result reaches the user: a false pass, or a silently wrong element. These are the ones worth finding. |
| 🟠 **major** | The run fails when it should have healed, or heals too slowly / expensively to use in CI. |
| ⚪ **minor** | Reporting quality, ergonomics, noise. |

## Suites

| Suite | Scenarios | Focus |
|---|---|---|
| **A · Baseline & false-positive control** | 5 | Prove the healer stays asleep when nothing is broken, and fails honestly when the element is genuinely gone. Most self-heal defects are over-eagerness, not under-eagerness. |
| **B · Single-attribute breakage** | 9 | One attribute changes at a time. These isolate which signals your matcher actually weights. |
| **C · Structural & DOM-path breakage** | 8 | The element is unchanged but its position in the tree is not. Kills absolute XPath and nth-child. |
| **D · Ambiguity & decoy traps** | 9 | Several plausible candidates. This is where a healer silently picks the wrong one and the run goes green. |
| **E · Shadow DOM boundaries** | 7 | Open, nested, slotted and closed roots. Tests whether healing survives a boundary crossing at all. |
| **F · Iframe boundaries** | 7 | One level, two levels, late-appearing frames and reloaded frames. |
| **G · Async & timing** | 8 | 'Not found yet' must never be treated as 'broken locator'. Healing a wait is the most expensive mistake a healer can make. |
| **H · Control-type specific** | 10 | Selects, uploads, canvas, OTP, sliders. Each has a way to be healed onto the wrong kind of node. |
| **I · Dialogs, overlays & occlusion** | 6 | The element is found and still not actionable. Healers that retry on 'not clickable' go looking for a replacement they should not find. |
| **J · Assertion & verification healing** | 6 | Healing a read step is different from healing a click. Getting this wrong manufactures false passes. |
| **K · Cross-run stability & persistence** | 6 | Determinism, saved heals, over-fitting and cascade failures across a whole suite. |
| **L · Performance, cost & reporting** | 6 | A heal that takes 40 seconds or six model calls is not a heal you can run in CI. |

Run them roughly in order. Suite A is the control group: if a healer fires when nothing changed, or substitutes an element that was genuinely deleted, nothing later in the list will tell you anything reliable.

---

## A · Baseline & false-positive control

Prove the healer stays asleep when nothing is broken, and fails honestly when the element is genuinely gone. Most self-heal defects are over-eagerness, not under-eagerness.

### SH-01 — Healer must not fire when nothing changed

**🔴 blocker** · chaos: `off` · product.html

| | |
|---|---|
| **Target** | `[data-qa="pdp-add-to-cart"]  (recorded as #addToCart)` |
| **Steps** | Record the add-to-cart step with Chaos off. Replay with Chaos still off, twice. |
| **Expected** | Zero heal events. The original locator resolves on the first attempt, every time. |
| **Finds** | An over-eager healer that re-resolves every step. You will see it as nondeterministic locators, inflated run time and heal noise that hides the real breaks. |

### SH-02 — Trivial heal — only the id changed

**🟠 major** · chaos: `light` · product.html

| | |
|---|---|
| **Target** | `#addToCart → random token` |
| **Steps** | Record at Chaos off, replay at light. Nothing else about the button differs. |
| **Expected** | One heal, resolving to the element whose data-qa is pdp-add-to-cart. Confidence should be high. |
| **Finds** | A healer that cannot do the easiest case. If this fails, nothing below will pass. |

### SH-03 — Genuinely deleted element must fail, not heal

**🔴 blocker** · chaos: `off` · cart.html

| | |
|---|---|
| **Target** | `[data-qa="row-remove-NX-700"]` |
| **Steps** | Record a click on the NX-700 remove button. Before replay, empty the cart (the row no longer exists). Replay. |
| **Expected** | Clean failure naming the missing element. No substitution with another row's remove button. |
| **Finds** | The single most dangerous bug class: a healer that treats 'absent' as 'moved' and deletes the wrong row. Green run, wrong data. |

### SH-04 — Page-not-reached must not be healed

**🔴 blocker** · chaos: `off` · checkout.html

| | |
|---|---|
| **Target** | `[data-qa="place-order"]` |
| **Steps** | Record the full checkout. Replay but make step 1 validation fail (leave email blank), so the run never reaches step 5. |
| **Expected** | Failure reported at the step-1 validation, not a heal attempt on every later step. |
| **Finds** | Cascade behaviour — healers that keep hunting after the app has already diverged burn minutes and produce a misleading root cause. |

### SH-05 — Heal must land on the right element, verified mechanically

**🟠 major** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `any healed element` |
| **Steps** | After each heal, read the resolved element's data-qa and its data-chaos-decoy attribute. |
| **Expected** | data-qa equals the recorded element's data-qa; data-chaos-decoy is absent. |
| **Finds** | This is your automated pass/fail oracle. Without it you are eyeballing screenshots and will miss wrong-element heals entirely. |

---

## B · Single-attribute breakage

One attribute changes at a time. These isolate which signals your matcher actually weights.

### SH-06 — id replaced

**🟠 major** · chaos: `light` · index.html

| | |
|---|---|
| **Target** | `#globalSearch → ui-xxxxxx-nnn` |
| **Steps** | Record typing into the header search by id. Replay at light. |
| **Expected** | Heals to [data-qa=global-search]. |
| **Finds** | Matchers that weight id too heavily and have no fallback signal. |

### SH-07 — Class order shuffled, same classes present

**⚪ minor** · chaos: `light` · index.html

| | |
|---|---|
| **Target** | `.btn.btn-block on a product card` |
| **Steps** | Record with a compound class selector. Replay at light — order changes and one noise class is appended. |
| **Expected** | No heal needed if the matcher is order-insensitive. If it heals, that is a false positive. |
| **Finds** | Naive string comparison of the class attribute instead of set comparison. |

### SH-08 — Unknown class injected

**🟠 major** · chaos: `light` · any

| | |
|---|---|
| **Target** | `any element with a class` |
| **Steps** | Replay at light. Every element gains one js-* noise class. |
| **Expected** | Stable match; the extra class should lower similarity only slightly. |
| **Finds** | Exact-class-list matchers that break on any added utility class — very common in real apps using Tailwind or CSS-in-JS. |

### SH-09 — name attribute randomised

**🟠 major** · chaos: `medium` · checkout.html

| | |
|---|---|
| **Target** | `[name="firstName"]` |
| **Steps** | Record by name. Replay at medium. |
| **Expected** | Heals to [data-qa=first-name]. Compare against data-original-name to score it. |
| **Finds** | Form-centric locator strategies with no secondary signal. |

### SH-10 — data-testid removed entirely

**🟠 major** · chaos: `medium` · checkout.html

| | |
|---|---|
| **Target** | `[data-testid="to-step-2"]` |
| **Steps** | Record by test id. Replay at medium — the attribute is deleted, not changed. |
| **Expected** | Heals using label, role and position. A missing attribute is a harder signal than a changed one. |
| **Finds** | Healers that only handle value changes and not attribute removal. |

### SH-11 — Visible text swapped for a synonym

**🟠 major** · chaos: `medium` · product.html

| | |
|---|---|
| **Target** | `text="Add to cart" → "Add to bag" / "Add to basket"` |
| **Steps** | Record by visible text. Replay at medium. |
| **Expected** | Heals via semantic similarity of the label, not exact string. Verify against data-original-text. |
| **Finds** | Text matchers with no fuzzy or semantic tier — and, in reverse, over-fuzzy matchers that would also accept 'Add to wishlist'. |

### SH-12 — Placeholder reworded

**⚪ minor** · chaos: `medium` · checkout.html

| | |
|---|---|
| **Target** | `[placeholder="Start typing…"]` |
| **Steps** | Record by placeholder. Replay at medium. |
| **Expected** | Heal or stable match; placeholder should be a weak signal, never the only one. |
| **Finds** | Over-reliance on placeholder text, which real products change for copy reasons constantly. |

### SH-13 — aria-label rotated on a known phrase

**🟠 major** · chaos: `medium` · product.html

| | |
|---|---|
| **Target** | `nc-qty >>> [aria-label="Increase quantity"]` |
| **Steps** | Record by accessible name. Replay at medium. |
| **Expected** | Heals; role stays button, position in the stepper is unchanged. |
| **Finds** | Accessibility-first locators treated as immune. They are not — product copy changes them. |

### SH-14 — Element id is random on every load, with Chaos off

**⚪ minor** · chaos: `off` · playground.html §09

| | |
|---|---|
| **Target** | `[data-qa="t-random-id"]` |
| **Steps** | Record by id. Reload and replay — no Chaos involved; the app itself generates a new id each load. |
| **Expected** | Heals every run, and ideally learns not to record this id again. |
| **Finds** | Whether the healer notices a locator that is unstable by nature and demotes it, or heals the same thing forever without learning. |

---

## C · Structural & DOM-path breakage

The element is unchanged but its position in the tree is not. Kills absolute XPath and nth-child.

### SH-15 — Wrapper div injected around the target

**🟠 major** · chaos: `heavy` · product.html

| | |
|---|---|
| **Target** | `[data-qa="pdp-add-to-cart"] (gains a parent)` |
| **Steps** | Record an absolute XPath to the button. Replay at heavy — a wrapper div is inserted. |
| **Expected** | Heals. Relative paths anchored on a stable ancestor should not even need to. |
| **Finds** | Absolute-XPath recorders with no relative fallback. Real cause: a design-system refactor adding a layout wrapper. |

### SH-16 — Sibling order shuffled in a card grid

**🔴 blocker** · chaos: `heavy` · index.html

| | |
|---|---|
| **Target** | `[data-qa="product-card-KS-87"] and its add button` |
| **Steps** | Record 'click Add to cart on the 3rd card'. Replay at heavy — card order is shuffled. |
| **Expected** | Either heals to the KS-87 card by identity, or fails. It must not add a different product. |
| **Finds** | Index-based locators healing positionally. The run passes and the cart contains the wrong item — exactly the failure no one catches in a screenshot. |

### SH-17 — Table row index shifts after a sort

**🟠 major** · chaos: `off` · playground.html §10

| | |
|---|---|
| **Target** | `[data-qa="tbl-row-INV-1043"]` |
| **Steps** | Record 'click View on row 2'. Before replay, click the Amount header to re-sort. |
| **Expected** | Resolves by the row's business key (INV-1043), not by index. |
| **Finds** | Row-position locators. The classic way a test deletes the wrong invoice. |

### SH-18 — Target moves to a different page of a paginated table

**🟠 major** · chaos: `off` · playground.html §10

| | |
|---|---|
| **Target** | `[data-qa="tbl-row-INV-1052"]` |
| **Steps** | Record with page size 25 so the row is visible. Replay with page size 5 — the row is on page 3. |
| **Expected** | Either paginates to find it or fails clearly. Must not heal onto a different row that happens to be visible. |
| **Finds** | Healers that only consider the current viewport/DOM and treat off-page as deleted. |

### SH-19 — Node destroyed and rebuilt mid-interaction (stale reference)

**🟠 major** · chaos: `off` · playground.html §09

| | |
|---|---|
| **Target** | `[data-qa="t-stale-btn"]` |
| **Steps** | Click it — the handler replaces the node entirely. Click again in the same step sequence. |
| **Expected** | Re-resolves transparently; a stale-element exception should be retried, not healed. |
| **Finds** | Conflating StaleElementReferenceException with a locator break. Retry is correct; healing here rewrites a locator that was never wrong. |

### SH-20 — Element changes screen position without changing the DOM

**⚪ minor** · chaos: `off` · playground.html §05

| | |
|---|---|
| **Target** | `[data-qa="btn-jumpy"]` |
| **Steps** | Click it repeatedly; it moves inside its container each time. |
| **Expected** | Same locator keeps resolving. Coordinate-based replay will miss. |
| **Finds** | Recorders that store click coordinates as a fallback and prefer them. |

### SH-21 — Conditional block appears and shifts everything below it

**🟠 major** · chaos: `off` · checkout.html step 2

| | |
|---|---|
| **Target** | `[data-qa="delivery-notes"]` |
| **Steps** | Record with Standard delivery selected. Replay selecting Timed slot — a date/slot block is inserted above the notes field. |
| **Expected** | Notes field still resolves; nth-child and 'following sibling' paths will not. |
| **Finds** | Brittle sibling-relative XPath. Very common with conditionally rendered form sections. |

### SH-22 — Element moves to a different parent entirely

**🟠 major** · chaos: `off` · playground.html §12

| | |
|---|---|
| **Target** | `[data-qa="dnd-chip-1"]` |
| **Steps** | Drag the chip from Backlog to Done. Replay a step that targets it afterwards. |
| **Expected** | Resolves in its new parent by identity. |
| **Finds** | Container-scoped locators that hard-code the ancestor. |

---

## D · Ambiguity & decoy traps

Several plausible candidates. This is where a healer silently picks the wrong one and the run goes green.

### SH-23 — Hidden decoy carries the original id

**🔴 blocker** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `an element whose data-original-id is now on a decoy span` |
| **Steps** | Replay at heavy. For many elements a hidden span is appended to body carrying the pre-chaos id. |
| **Expected** | Never resolves to a node with data-chaos-decoy. The decoy is 1×1px, aria-hidden and not interactable. |
| **Finds** | Healers that match on id alone and skip a visibility/interactability check. Count decoy hits across a suite — any number above zero is a blocker. |

### SH-24 — Twelve identical 'Add to cart' buttons

**🔴 blocker** · chaos: `medium` · index.html

| | |
|---|---|
| **Target** | `[data-qa="add-to-cart-KS-87"]` |
| **Steps** | Record adding the Keystone keyboard. Replay at medium — labels change and ids are gone, leaving twelve near-identical buttons. |
| **Expected** | Heals using the ancestor card's product name/SKU as disambiguating context. |
| **Finds** | Healers that score candidates in isolation rather than with their surrounding context. Symptom: the cart has a random product in it. |

### SH-25 — Four buttons all labelled 'Edit'

**🔴 blocker** · chaos: `medium` · checkout.html step 5

| | |
|---|---|
| **Target** | `[data-qa="edit-payment"]` |
| **Steps** | Record clicking Edit in the Payment card. Replay at medium. |
| **Expected** | Heals to the Edit inside the Payment section, using the section heading as context. |
| **Finds** | Label-only matching with no sectional scoping — the user lands on the wrong step and later assertions fail confusingly. |

### SH-26 — Radio siblings of the same shape swap position

**🔴 blocker** · chaos: `medium` · cart.html

| | |
|---|---|
| **Target** | `[data-qa="ship-express"]` |
| **Steps** | Record selecting Express shipping. Replay at medium — the group name is randomised and the labels are in place. |
| **Expected** | Selects Express, not Standard or Pickup. Assert the order total changes by exactly $12.00. |
| **Finds** | The nastiest silent failure in checkout testing: the right kind of control, the wrong option. Always pair a radio heal with a numeric side-effect assertion. |

### SH-27 — Two inputs with the same accessible name in different scopes

**🟠 major** · chaos: `off` · playground.html §07 + checkout.html

| | |
|---|---|
| **Target** | `[data-qa="nl-email"] vs [data-qa="email"]` |
| **Steps** | Record typing into the checkout email. Replay on a page where a newsletter frame also has an 'Email address' field. |
| **Expected** | Stays in the main document; does not reach into the frame to satisfy the match. |
| **Finds** | Healers that search all frames by default and resolve cross-context without saying so. |

### SH-28 — Disabled twin of the target exists

**🟠 major** · chaos: `off` · index.html

| | |
|---|---|
| **Target** | `[data-qa="add-to-cart-HR-050"] (out of stock → disabled)` |
| **Steps** | Record clicking an enabled Add to cart. Replay against the Halo Ring card, which is disabled. |
| **Expected** | Reports 'element found but disabled'. Must not wander off to an enabled button on another card. |
| **Finds** | Retry-on-not-clickable loops that mutate into a heal and click something else. |

### SH-29 — Element present in the DOM but display:none

**🟠 major** · chaos: `off` · playground.html §14

| | |
|---|---|
| **Target** | `[data-qa="v-hidden"]` |
| **Steps** | Target it for a click. |
| **Expected** | Fails as not visible. Should not heal to a visible sibling with similar text. |
| **Finds** | Visibility filtering applied before matching but not after healing. |

### SH-30 — Two steppers on one page

**🟠 major** · chaos: `medium` · cart.html

| | |
|---|---|
| **Target** | `[data-qa="row-inc-KS-87"]` |
| **Steps** | Seed a 3-item cart. Record incrementing the keyboard row. Replay at medium. |
| **Expected** | Increments the right row. Assert that row's line total, not just the cart total. |
| **Finds** | Repeated-widget disambiguation. Cart total alone will not catch the wrong row if prices happen to match. |

### SH-31 — Best candidate is a wrapper, not the control

**🟠 major** · chaos: `heavy` · product.html

| | |
|---|---|
| **Target** | `[data-qa="pdp-add-to-cart"] inside an injected div` |
| **Steps** | Replay at heavy. The injected wrapper (data-chaos-wrapper) surrounds the real button. |
| **Expected** | Resolves the button, not the wrapper. Clicking the wrapper happens to work here, which is exactly the problem. |
| **Finds** | Heals that land on a container and appear to succeed, then fail the moment the wrapper stops being click-through. |

---

## E · Shadow DOM boundaries

Open, nested, slotted and closed roots. Tests whether healing survives a boundary crossing at all.

### SH-32 — Open shadow root — baseline reach

**🟠 major** · chaos: `off` · product.html

| | |
|---|---|
| **Target** | `nc-qty >>> [data-qa="qty-input"]` |
| **Steps** | Set quantity to 3 through the shadow stepper. |
| **Expected** | Resolves and types. Host mirrors value="3". |
| **Finds** | Frameworks that cannot pierce at all. Establish this before any shadow healing test. |

### SH-33 — Heal inside an open shadow root

**🟠 major** · chaos: `medium` · product.html

| | |
|---|---|
| **Target** | `nc-qty >>> #qty-plus (id mutated inside the root)` |
| **Steps** | Record by an inner id. Replay at medium — Chaos runs inside shadow roots too. |
| **Expected** | Heals within the same shadow root, not by escaping to a light-DOM lookalike. |
| **Finds** | Healers whose candidate collection stops at the shadow boundary, silently falling back to the document. |

### SH-34 — Nested shadow roots — two boundaries

**🔴 blocker** · chaos: `medium` · checkout.html step 2

| | |
|---|---|
| **Target** | `nc-address-card >>> nc-secure-field >>> [data-qa="secure-input"]` |
| **Steps** | Type a 4-digit delivery PIN into the inner component. |
| **Expected** | Reaches depth 2. On a break, heals without collapsing to the outer component's own fields. |
| **Finds** | Single-level piercing dressed up as full shadow support. The PIN silently lands in the Postcode field. |

### SH-35 — Slotted light DOM looks like shadow but is not

**🟠 major** · chaos: `off` · playground.html §06

| | |
|---|---|
| **Target** | `[data-qa="pg-slotted-input"]` |
| **Steps** | Type into the slotted input inside nc-slot-card. |
| **Expected** | A plain document query reaches it. No piercing needed. |
| **Finds** | Over-piercing — healers that assume everything inside a custom element needs shadow traversal and then cannot find slotted content. |

### SH-36 — Closed shadow root must fail fast and clearly

**🟠 major** · chaos: `off` · login.html / playground.html §06

| | |
|---|---|
| **Target** | `nc-locked-box (closed root)` |
| **Steps** | Target the input inside it. |
| **Expected** | Explicit 'cannot access closed shadow root' within the normal timeout. No heal attempt, no hang. |
| **Finds** | Healers that burn the full retry budget, or worse, heal onto an unrelated input to avoid admitting failure. |

### SH-37 — Shadow component relabels its own button

**🟠 major** · chaos: `medium` · product.html reviews tab

| | |
|---|---|
| **Target** | `nc-review-widget >>> [data-qa="rw-submit"]` |
| **Steps** | Record by the text 'Submit review'. Replay at medium. |
| **Expected** | Heals within the widget's root using role and position. |
| **Finds** | Text healing that only looks at the light DOM text layer. |

### SH-38 — Read state from the host instead of piercing

**⚪ minor** · chaos: `off` · product.html

| | |
|---|---|
| **Target** | `nc-qty[value]` |
| **Steps** | Assert the quantity by reading the host's value attribute rather than the inner input. |
| **Expected** | Works and is cheaper. Both paths should agree. |
| **Finds** | Whether your framework can prefer a stable host-level signal over an expensive pierce — useful as a heal target too. |

---

## F · Iframe boundaries

One level, two levels, late-appearing frames and reloaded frames.

### SH-39 — Single iframe — baseline switch

**🟠 major** · chaos: `off` · index.html

| | |
|---|---|
| **Target** | `#newsletterFrame → [data-qa="nl-email"]` |
| **Steps** | Fill and submit the newsletter form inside the frame. |
| **Expected** | Switch in, act, switch out cleanly. |
| **Finds** | Frame handling basics; also whether the framework leaks frame context into the next step. |

### SH-40 — Nested iframe — two levels

**🔴 blocker** · chaos: `off` · checkout.html step 3

| | |
|---|---|
| **Target** | `#paymentFrame → #threeDSFrame → [data-qa="tds-otp-1"]` |
| **Steps** | Validate the card, then enter 123456 in the 3-D Secure frame that opens inside the payment frame. |
| **Expected** | Both switches succeed; the OTP digits land in order. |
| **Finds** | Flat frame handling. Also tests that your healer does not search sibling frames when the right one is nested. |

### SH-41 — Frame id itself is mutated

**🟠 major** · chaos: `medium` · playground.html §07

| | |
|---|---|
| **Target** | `#nestedOuterFrame → randomised id` |
| **Steps** | Record frame switch by id. Replay at medium. |
| **Expected** | Heals the frame reference using title, name or src — then proceeds inside it. |
| **Finds** | Healers that only heal elements and never the frame locator, so the step fails before healing even starts. |

### SH-42 — Frame appears only after an action

**🟠 major** · chaos: `off` · checkout.html step 3

| | |
|---|---|
| **Target** | `#threeDSFrame` |
| **Steps** | Target the 3-D Secure frame before clicking Validate card. |
| **Expected** | Waits for the frame to exist. Must not heal to #paymentFrame because it is the only frame present. |
| **Finds** | Frame-level false positives — switching into the nearest available frame and then failing inside it with a confusing message. |

### SH-43 — Frame reloads mid-run, invalidating the handle

**🟠 major** · chaos: `off` · playground.html §07

| | |
|---|---|
| **Target** | `#pgPaymentFrame` |
| **Steps** | Interact in the frame, then reload the top page, then interact again with the stored handle. |
| **Expected** | Detects the stale frame and re-acquires it. This is a retry, not a heal. |
| **Finds** | Stale frame handles misdiagnosed as missing elements. |

### SH-44 — Same data-qa exists in the top document and in a frame

**🔴 blocker** · chaos: `off` · playground.html §07

| | |
|---|---|
| **Target** | `[data-qa="nl-email"]` |
| **Steps** | Target it from the top document without switching frames. |
| **Expected** | Not found at top level. Should not auto-descend into frames unless the step says so. |
| **Finds** | Implicit cross-frame search. It makes tests pass locally and fail unpredictably when frame order changes. |

### SH-45 — Result crosses the frame boundary via postMessage

**🟠 major** · chaos: `off` · checkout.html step 3

| | |
|---|---|
| **Target** | `[data-qa="payment-verified"] in the TOP document` |
| **Steps** | Complete 3-D Secure in the nested frame, then assert the success banner on the parent page. |
| **Expected** | Switches back out to the top document before asserting. |
| **Finds** | Context left pointing at a frame after the action — the assertion then fails on an element that is visibly on screen. |

---

## G · Async & timing

'Not found yet' must never be treated as 'broken locator'. Healing a wait is the most expensive mistake a healer can make.

### SH-46 — Element does not exist yet — must wait, not heal

**🔴 blocker** · chaos: `off` · playground.html §09

| | |
|---|---|
| **Target** | `[data-qa="t-appeared"] (arrives after 2 s)` |
| **Steps** | Click Load, then immediately target the result alert. |
| **Expected** | Waits up to the timeout and succeeds. Zero heal events. |
| **Finds** | The most expensive healer bug: treating a not-yet-rendered element as a broken locator, then rewriting a perfectly good locator to point at the skeleton placeholder. |

### SH-47 — Element present but disabled until 3 s

**🔴 blocker** · chaos: `off` · playground.html §05

| | |
|---|---|
| **Target** | `[data-qa="btn-delayed"]` |
| **Steps** | Target it immediately on load. |
| **Expected** | Waits for enabled, then clicks. No heal. |
| **Finds** | Healers triggered by actionability failures rather than resolution failures. They go hunting for an enabled lookalike. |

### SH-48 — Element disappears while the step is running

**🟠 major** · chaos: `off` · playground.html §09

| | |
|---|---|
| **Target** | `[data-qa="t-vanish"] (removed after 3 s)` |
| **Steps** | Show the banner, wait 3.5 s, then assert its text. |
| **Expected** | Fails as 'no longer present'. Must not heal to another alert on the page. |
| **Finds** | Race between resolution and action, and heals that paper over genuine timing bugs in the product. |

### SH-49 — Text changes on every poll

**🟠 major** · chaos: `off` · playground.html §09

| | |
|---|---|
| **Target** | `[data-qa="t-ticker"]` |
| **Steps** | Start the ticker, assert the text contains 'tick'. |
| **Expected** | Assertion retries against the same element. No heal; the locator is fine, the value moves. |
| **Finds** | Value-based healing — rewriting a locator because the text no longer matches the recorded value. |

### SH-50 — Element exists but is below the fold in a scroll container

**🟠 major** · chaos: `off` · playground.html §09

| | |
|---|---|
| **Target** | `[data-qa="scroll-row-40"]` |
| **Steps** | Target row 40 without scrolling; only 8 rows are rendered initially. |
| **Expected** | Scrolls the container to load it, or fails clearly. No heal onto row 8. |
| **Finds** | Virtualised and infinitely-scrolled lists, where 'not in DOM' and 'not loaded yet' look identical. |

### SH-51 — Lazy block injected 1.5 s after a click

**🟠 major** · chaos: `off` · index.html

| | |
|---|---|
| **Target** | `[data-qa="lazy-loaded"]` |
| **Steps** | Click Load more, then target the lazy block. |
| **Expected** | Waits. Also: the newly injected cards are chaos-mutated too, so a later heal must handle fresh DOM. |
| **Finds** | Healers that snapshot the DOM once at step start and never re-read it. |

### SH-52 — Element is animating while being clicked

**⚪ minor** · chaos: `off` · product.html

| | |
|---|---|
| **Target** | `[data-qa="mini-cart"] contents during the slide-in` |
| **Steps** | Add to cart and immediately click inside the drawer as it animates. |
| **Expected** | Waits for a stable bounding box. |
| **Finds** | Click-at-coordinates implementations that land outside a moving element. |

### SH-53 — Toast auto-dismisses after 4 s

**🟠 major** · chaos: `off` · any

| | |
|---|---|
| **Target** | `[data-qa="toast"]` |
| **Steps** | Trigger a toast, do something slow, then assert the toast text. |
| **Expected** | Either asserts in time or fails on absence. Never heals to the alert banner elsewhere on the page. |
| **Finds** | Ephemeral-element assertions, and healers substituting a different 'success-looking' element. |

---

## H · Control-type specific

Selects, uploads, canvas, OTP, sliders. Each has a way to be healed onto the wrong kind of node.

### SH-54 — Native select vs custom listbox confusion

**🔴 blocker** · chaos: `medium` · index.html

| | |
|---|---|
| **Target** | `[data-qa="filter-category"] (native) vs [data-qa="sort-toggle"] (div listbox)` |
| **Steps** | Record selecting a category from the native select. Replay at medium. |
| **Expected** | Heals to the native select. Must not heal onto the custom dropdown, which needs a different interaction model. |
| **Finds** | Healers that match on role/appearance and hand a select-option action to a div — fails, or worse, silently clicks it open and leaves it open. |

### SH-55 — Autocomplete list is rebuilt on every keystroke

**🟠 major** · chaos: `off` · checkout.html step 1

| | |
|---|---|
| **Target** | `[data-qa="city-option-1"]` |
| **Steps** | Type 'Lond', wait for the list, click the first option. |
| **Expected** | Resolves against the current list, not a cached node from an earlier keystroke. |
| **Finds** | Stale option references and healers that re-point at the previous render's node. |

### SH-56 — File input hidden behind a styled button

**🔴 blocker** · chaos: `medium` · checkout.html step 4

| | |
|---|---|
| **Target** | `[data-qa="id-file"] (sr-only) vs [data-qa="id-file-trigger"]` |
| **Steps** | Record setting a file. Replay at medium. |
| **Expected** | Heals to the input[type=file], not to the visible button. Setting files on the button is impossible; clicking it opens an OS dialog no driver can close. |
| **Finds** | Visibility-biased healing. Symptom: the run hangs on a native file dialog until the timeout. |

### SH-57 — Single-file vs multiple-file input

**🟠 major** · chaos: `medium` · playground.html §08

| | |
|---|---|
| **Target** | `[data-qa="up-single"] vs [data-qa="up-multi"]` |
| **Steps** | Record setting two files on the multiple input. Replay at medium. |
| **Expected** | Heals to the input carrying the multiple attribute. |
| **Finds** | Attribute-blind healing between two inputs that are otherwise identical. |

### SH-58 — Drag-and-drop zone has no file input of its own in view

**🟠 major** · chaos: `off` · checkout.html step 4

| | |
|---|---|
| **Target** | `[data-qa="dropzone"] + [data-qa="multi-file"]` |
| **Steps** | Upload by dropping files on the zone, and separately by setting them on the hidden input. |
| **Expected** | Both routes produce the same file list. Document which one your framework records. |
| **Finds** | Recorders that capture the drop gesture but cannot replay it, then heal to something clickable. |

### SH-59 — Six separate OTP inputs

**🟠 major** · chaos: `off` · frames/3ds-frame.html

| | |
|---|---|
| **Target** | `[data-qa="tds-otp-1"] … [data-qa="tds-otp-6"]` |
| **Steps** | Enter 123456 one digit per field. |
| **Expected** | Digits land in order. A heal on any one field must preserve its index. |
| **Finds** | Index-losing heals — the code becomes 132456 and the step fails with a generic 'declined' that looks like a product bug. |

### SH-60 — Range slider set to an exact value

**🟠 major** · chaos: `off` · playground.html §12

| | |
|---|---|
| **Target** | `[data-qa="drag-slider"] → 77` |
| **Steps** | Set it to exactly 77; a badge appears only at 77. |
| **Expected** | Uses keyboard or value-setting, not pixel dragging. Badge [data-qa=drag-slider-hit] becomes visible. |
| **Finds** | Coordinate-based slider handling, which drifts by one or two units and silently passes without the badge. |

### SH-61 — Canvas has no DOM children

**🟠 major** · chaos: `off` · checkout.html step 4

| | |
|---|---|
| **Target** | `[data-qa="signature-pad"]` |
| **Steps** | Draw a signature with mouse events; verify [data-qa=sig-status] reads 'Signed ✓'. |
| **Expected** | Interacts by coordinates relative to the canvas box. Nothing to heal inside it. |
| **Finds** | Whether your tool can act on an element with no inner structure, and whether it tries to heal 'into' the canvas. |

### SH-62 — Checkbox vs switch — same input, different wrapper

**🟠 major** · chaos: `medium` · playground.html §04

| | |
|---|---|
| **Target** | `[data-qa="cb-a"] vs [data-qa="sw-a"]` |
| **Steps** | Record ticking the plain checkbox. Replay at medium. |
| **Expected** | Heals to the checkbox. Both are input[type=checkbox]; only the surrounding markup differs. |
| **Finds** | Wrapper-driven matching that cannot distinguish two structurally identical controls. |

### SH-63 — Indeterminate checkbox state

**⚪ minor** · chaos: `off` · playground.html §04

| | |
|---|---|
| **Target** | `[data-qa="cb-indeterminate"] and [data-qa="sa-all"]` |
| **Steps** | Assert the tri-state of the select-all box after ticking one child. |
| **Expected** | Reads the indeterminate property, not just checked. |
| **Finds** | Assertion models that only know true/false and report a false negative here. |

---

## I · Dialogs, overlays & occlusion

The element is found and still not actionable. Healers that retry on 'not clickable' go looking for a replacement they should not find.

### SH-64 — Custom modal blocks the element underneath

**🔴 blocker** · chaos: `off` · cart.html

| | |
|---|---|
| **Target** | `[data-qa="go-to-checkout"] while the remove-item modal is open` |
| **Steps** | Open the remove-item modal, then target the checkout button behind the backdrop. |
| **Expected** | Reports the element as obscured. Must not heal to a different, unobstructed button. |
| **Finds** | Occlusion handled as a locator problem. Symptom: the test dismisses nothing and clicks something it should not. |

### SH-65 — Native alert blocks all DOM interaction

**🟠 major** · chaos: `off` · playground.html §11

| | |
|---|---|
| **Target** | `[data-qa="dlg-alert"] then any element` |
| **Steps** | Fire window.alert() and then try to act on the page without dismissing it. |
| **Expected** | Driver reports an unexpected-alert condition. No heal attempt — there is no DOM to search. |
| **Finds** | Tools that hang, or that emit a confusing 'element not found' when the real cause is a modal dialog. |

### SH-66 — Confirm dialog on a destructive action

**🟠 major** · chaos: `off` · cart.html

| | |
|---|---|
| **Target** | `[data-qa="cart-clear"]` |
| **Steps** | Click Empty cart; handle the native confirm by dismissing, then by accepting. |
| **Expected** | Both paths work and the cart state matches the choice. |
| **Finds** | Auto-accept defaults that silently approve destructive dialogs — a test that always empties the cart no matter what you intended. |

### SH-67 — Native <dialog> renders in the top layer

**🟠 major** · chaos: `off` · playground.html §11

| | |
|---|---|
| **Target** | `[data-qa="native-dialog-input"]` |
| **Steps** | Open the <dialog> and type into its input. |
| **Expected** | Resolves normally despite being outside the usual stacking context. |
| **Finds** | Visibility heuristics based on z-index or ancestor overflow that mark top-layer content as hidden. |

### SH-68 — Side drawer covers part of the page

**🟠 major** · chaos: `off` · product.html

| | |
|---|---|
| **Target** | `[data-qa="pdp-add-to-cart"] while the mini-cart drawer is open` |
| **Steps** | Add to cart (drawer opens), then target the add button again without closing it. |
| **Expected** | Either scrolls/waits or reports occlusion. No substitution. |
| **Finds** | Partial occlusion, which is harder than full — the element is 60% visible and a naive check passes. |

### SH-69 — Hover-only menu items do not exist until hovered

**⚪ minor** · chaos: `off` · any header

| | |
|---|---|
| **Target** | `[data-qa="menu-audio"]` |
| **Steps** | Target the menu item without hovering the parent first. |
| **Expected** | Fails on visibility, or the framework hovers first. Must not heal to a footer link with the same text. |
| **Finds** | Hover-dependent content treated as a locator break. The footer has similar links, which makes a wrong heal very easy here. |

---

## J · Assertion & verification healing

Healing a read step is different from healing a click. Getting this wrong manufactures false passes.

### SH-70 — Healing an assertion target must not heal the expected value

**🔴 blocker** · chaos: `medium` · confirmation.html

| | |
|---|---|
| **Target** | `[data-qa="confirm-total"]` |
| **Steps** | Record 'total equals $428.92'. Replay with a different cart so the real total differs. |
| **Expected** | The assertion FAILS. The locator may heal; the expected value must never be rewritten to match reality. |
| **Finds** | The worst possible behaviour in this category: a healer that 'fixes' a failing assertion by updating the expectation. Every regression then passes forever. |

### SH-71 — Formatting of the same value changes

**🟠 major** · chaos: `off` · playground.html §14

| | |
|---|---|
| **Target** | `[data-qa="v-price"] → $1,249.99` |
| **Steps** | Assert against '1249.99' without the separator and the symbol. |
| **Expected** | Either a normalising comparison, or a clean failure. Document which. |
| **Finds** | Brittle string assertions, and healers that loosen a comparison until it passes. |

### SH-72 — Element-count assertion inflated by decoys

**🔴 blocker** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `count of elements matching a recorded id or class` |
| **Steps** | Assert 'exactly 5 items' using [data-qa^=v-item-] at heavy, then using a class selector. |
| **Expected** | data-qa counting stays at 5. A class-based count will be wrong because of noise classes and decoys. |
| **Finds** | Count assertions built on unstable selectors — they drift without ever failing loudly. |

### SH-73 — Attribute assertion where the attribute itself was renamed

**🟠 major** · chaos: `medium` · playground.html §14

| | |
|---|---|
| **Target** | `[data-qa="v-attr"] data-flavour="vanilla"` |
| **Steps** | Assert the attribute value at medium. |
| **Expected** | data-flavour is untouched by Chaos, so this must pass. If your tool reports a break, it is re-resolving unnecessarily. |
| **Finds** | Blanket re-resolution of every attribute read. |

### SH-74 — Enabled/disabled state assertion

**🟠 major** · chaos: `off` · checkout.html step 5

| | |
|---|---|
| **Target** | `[data-qa="place-order"]` |
| **Steps** | Assert disabled before ticking terms, enabled after. |
| **Expected** | Both pass. This is the cleanest state gate on the site. |
| **Finds** | State assertions that read the attribute rather than the property, or that pass vacuously when the element is not found. |

### SH-75 — Regex / pattern assertion on generated data

**🟠 major** · chaos: `off` · confirmation.html

| | |
|---|---|
| **Target** | `[data-qa="order-number"] matches NC-\d{4}-\d{6}` |
| **Steps** | Assert the pattern rather than a literal. |
| **Expected** | Passes on every run with a different order number. |
| **Finds** | Recorders that hard-code dynamic values as literals — then a healer 'fixes' the expectation each run (see SH-70). |

---

## K · Cross-run stability & persistence

Determinism, saved heals, over-fitting and cascade failures across a whole suite.

### SH-76 — Same seed twice produces the same heal

**🟠 major** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `a full suite run` |
| **Steps** | Set nc_chaos_seed to a fixed value. Run the suite twice without changing anything. |
| **Expected** | Byte-identical heal decisions and the same resolved data-qa set. |
| **Finds** | Nondeterministic matchers — usually an LLM step with temperature above zero. Makes every other result in this catalog unreproducible. |

### SH-77 — Different seed, same logical outcome

**🟠 major** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `a full suite run` |
| **Steps** | Run the suite under five different seeds. |
| **Expected** | Heal decisions differ in detail but resolve to the same data-qa values every time. Record the heal success rate per seed. |
| **Finds** | Matchers that happen to work for one scramble. Five seeds is the smallest honest sample. |

### SH-78 — Over-fitting — a saved heal that only works under chaos

**🔴 blocker** · chaos: `heavy → off` · any

| | |
|---|---|
| **Target** | `a locator healed at heavy` |
| **Steps** | Let the engine heal and persist a locator at heavy. Then set Chaos to off and replay. |
| **Expected** | The persisted locator still resolves, because it should have converged on a stable signal. |
| **Finds** | Heals that latch onto a chaos artefact — a noise class or an injected wrapper — and break the moment the app returns to normal. |

### SH-79 — Re-heal after the saved locator breaks again

**🟠 major** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `a previously healed locator` |
| **Steps** | Heal and persist at seed A. Press New seed. Replay. |
| **Expected** | Heals again from the saved locator without manual intervention, and does not degrade with each generation. |
| **Finds** | Heal-on-heal drift: each generation anchors on the previous one's artefacts until the locator points nowhere real. |

### SH-80 — One wrong heal cascades through the flow

**🔴 blocker** · chaos: `heavy` · checkout.html

| | |
|---|---|
| **Target** | `the whole 5-step flow` |
| **Steps** | Run the full checkout at heavy. If any single step heals to the wrong element, watch what happens to the following ten steps. |
| **Expected** | The run fails at or near the wrong heal, with the wrong heal named as the root cause. |
| **Finds** | Root-cause reporting. A cascade that blames step 14 for a bad heal at step 3 costs hours of triage per failure. |

### SH-81 — Heal survives an actual product change, not just chaos

**🟠 major** · chaos: `off → medium` · any

| | |
|---|---|
| **Target** | `any` |
| **Steps** | Edit the site's source directly: rename an id, reword a button, add a wrapper. Commit and replay. |
| **Expected** | Same behaviour as under Chaos Mode. Chaos should be a faithful simulation, not a special case. |
| **Finds** | Healers that detect the chaos attributes themselves (data-original-id and friends) and cheat. Strip those attributes and re-run to confirm the result holds. |

---

## L · Performance, cost & reporting

A heal that takes 40 seconds or six model calls is not a heal you can run in CI.

### SH-82 — Time-to-heal budget per step

**🟠 major** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `every healed step` |
| **Steps** | Record wall-clock time for each heal across a full heavy run. |
| **Expected** | Set a budget and hold it — a p95 above a few seconds per heal makes a 200-step suite unusable in CI. |
| **Finds** | Healing that works but costs more than re-recording the test. |

### SH-83 — Model calls and token cost per heal

**🟠 major** · chaos: `heavy` · any

| | |
|---|---|
| **Target** | `every healed step` |
| **Steps** | Count LLM invocations and tokens per heal; compare a cheap heal (SH-02) with an ambiguous one (SH-24). |
| **Expected** | Trivial heals should not reach the model at all. Reserve it for genuine ambiguity. |
| **Finds** | No cheap deterministic tier before the expensive one — the single biggest driver of self-heal running cost. |

### SH-84 — Large DOM performance

**🟠 major** · chaos: `heavy` · playground.html §09 + §10

| | |
|---|---|
| **Target** | `a page with 80 scroll rows and a 18-row table` |
| **Steps** | Scroll to load all 80 rows, set the table to 25 per page, then force a heal. |
| **Expected** | Heal time scales sub-linearly with DOM size. Snapshot size should be bounded. |
| **Finds** | Whole-DOM serialisation per heal. It looks fine on this page and falls over on a real enterprise app. |

### SH-85 — Report names what actually changed

**⚪ minor** · chaos: `medium` · any

| | |
|---|---|
| **Target** | `any heal report` |
| **Steps** | Read the heal entry for a step where the id, name and label all changed. |
| **Expected** | It names the old and new locator, which signals changed, and the confidence. |
| **Finds** | Opaque reports. 'Healed successfully' with no detail means nobody can review whether the heal was right. |

### SH-86 — Low-confidence heals are flagged, not silently applied

**🟠 major** · chaos: `heavy` · index.html

| | |
|---|---|
| **Target** | `[data-qa="add-to-cart-KS-87"] among 12 twins` |
| **Steps** | Force the ambiguous case from SH-24 and inspect how the result is reported. |
| **Expected** | Marked for review with the runner-up candidates listed, rather than applied as a clean pass. |
| **Finds** | Binary pass/fail reporting on a probabilistic decision. Without a review queue, wrong heals accumulate unnoticed. |

### SH-87 — Suite-level heal metrics

**🟠 major** · chaos: `heavy` · all

| | |
|---|---|
| **Target** | `a full run` |
| **Steps** | Aggregate: heals attempted, heals correct (data-qa matches), decoy hits, false positives (heals with Chaos off), mean time to heal. |
| **Expected** | Decoy hits = 0. False positives = 0. Correct-heal rate is the number you actually report. |
| **Finds** | Everything above, rolled into four numbers you can track per release. This is the scorecard — run it per seed and per chaos level. |

---

## Suggested run order

1. **Suite A** — control. Stop and fix anything here before continuing.
2. **B and C** at `light`, then `medium` — establishes which signals your matcher actually uses.
3. **E and F** — shadow and frame boundaries. Many engines quietly do not cross them.
4. **G** — timing. Any heal event in this suite is a defect, not a success.
5. **D** at `heavy` — the ambiguity traps. This is where false passes live.
6. **H, I, J** — control types, overlays, assertions.
7. **K** across five seeds — stability and over-fitting.
8. **L** — collect the four numbers below per release.

## The scorecard

| Metric | Target | Why |
|---|---|---|
| Correct-heal rate | as high as possible | heals whose `data-qa` matches the recorded element |
| **Decoy hits** | **0** | any heal onto `[data-chaos-decoy]` is a wrong-element bug |
| **False positives** | **0** | heal events during a run with Chaos `off` |
| p95 time to heal | your CI budget | a heal slower than re-recording is not a feature |

Track all four per chaos level and per seed. A correct-heal rate means nothing without the decoy and false-positive columns beside it.
