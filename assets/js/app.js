/* ==========================================================================
   NovaCart — core runtime
   - Chaos Engine (locator instability for self-heal testing)
   - Cart store (localStorage)
   - Header / footer injection
   - Toasts, modals, helpers
   --------------------------------------------------------------------------
   CONTRACT FOR TEST AUTHORS
   -------------------------
   Every interactive element carries a STABLE  data-qa="..."  attribute.
   `data-qa` is NEVER modified by the Chaos Engine — it is the ground truth.
   Everything else (id, class, name, data-testid, visible text, DOM position)
   may be rewritten on every page load when Chaos Mode is enabled.
   All internal application code queries by [data-qa] only.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------ utilities */
  const $  = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const qa  = (name, root) => (root || document).querySelector('[data-qa="' + name + '"]');
  const qaAll = (name, root) => Array.from((root || document).querySelectorAll('[data-qa="' + name + '"]'));

  /* Resolve form controls by the name they were AUTHORED with, whether or not
     Chaos Mode has since rewritten the live `name` attribute. Application code
     uses these instead of raw [name="…"] selectors. */
  const byName = (n, root) => {
    const r = root || document;
    return $$('[name="' + n + '"]', r).concat($$('[data-original-name="' + n + '"]', r));
  };
  const checkedByName = (n, root) =>
    byName(n, root).filter((el) => el.checked)[0] || null;

  const money = (n) => "$" + Number(n).toFixed(2);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  /* seeded PRNG so a given seed reproduces the exact same chaos */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* =========================================================== CHAOS ENGINE */
  const CHAOS_KEY  = "nc_chaos_level";
  const CHAOS_SEED = "nc_chaos_seed";

  const SYNONYMS = {
    "Add to cart":        ["Add to bag", "Add to basket", "Put in cart"],
    "Proceed to checkout":["Checkout now", "Continue to checkout", "Go to checkout"],
    "Continue":           ["Next", "Next step", "Proceed"],
    "Back":               ["Previous", "Go back", "Back a step"],
    "Place order":        ["Confirm order", "Complete purchase", "Submit order"],
    "Apply":              ["Apply code", "Redeem", "Use code"],
    "Sign in":            ["Log in", "Login", "Enter account"],
    "Save":               ["Save changes", "Update", "Confirm"],
    "Upload":             ["Choose files", "Attach", "Browse files"],
    "Submit":             ["Send", "Confirm", "Submit form"],
    "Search":             ["Find", "Go", "Search items"],
    "Subscribe":          ["Sign me up", "Join list", "Notify me"]
  };

  const NOISE_WORDS = ["ui", "x", "sc", "el", "wrap", "box", "node", "mod", "blk", "itm"];

  const Chaos = {
    level: localStorage.getItem(CHAOS_KEY) || "off",
    seed:  Number(localStorage.getItem(CHAOS_SEED) || 0) || 48271,
    rnd:   null,
    mutations: 0,
    renames: {},     /* oldId -> newId, used to keep ARIA/label wiring intact */
    nameMap: {},     /* oldName -> newName, consistent so radio groups survive */

    isOn() { return this.level !== "off"; },
    rank() { return { off: 0, light: 1, medium: 2, heavy: 3 }[this.level] || 0; },

    setLevel(lv) {
      localStorage.setItem(CHAOS_KEY, lv);
      location.reload();
    },
    reseed() {
      localStorage.setItem(CHAOS_SEED, String(Math.floor(Math.random() * 1e6) + 1));
      location.reload();
    },

    token(len) {
      const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
      let out = "";
      for (let i = 0; i < (len || 7); i++) out += chars[Math.floor(this.rnd() * chars.length)];
      return out;
    },
    pick(arr) { return arr[Math.floor(this.rnd() * arr.length)]; },

    /* Main entry. Safe to call again on any subtree that was rendered later
       (product grids, cart rows, …) — the PRNG keeps advancing so a given
       seed still reproduces the same end state for the same page. */
    apply(root) {
      if (!this.isOn()) return;
      if (!this.rnd) this.rnd = mulberry32(this.seed);
      const scope = root || document.body;
      const level = this.rank();
      /* include the scope element itself, not only its descendants */
      const within = (sel) => {
        const out = $$(sel, scope);
        if (scope.matches && scope.matches(sel)) out.unshift(scope);
        return out;
      };
      const targets = within("[data-qa]");

      targets.forEach((el) => {
        /* opt-out hatch for structural nodes that must stay put */
        if (el.hasAttribute("data-chaos-skip")) return;
        /* never mutate the same node twice */
        if (el.hasAttribute("data-chaos-done")) return;
        el.setAttribute("data-chaos-done", "1");

        /* ---- L1: identifiers ------------------------------------------ */
        if (el.id) {
          const oldId = el.id;
          el.setAttribute("data-original-id", oldId);
          el.id = "ui-" + this.token(6) + "-" + Math.floor(this.rnd() * 900 + 100);
          this.renames[oldId] = el.id;
          this.mutations++;
        }
        if (el.className && typeof el.className === "string") {
          const cls = el.className.split(/\s+/).filter(Boolean);
          /* keep styling classes, append noise + shuffle order */
          cls.push("js-" + this.pick(NOISE_WORDS) + "-" + this.token(4));
          for (let i = cls.length - 1; i > 0; i--) {
            const j = Math.floor(this.rnd() * (i + 1));
            [cls[i], cls[j]] = [cls[j], cls[i]];
          }
          el.className = cls.join(" ");
          this.mutations++;
        }

        /* ---- L2: names, test ids, text, placeholders ------------------- */
        if (level >= 2) {
          if (el.hasAttribute("data-testid")) {
            el.setAttribute("data-was-testid", el.getAttribute("data-testid"));
            el.removeAttribute("data-testid");
            this.mutations++;
          }
          if (el.name && !el.hasAttribute("data-chaos-keep-name")) {
            const oldName = el.name;
            el.setAttribute("data-original-name", oldName);
            /* one new name per old name, so radio groups stay grouped */
            if (!this.nameMap[oldName]) this.nameMap[oldName] = "f_" + this.token(5);
            el.name = this.nameMap[oldName];
            this.mutations++;
          }
          if (el.placeholder) {
            el.placeholder = el.placeholder.replace(/\.\.\.$/, "") + " …";
          }
          const txt = (el.textContent || "").trim();
          if (el.children.length === 0 && SYNONYMS[txt]) {
            el.textContent = this.pick(SYNONYMS[txt]);
            el.setAttribute("data-original-text", txt);
            this.mutations++;
          }
          if (el.hasAttribute("aria-label") && SYNONYMS[el.getAttribute("aria-label")]) {
            el.setAttribute("aria-label", this.pick(SYNONYMS[el.getAttribute("aria-label")]));
          }
        }

        /* ---- L3: structure — wrappers, decoys -------------------------- */
        if (level >= 3) {
          if (el.hasAttribute("data-chaos-wrap") && el.parentNode) {
            const w = document.createElement("div");
            w.className = "c-" + this.token(5);
            w.setAttribute("data-chaos-wrapper", "1");
            el.parentNode.insertBefore(w, el);
            w.appendChild(el);
            this.mutations++;
          }
          /* decoy: an invisible element that steals the ORIGINAL id */
          const orig = el.getAttribute("data-original-id");
          if (orig && this.rnd() > 0.45) {
            const decoy = document.createElement("span");
            decoy.id = orig;
            decoy.setAttribute("aria-hidden", "true");
            decoy.setAttribute("data-chaos-decoy", "1");
            decoy.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);";
            document.body.appendChild(decoy);
            this.mutations++;
          }
        }
      });

      /* ---- L3: sibling reordering in opted-in containers ---------------- */
      if (level >= 3) {
        within("[data-chaos-shuffle]").forEach((box) => {
          if (box.hasAttribute("data-shuffled") || box.children.length < 2) return;
          box.setAttribute("data-shuffled", "1");
          const kids = Array.from(box.children);
          for (let i = kids.length - 1; i > 0; i--) {
            const j = Math.floor(this.rnd() * (i + 1));
            box.insertBefore(kids[i], kids[j]);
          }
          this.mutations++;
        });
      }

      /* Keep references pointing at the renamed ids. The page stays valid and
         accessible; only the id itself (and the locators built on it) breaks. */
      this.fixRefs();

      document.documentElement.setAttribute("data-chaos", this.level);
      document.documentElement.setAttribute("data-chaos-seed", String(this.seed));
      this.refreshCount();
    },

    REF_ATTRS: ["for", "aria-controls", "aria-labelledby", "aria-describedby",
                "aria-owns", "aria-activedescendant", "list", "form", "headers"],

    fixRefs() {
      const map = this.renames;
      if (!Object.keys(map).length) return;
      this.REF_ATTRS.forEach((attr) => {
        $$("[" + attr + "]").forEach((el) => {
          const next = el.getAttribute(attr).split(/\s+/)
            .map((t) => map[t] || t).join(" ");
          if (next !== el.getAttribute(attr)) el.setAttribute(attr, next);
        });
      });
      $$('a[href^="#"]').forEach((a) => {
        const t = a.getAttribute("href").slice(1);
        if (t && map[t]) a.setAttribute("href", "#" + map[t]);
      });
    },

    refreshCount() {
      const c = qa("chaos-count");
      if (c) c.textContent = String(this.mutations);
    },

    bar() {
      const lv = this.level;
      return `
      <div class="chaos-bar" data-chaos-skip>
        <div class="wrap">
          <strong>🧪 Chaos Mode</strong>
          <span class="chaos-blurb">Rewrites ids, classes and labels on every load.</span>
          <label class="switch" title="Toggle chaos">
            <input type="checkbox" id="chaosToggle" data-qa="chaos-toggle" data-chaos-skip ${lv !== "off" ? "checked" : ""}>
            <span class="track"></span>
            <span>${lv === "off" ? "OFF" : '<span class="chaos-on-flag">ON</span>'}</span>
          </label>
          <label style="display:flex;align-items:center;gap:7px">
            Level
            <select id="chaosLevel" data-qa="chaos-level" data-chaos-skip>
              <option value="light"  ${lv === "light"  ? "selected" : ""}>light — ids + classes</option>
              <option value="medium" ${lv === "medium" ? "selected" : ""}>medium — + names, testids, text</option>
              <option value="heavy"  ${lv === "heavy"  ? "selected" : ""}>heavy — + wrappers, decoys, reorder</option>
            </select>
          </label>
          <span>seed <span class="seed" data-qa="chaos-seed">${this.seed}</span></span>
          <button class="btn-xs" data-qa="chaos-reseed" data-chaos-skip>New seed</button>
          <span class="chaos-muts" style="margin-left:auto;color:#8fe3cf">
            mutations this load: <b data-qa="chaos-count">0</b>
          </span>
        </div>
      </div>`;
    },

    wire() {
      const t = qa("chaos-toggle");
      const l = qa("chaos-level");
      const r = qa("chaos-reseed");
      if (t) t.addEventListener("change", () => this.setLevel(t.checked ? (l ? l.value : "medium") : "off"));
      if (l) l.addEventListener("change", () => this.setLevel(l.value));
      if (r) r.addEventListener("click", () => this.reseed());
      const c = qa("chaos-count");
      if (c) c.textContent = String(this.mutations);
    }
  };

  /* ================================================================= CART */
  const CART_KEY = "nc_cart";
  const Cart = {
    read() {
      try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
      catch (e) { return []; }
    },
    write(items) {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
      Cart.paintBadge();
      document.dispatchEvent(new CustomEvent("cart:change", { detail: items }));
    },
    add(sku, qtyN) {
      const items = Cart.read();
      const found = items.find((i) => i.sku === sku);
      if (found) found.qty += (qtyN || 1);
      else items.push({ sku: sku, qty: qtyN || 1 });
      Cart.write(items);
    },
    setQty(sku, n) {
      const items = Cart.read();
      const f = items.find((i) => i.sku === sku);
      if (!f) return;
      f.qty = Math.max(1, Math.min(99, n));
      Cart.write(items);
    },
    remove(sku) { Cart.write(Cart.read().filter((i) => i.sku !== sku)); },
    clear() { Cart.write([]); },
    count() { return Cart.read().reduce((a, i) => a + i.qty, 0); },
    lines() {
      return Cart.read().map((i) => {
        const p = window.CATALOG.find((x) => x.sku === i.sku);
        return p ? { ...p, qty: i.qty, lineTotal: p.price * i.qty } : null;
      }).filter(Boolean);
    },
    subtotal() { return Cart.lines().reduce((a, l) => a + l.lineTotal, 0); },
    paintBadge() {
      qaAll("cart-count").forEach((n) => { n.textContent = String(Cart.count()); });
    }
  };

  /* ================================================================ COUPONS */
  const COUPONS = {
    "SAVE10":   { type: "pct",  value: 10, label: "10% off order" },
    "NOVA25":   { type: "pct",  value: 25, label: "25% off order" },
    "FLAT15":   { type: "flat", value: 15, label: "$15 off order" },
    "FREESHIP": { type: "ship", value: 0,  label: "Free express shipping" }
  };

  /* ================================================================ TOASTS */
  function toastHost() {
    let h = $(".toast-host");
    if (!h) {
      h = document.createElement("div");
      h.className = "toast-host";
      h.setAttribute("data-qa", "toast-host");
      h.setAttribute("data-chaos-skip", "");
      h.setAttribute("role", "status");
      h.setAttribute("aria-live", "polite");
      document.body.appendChild(h);
    }
    return h;
  }
  function toast(msg, kind, ms) {
    const el = document.createElement("div");
    el.className = "toast " + (kind || "");
    el.setAttribute("data-qa", "toast");
    el.setAttribute("data-chaos-skip", "");
    el.innerHTML = '<span>' + (kind === "ok" ? "✓" : kind === "err" ? "✕" : "●") + "</span><span>" + esc(msg) + "</span>";
    toastHost().appendChild(el);
    setTimeout(() => el.remove(), ms || 4000);
    return el;
  }

  /* ================================================================= MODAL */
  function modal(opts) {
    const o = Object.assign({ title: "", body: "", ok: "Confirm", cancel: "Cancel", danger: false }, opts);
    const back = document.createElement("div");
    back.className = "modal-backdrop";
    back.setAttribute("data-qa", "modal-backdrop");
    back.setAttribute("data-chaos-skip", "");
    back.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" data-qa="modal" data-chaos-skip>
        <h3 data-qa="modal-title" data-chaos-skip>${esc(o.title)}</h3>
        <div class="muted" data-qa="modal-body" data-chaos-skip>${o.body}</div>
        <div class="row row-end" style="margin-top:22px">
          <button class="btn btn-ghost" data-qa="modal-cancel" data-chaos-skip>${esc(o.cancel)}</button>
          <button class="btn ${o.danger ? "btn-danger" : ""}" data-qa="modal-ok" data-chaos-skip>${esc(o.ok)}</button>
        </div>
      </div>`;
    document.body.appendChild(back);
    return new Promise((resolve) => {
      qa("modal-ok", back).addEventListener("click", () => { back.remove(); resolve(true); });
      qa("modal-cancel", back).addEventListener("click", () => { back.remove(); resolve(false); });
      back.addEventListener("click", (e) => { if (e.target === back) { back.remove(); resolve(false); } });
    });
  }

  /* ================================================== HEADER / FOOTER CHROME */
  const NAV = [
    { href: "index.html",        label: "Shop",        key: "index" },
    { href: "product.html",      label: "Product",     key: "product" },
    { href: "cart.html",         label: "Cart",        key: "cart" },
    { href: "checkout.html",     label: "Checkout",    key: "checkout" },
    { href: "playground.html",   label: "Playground",  key: "playground" },
    { href: "scenarios.html",    label: "Scenarios",   key: "scenarios" },
    { href: "login.html",        label: "Account",     key: "login" }
  ];

  function headerHTML(active, base) {
    const b = base || "";
    const user = Auth.current();
    return `
    <div class="topbar" data-chaos-skip>
      <div class="wrap">
        <span>⚡ Free express shipping over $120 — automation-friendly demo storefront</span>
        <span class="row" style="gap:16px">
          <a href="${b}playground.html" data-qa="topbar-playground">Element playground</a>
          <a href="${b}scenarios.html" data-qa="topbar-scenarios">Test scenarios</a>
          <a href="${b}login.html" data-qa="topbar-account">${user ? esc(user.name) : "Sign in"}</a>
        </span>
      </div>
    </div>
    ${Chaos.bar()}
    <header class="site-header" data-chaos-skip>
      <div class="wrap">
        <a class="brand" href="${b}index.html" data-qa="brand-home">
          <span class="brand-mark">N</span> NovaCart <span class="brand-tag">QA Lab</span>
        </a>
        <nav class="nav" aria-label="Main">
          <div class="has-menu" data-qa="nav-menu-shop">
            <a href="${b}index.html" class="${active === "index" ? "active" : ""}" data-qa="nav-shop">Shop ▾</a>
            <div class="menu-panel" data-qa="menu-shop-panel">
              <a href="${b}index.html#cat-audio"     data-qa="menu-audio">Audio<span class="mi-sub">Headphones, speakers, mics</span></a>
              <a href="${b}index.html#cat-wearables" data-qa="menu-wearables">Wearables<span class="mi-sub">Watches and trackers</span></a>
              <a href="${b}index.html#cat-desk"      data-qa="menu-desk">Desk<span class="mi-sub">Keyboards, lamps, stands</span></a>
              <a href="${b}index.html#cat-power"     data-qa="menu-power">Power<span class="mi-sub">Chargers and batteries</span></a>
            </div>
          </div>
          ${NAV.slice(1, 6).map((n) => `<a href="${b}${n.href}" class="${active === n.key ? "active" : ""}" data-qa="nav-${n.key}">${n.label}</a>`).join("")}
        </nav>
        <div class="header-actions">
          <input class="input" type="search" placeholder="Search products…" aria-label="Search products"
                 style="width:200px" id="globalSearch" name="q" data-testid="global-search"
                 data-qa="global-search" data-chaos-wrap>
          <a class="cart-pill" href="${b}cart.html" data-qa="cart-link">
            🛒 Cart <span class="cart-count" data-qa="cart-count">0</span>
          </a>
        </div>
      </div>
    </header>`;
  }

  function footerHTML(base) {
    const b = base || "";
    return `
    <footer class="site-footer" data-chaos-skip>
      <div class="wrap">
        <div class="footer-grid">
          <div>
            <div class="brand" style="color:#fff;margin-bottom:10px">
              <span class="brand-mark">N</span> NovaCart
            </div>
            <p style="max-width:34ch">A deliberately tricky storefront for testing UI automation:
               shadow DOM, nested iframes, dynamic locators, uploads and multi-step forms.</p>
            <div class="row" style="gap:8px;margin-top:6px">
              <span class="badge" style="background:#1e2742;border-color:#2b3657;color:#aab2cc">v1.0.0</span>
              <span class="badge" style="background:#1e2742;border-color:#2b3657;color:#aab2cc">static</span>
            </div>
          </div>
          <div>
            <h4>Shop</h4>
            <a href="${b}index.html"   data-qa="foot-shop">All products</a>
            <a href="${b}product.html" data-qa="foot-product">Product detail</a>
            <a href="${b}cart.html"    data-qa="foot-cart">Cart</a>
            <a href="${b}checkout.html" data-qa="foot-checkout">Checkout</a>
          </div>
          <div>
            <h4>Testing</h4>
            <a href="${b}playground.html" data-qa="foot-playground">Element playground</a>
            <a href="${b}scenarios.html" data-qa="foot-scenarios">Self-heal scenarios</a>
            <a href="${b}frames/payment-frame.html" target="_blank" rel="noopener" data-qa="foot-frame">Payment frame (direct)</a>
            <a href="${b}confirmation.html" data-qa="foot-confirm">Confirmation page</a>
            <a href="${b}login.html" data-qa="foot-login">Sign in</a>
          </div>
          <div>
            <h4>Reference</h4>
            <a href="${b}playground.html#locators" data-qa="foot-locators">Locator guide</a>
            <a href="${b}playground.html#chaos"    data-qa="foot-chaos">Chaos mode</a>
            <a href="#" target="_blank" rel="noopener" data-qa="foot-newtab">Opens new tab ↗</a>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© <span data-qa="foot-year"></span> NovaCart QA Lab — demo data only, no real orders.</span>
          <span class="mono" data-qa="foot-build">build <span data-qa="build-id"></span></span>
        </div>
      </div>
    </footer>`;
  }

  /* ================================================================== AUTH */
  const Auth = {
    USERS: [{ email: "qa@novacart.test", password: "Test@1234", name: "Alex Rivera" }],
    current() {
      try { return JSON.parse(sessionStorage.getItem("nc_user")); } catch (e) { return null; }
    },
    login(email, password) {
      const u = Auth.USERS.find((x) => x.email.toLowerCase() === String(email).toLowerCase() && x.password === password);
      if (u) { sessionStorage.setItem("nc_user", JSON.stringify({ email: u.email, name: u.name })); return true; }
      return false;
    },
    logout() { sessionStorage.removeItem("nc_user"); }
  };

  /* ================================================================ BOOTSTRAP */
  function mountChrome() {
    const base = document.documentElement.getAttribute("data-base") || "";
    const active = document.documentElement.getAttribute("data-page") || "";
    const h = document.getElementById("site-header");
    const f = document.getElementById("site-footer");
    if (h) h.outerHTML = headerHTML(active, base);
    if (f) f.outerHTML = footerHTML(base);

    const y = qa("foot-year"); if (y) y.textContent = String(new Date().getFullYear());
    const bid = qa("build-id");
    if (bid) bid.textContent = (Date.now() % 100000).toString(36).toUpperCase();
  }

  function boot() {
    mountChrome();
    Chaos.apply(document.body);     // mutate AFTER chrome exists
    Chaos.wire();
    Cart.paintBadge();

    /* global search → toast (gives a verify target) */
    const gs = qa("global-search");
    if (gs) {
      gs.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && gs.value.trim()) {
          toast('Searched for "' + gs.value.trim() + '" — 0 live results (demo)', "", 3500);
        }
      });
    }

    document.dispatchEvent(new CustomEvent("nc:ready"));
  }

  /* ======================================================= PUBLIC NAMESPACE */
  window.NC = {
    $, $$, qa, qaAll, byName, checkedByName, money, sleep, esc,
    Chaos, Cart, Auth, COUPONS, toast, modal, boot, mulberry32,
    /* call after rendering dynamic markup so chaos covers it too */
    chaosify: (el) => Chaos.apply(el || document.body)
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
