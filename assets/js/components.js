/* ==========================================================================
   NovaCart — Web Components (Shadow DOM targets)
   --------------------------------------------------------------------------
   <nc-qty>            open shadow root · stepper with -, input, +
   <nc-secure-field>   open shadow root · label + password input + reveal toggle
   <nc-review-widget>  open shadow root · star rating + textarea + submit
   <nc-address-card>   open shadow root that CONTAINS <nc-secure-field>
                       → nested shadow DOM (shadow inside shadow)
   <nc-slot-card>      open shadow root with <slot> → light DOM projection
   <nc-locked-box>     CLOSED shadow root · deliberately unreachable from JS
   ==========================================================================
   Every component mirrors its value onto the HOST element:
     - host attribute  value="..."      (reflected, readable without piercing)
     - host property   .value
     - fires           "nc-change"  (composed: true, bubbles: true)
   ========================================================================== */
(function () {
  "use strict";

  const SHARED = `
    :host { display: block; font-family: "Inter", -apple-system, BlinkMacSystemFont,
            "Segoe UI", Roboto, Arial, sans-serif; color: #16192b; }
    * { box-sizing: border-box; }
    .lbl { display:block; font-size:13px; font-weight:600; margin-bottom:6px; }
    .fld { width:100%; padding:10px 12px; border:1px solid #ccd3e3; border-radius:12px;
           font-size:14.5px; font-family:inherit; background:#fff; }
    .fld:focus { outline:none; border-color:#6d5bff; box-shadow:0 0 0 3.5px rgba(109,91,255,.16); }
    .btn { padding:9px 16px; border-radius:12px; border:0; background:#6d5bff; color:#fff;
           font-weight:600; font-size:14px; cursor:pointer; font-family:inherit; }
    .btn:hover { background:#5847e6; }
    .btn.ghost { background:#fff; color:#16192b; border:1px solid #ccd3e3; }
    .hint { font-size:12px; color:#878ea6; margin-top:5px; }
    .tag  { display:inline-block; font-size:10.5px; font-weight:700; letter-spacing:.08em;
            text-transform:uppercase; color:#5847e6; background:#eeecff; padding:2px 7px;
            border-radius:999px; }
  `;

  function emit(host, value) {
    host.setAttribute("value", value);
    host.dispatchEvent(new CustomEvent("nc-change", {
      detail: { value: value }, bubbles: true, composed: true
    }));
  }

  /* ------------------------------------------------------------- <nc-qty> */
  class NcQty extends HTMLElement {
    static get observedAttributes() { return ["value", "min", "max"]; }
    constructor() {
      super();
      this._root = this.attachShadow({ mode: "open" });
      this._root.innerHTML = `
        <style>
          ${SHARED}
          .wrap { display:inline-flex; align-items:center; border:1px solid #ccd3e3;
                  border-radius:10px; overflow:hidden; background:#fff; }
          button { width:38px; height:40px; border:0; background:transparent; cursor:pointer;
                   font-size:18px; color:#555c75; line-height:1; font-family:inherit; }
          button:hover:not(:disabled) { background:#f2f4fa; color:#5847e6; }
          button:disabled { opacity:.35; cursor:not-allowed; }
          input { width:56px; height:40px; border:0; border-left:1px solid #e3e7f0;
                  border-right:1px solid #e3e7f0; text-align:center; font-weight:600;
                  font-size:15px; font-family:inherit; }
          input:focus { outline:none; background:#eeecff; }
        </style>
        <div class="wrap" part="wrap">
          <button type="button" data-qa="qty-minus" aria-label="Decrease quantity">−</button>
          <input type="number" data-qa="qty-input" aria-label="Quantity" value="1" min="1" max="99">
          <button type="button" data-qa="qty-plus" aria-label="Increase quantity">+</button>
        </div>`;
      this._in    = this._root.querySelector('[data-qa="qty-input"]');
      this._minus = this._root.querySelector('[data-qa="qty-minus"]');
      this._plus  = this._root.querySelector('[data-qa="qty-plus"]');
    }
    connectedCallback() {
      this._min = Number(this.getAttribute("min") || 1);
      this._max = Number(this.getAttribute("max") || 99);
      this._in.min = this._min; this._in.max = this._max;
      this._set(Number(this.getAttribute("value") || 1), true);
      this._minus.addEventListener("click", () => this._set(this.value - 1));
      this._plus .addEventListener("click", () => this._set(this.value + 1));
      this._in.addEventListener("input",  () => this._set(Number(this._in.value)));
      this._in.addEventListener("change", () => this._set(Number(this._in.value)));
    }
    _set(n, silent) {
      if (isNaN(n)) n = this._min;
      n = Math.max(this._min, Math.min(this._max, n));
      this._value = n;
      this._in.value = String(n);
      this._minus.disabled = n <= this._min;
      this._plus.disabled  = n >= this._max;
      if (!silent) emit(this, n); else this.setAttribute("value", n);
    }
    get value() { return this._value || Number(this.getAttribute("value") || 1); }
    set value(v) { this._set(Number(v)); }
  }

  /* --------------------------------------------------- <nc-secure-field> */
  class NcSecureField extends HTMLElement {
    constructor() {
      super();
      this._root = this.attachShadow({ mode: "open" });
    }
    connectedCallback() {
      const label = this.getAttribute("label") || "Password";
      const ph    = this.getAttribute("placeholder") || "Enter value";
      const name  = this.getAttribute("field") || "secure";
      this._root.innerHTML = `
        <style>
          ${SHARED}
          .row { display:flex; gap:8px; }
          .row .fld { flex:1; }
          .eye { width:44px; border:1px solid #ccd3e3; border-radius:12px; background:#fff;
                 cursor:pointer; font-size:15px; }
          .eye:hover { background:#f2f4fa; }
          .err { color:#e5484d; font-size:12.5px; font-weight:600; margin-top:5px; display:none; }
          :host([invalid]) .fld { border-color:#e5484d; }
          :host([invalid]) .err { display:block; }
        </style>
        <label class="lbl" data-qa="secure-label">${label} <span class="tag">shadow</span></label>
        <div class="row">
          <input class="fld" type="password" data-qa="secure-input" name="${name}"
                 placeholder="${ph}" autocomplete="off">
          <button type="button" class="eye" data-qa="secure-reveal" aria-label="Show value">👁</button>
        </div>
        <div class="err" data-qa="secure-error">This field is required</div>
        <div class="hint" data-qa="secure-hint">Lives inside an open shadow root.</div>`;
      this._in = this._root.querySelector('[data-qa="secure-input"]');
      this._root.querySelector('[data-qa="secure-reveal"]').addEventListener("click", () => {
        this._in.type = this._in.type === "password" ? "text" : "password";
      });
      this._in.addEventListener("input", () => {
        this.removeAttribute("invalid");
        emit(this, this._in.value);
      });
    }
    get value() { return this._in ? this._in.value : ""; }
    set value(v) { if (this._in) { this._in.value = v; emit(this, v); } }
    markInvalid(msg) {
      this.setAttribute("invalid", "");
      if (msg) this._root.querySelector('[data-qa="secure-error"]').textContent = msg;
    }
  }

  /* --------------------------------------------------- <nc-review-widget> */
  class NcReviewWidget extends HTMLElement {
    constructor() { super(); this._root = this.attachShadow({ mode: "open" }); this._stars = 0; }
    connectedCallback() {
      this._root.innerHTML = `
        <style>
          ${SHARED}
          .card { border:1px solid #e3e7f0; border-radius:18px; padding:20px; background:#fff; }
          h4 { margin:0 0 4px; font-size:16px; }
          .stars { display:flex; gap:4px; margin:10px 0 14px; }
          .stars button { background:none; border:0; font-size:26px; cursor:pointer;
                          color:#ccd3e3; padding:0 2px; line-height:1; }
          .stars button.on { color:#ff9f1c; }
          textarea { min-height:86px; resize:vertical; }
          .foot { display:flex; justify-content:space-between; align-items:center;
                  gap:12px; margin-top:14px; }
          .ok { display:none; color:#00765f; font-weight:600; font-size:13.5px; }
          :host([submitted]) .ok { display:block; }
          :host([submitted]) .btn { opacity:.5; pointer-events:none; }
        </style>
        <div class="card">
          <h4 data-qa="rw-title">Write a review <span class="tag">shadow dom</span></h4>
          <div class="hint" data-qa="rw-sub">Rating, text and submit all live inside this component's shadow root.</div>
          <div class="stars" data-qa="rw-stars" role="radiogroup" aria-label="Star rating">
            ${[1,2,3,4,5].map((i) => `<button type="button" data-qa="rw-star-${i}" data-star="${i}" aria-label="${i} star${i>1?"s":""}">★</button>`).join("")}
          </div>
          <label class="lbl" for="rvTitle">Headline</label>
          <input id="rvTitle" class="fld" data-qa="rw-headline" placeholder="Sum it up in a line">
          <div style="height:12px"></div>
          <label class="lbl" for="rvBody">Your review</label>
          <textarea id="rvBody" class="fld" data-qa="rw-body" placeholder="What did you think?"></textarea>
          <div class="foot">
            <span class="ok" data-qa="rw-success">✓ Review submitted — thank you!</span>
            <button type="button" class="btn" data-qa="rw-submit">Submit review</button>
          </div>
        </div>`;
      const starBtns = Array.from(this._root.querySelectorAll("[data-star]"));
      starBtns.forEach((b) => b.addEventListener("click", () => {
        this._stars = Number(b.dataset.star);
        starBtns.forEach((x) => x.classList.toggle("on", Number(x.dataset.star) <= this._stars));
        emit(this, this._stars);
      }));
      this._root.querySelector('[data-qa="rw-submit"]').addEventListener("click", () => {
        const head = this._root.querySelector('[data-qa="rw-headline"]').value.trim();
        if (!this._stars || !head) {
          this.dispatchEvent(new CustomEvent("nc-invalid", {
            detail: { reason: "stars and headline required" }, bubbles: true, composed: true }));
          return;
        }
        this.setAttribute("submitted", "");
        this.dispatchEvent(new CustomEvent("nc-submit", {
          detail: { stars: this._stars, headline: head,
                    body: this._root.querySelector('[data-qa="rw-body"]').value },
          bubbles: true, composed: true }));
      });
    }
  }

  /* --------------------------------------------------- <nc-address-card> */
  /* Nested shadow DOM: this component's shadow root contains another custom
     element which has a shadow root of its own. Two pierces to reach the
     inner input. */
  class NcAddressCard extends HTMLElement {
    constructor() { super(); this._root = this.attachShadow({ mode: "open" }); }
    connectedCallback() {
      this._root.innerHTML = `
        <style>
          ${SHARED}
          .card { border:1px solid #e3e7f0; border-radius:18px; padding:20px; background:#fff; }
          h4 { margin:0 0 2px; font-size:15.5px; }
          .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:14px; }
          @media (max-width:620px){ .grid{ grid-template-columns:1fr; } }
          .full { grid-column:1 / -1; }
        </style>
        <div class="card">
          <h4 data-qa="ac-title">Saved address <span class="tag">shadow · level 1</span></h4>
          <div class="hint" data-qa="ac-sub">The PIN field below is a second component with its own shadow root.</div>
          <div class="grid">
            <div class="full">
              <label class="lbl">Nickname</label>
              <input class="fld" data-qa="ac-nickname" placeholder="Home, Office…">
            </div>
            <div>
              <label class="lbl">Street</label>
              <input class="fld" data-qa="ac-street" placeholder="14 Harbour Way">
            </div>
            <div>
              <label class="lbl">Postcode</label>
              <input class="fld" data-qa="ac-postcode" placeholder="EC2A 4NE">
            </div>
            <div class="full">
              <nc-secure-field data-qa="ac-inner-secure"
                               label="Delivery PIN" field="deliveryPin"
                               placeholder="4-digit door code"></nc-secure-field>
            </div>
            <div class="full">
              <button type="button" class="btn" data-qa="ac-save">Save address</button>
            </div>
          </div>
        </div>`;
      this._root.querySelector('[data-qa="ac-save"]').addEventListener("click", () => {
        const inner = this._root.querySelector('[data-qa="ac-inner-secure"]');
        this.dispatchEvent(new CustomEvent("nc-submit", {
          detail: {
            nickname: this._root.querySelector('[data-qa="ac-nickname"]').value,
            street:   this._root.querySelector('[data-qa="ac-street"]').value,
            postcode: this._root.querySelector('[data-qa="ac-postcode"]').value,
            pin:      inner ? inner.value : ""
          }, bubbles: true, composed: true }));
      });
    }
  }

  /* ------------------------------------------------------ <nc-slot-card> */
  class NcSlotCard extends HTMLElement {
    constructor() { super(); this._root = this.attachShadow({ mode: "open" }); }
    connectedCallback() {
      this._root.innerHTML = `
        <style>
          ${SHARED}
          .card { border:1px solid #e3e7f0; border-radius:18px; overflow:hidden; background:#fff; }
          header { padding:12px 18px; background:#f2f4fa; border-bottom:1px solid #e3e7f0;
                   font-weight:650; font-size:14px; display:flex; justify-content:space-between; }
          .body { padding:18px; }
        </style>
        <div class="card">
          <header data-qa="sc-header">
            <span>${this.getAttribute("heading") || "Projected content"}</span>
            <span class="tag">slot</span>
          </header>
          <div class="body"><slot></slot></div>
        </div>`;
    }
  }

  /* ----------------------------------------------------- <nc-locked-box> */
  /* CLOSED shadow root. element.shadowRoot === null from the page.
     Most drivers cannot pierce this — included on purpose so you can prove
     your framework reports a clean, explicit failure instead of hanging. */
  class NcLockedBox extends HTMLElement {
    constructor() {
      super();
      const r = this.attachShadow({ mode: "closed" });
      r.innerHTML = `
        <style>
          ${SHARED}
          .card { border:1px dashed #ccd3e3; border-radius:18px; padding:20px; background:#fff; }
          .fld { margin-top:10px; }
        </style>
        <div class="card">
          <strong data-qa="lb-title">Closed shadow root</strong>
          <div class="hint">This input is intentionally unreachable from page scripts.</div>
          <input class="fld" data-qa="lb-input" placeholder="You should not be able to type here">
        </div>`;
    }
  }

  customElements.define("nc-qty",            NcQty);
  customElements.define("nc-secure-field",   NcSecureField);
  customElements.define("nc-review-widget",  NcReviewWidget);
  customElements.define("nc-address-card",   NcAddressCard);
  customElements.define("nc-slot-card",      NcSlotCard);
  customElements.define("nc-locked-box",     NcLockedBox);
})();
