/* ==========================================================================
   NovaCart — element playground behaviour
   ========================================================================== */
document.addEventListener("nc:ready", function () {
  "use strict";
  var NC = window.NC, qa = NC.qa, $$ = NC.$$;

  /* ------------------------------------------------------ 01 chaos readout */
  qa("chaos-status").textContent    = NC.Chaos.level;
  qa("chaos-level-out").textContent = NC.Chaos.level;
  qa("chaos-seed-out").textContent  = NC.Chaos.seed;
  qa("chaos-mut-out").textContent   = NC.Chaos.mutations;

  /* ------------------------------------------------------------ 02 inputs */
  var echoIds = ["in-text", "in-email", "in-number", "in-tel", "in-url", "in-date",
                 "in-time", "in-search", "in-color", "in-textarea"];
  function echo() {
    var parts = echoIds.map(function (k) {
      var el = qa(k);
      return el && el.value ? k + "=" + el.value : null;
    }).filter(Boolean);
    qa("input-echo").textContent = parts.length ? parts.join("  ·  ") : "—";
  }
  echoIds.forEach(function (k) {
    var el = qa(k); if (el) el.addEventListener("input", echo);
  });
  var rng = qa("in-range");
  rng.addEventListener("input", function () { qa("range-out").textContent = rng.value; });

  /* ----------------------------------------------------------- 03 selects */
  var multi = qa("sel-multi");
  multi.addEventListener("change", function () {
    var sel = Array.from(multi.selectedOptions).map(function (o) { return o.text; });
    qa("multi-out").textContent = sel.length ? sel.join(", ") : "none";
  });

  var ddT = qa("pg-dd-toggle"), ddL = qa("pg-dd-list");
  ddT.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = ddT.getAttribute("aria-expanded") === "true";
    ddT.setAttribute("aria-expanded", String(!open)); ddL.hidden = open;
  });
  ddL.addEventListener("click", function (e) {
    var li = e.target.closest(".dd-option"); if (!li) return;
    $$(".dd-option", ddL).forEach(function (o) { o.setAttribute("aria-selected", "false"); });
    li.setAttribute("aria-selected", "true");
    qa("pg-dd-value").textContent = li.textContent.trim();
    ddT.setAttribute("aria-expanded", "false"); ddL.hidden = true;
  });
  document.addEventListener("click", function () {
    ddT.setAttribute("aria-expanded", "false"); ddL.hidden = true;
  });

  var acIn = qa("pg-ac-input"), acL = qa("pg-ac-list");
  acIn.addEventListener("input", function () {
    var v = acIn.value.trim().toLowerCase();
    if (!v) { acL.hidden = true; acIn.setAttribute("aria-expanded", "false"); return; }
    var hits = (window.COUNTRIES || []).filter(function (c) {
      return c.toLowerCase().indexOf(v) === 0;
    }).slice(0, 8);
    if (!hits.length) { acL.hidden = true; acIn.setAttribute("aria-expanded", "false"); return; }
    acL.innerHTML = hits.map(function (c, i) {
      return '<li class="ac-item" role="option" data-qa="pg-ac-option-' + (i + 1) + '">' + c + "</li>";
    }).join("");
    acL.hidden = false; acIn.setAttribute("aria-expanded", "true");
  });
  acL.addEventListener("click", function (e) {
    var li = e.target.closest(".ac-item"); if (!li) return;
    acIn.value = li.textContent;
    qa("pg-ac-value").textContent = li.textContent;
    acL.hidden = true; acIn.setAttribute("aria-expanded", "false");
  });

  var parentSel = qa("sel-parent"), childSel = qa("sel-child");
  var CHILDREN = {
    audio: ["Headphones", "Speakers", "Microphones", "Amplifiers"],
    desk:  ["Keyboards", "Mice", "Lamps", "Stands", "Mats"],
    power: ["Chargers", "Power banks", "Cables", "Adapters"]
  };
  parentSel.addEventListener("change", function () {
    var kids = CHILDREN[parentSel.value];
    if (!kids) {
      childSel.disabled = true;
      childSel.innerHTML = "<option>Pick a category first</option>";
      return;
    }
    childSel.disabled = false;
    childSel.innerHTML = '<option value="">Choose…</option>' +
      kids.map(function (k) { return "<option>" + k + "</option>"; }).join("");
  });

  /* ----------------------------------------------------------- 04 choices */
  qa("cb-indeterminate").indeterminate = true;
  function cbOut() {
    var on = ["cb-a", "cb-b", "cb-d"].filter(function (k) {
      var el = qa(k); return el && el.checked;
    });
    qa("cb-out").textContent = on.length ? on.join(", ") : "none";
  }
  ["cb-a", "cb-b", "cb-indeterminate"].forEach(function (k) {
    qa(k).addEventListener("change", cbOut);
  });
  NC.byName("plan").forEach(function (r) {
    r.addEventListener("change", function () { qa("rd-out").textContent = r.value; });
  });
  var saAll = qa("sa-all");
  saAll.addEventListener("change", function () {
    $$(".sa-child").forEach(function (c) { c.checked = saAll.checked; });
  });
  $$(".sa-child").forEach(function (c) {
    c.addEventListener("change", function () {
      var all = $$(".sa-child"), on = all.filter(function (x) { return x.checked; });
      saAll.checked = on.length === all.length;
      saAll.indeterminate = on.length > 0 && on.length < all.length;
    });
  });

  /* ----------------------------------------------------------- 05 buttons */
  var dc = 3, delayed = qa("btn-delayed");
  var dcTimer = setInterval(function () {
    dc--;
    if (dc <= 0) {
      clearInterval(dcTimer);
      delayed.disabled = false;
      delayed.textContent = "Now enabled — click me";
      delayed.classList.add("btn-teal");
    } else {
      qa("btn-delayed-count").textContent = String(dc);
    }
  }, 1000);
  delayed.addEventListener("click", function () { NC.toast("Delayed button clicked", "ok"); });

  qa("btn-loading").addEventListener("click", function (e) {
    var b = e.currentTarget;
    b.disabled = true; b.innerHTML = '<span class="spinner"></span> Running…';
    qa("btn-loading-result").classList.add("hidden");
    setTimeout(function () {
      b.disabled = false; b.textContent = "Run job";
      qa("btn-loading-result").classList.remove("hidden");
    }, 2000);
  });

  qa("btn-toggle").addEventListener("click", function (e) {
    var b = e.currentTarget, on = b.getAttribute("aria-pressed") === "true";
    b.setAttribute("aria-pressed", String(!on));
    b.textContent = on ? "Follow" : "Following ✓";
    b.className = on ? "btn btn-ghost btn-block" : "btn btn-teal btn-block";
  });

  var clicks = 0;
  qa("btn-counter").addEventListener("click", function () {
    clicks++; qa("counter-out").textContent = String(clicks);
  });

  qa("btn-jumpy").addEventListener("click", function (e) {
    var b = e.currentTarget, box = qa("jumpy-box");
    b.style.left = Math.floor(Math.random() * Math.max(10, box.clientWidth - 120)) + "px";
    b.style.top  = Math.floor(Math.random() * 24) + "px";
  });

  var labels = ["Submit", "Send", "Confirm", "Go", "Apply now"], li = 0;
  qa("btn-relabel").addEventListener("click", function (e) {
    li = (li + 1) % labels.length;
    e.currentTarget.textContent = labels[li];
  });

  /* ------------------------------------------------------------ 06 shadow */
  qa("pg-qty").addEventListener("nc-change", function (e) {
    qa("pg-qty-out").textContent = String(e.detail.value);
  });
  qa("pg-address-card").addEventListener("nc-submit", function (e) {
    NC.toast("Nested shadow submit — PIN " + (e.detail.pin || "(empty)"), "ok");
  });
  qa("pg-review-widget").addEventListener("nc-submit", function (e) {
    NC.toast("Shadow review: " + e.detail.stars + "★", "ok");
  });
  qa("pg-review-widget").addEventListener("nc-invalid", function () {
    NC.toast("Pick a rating and a headline", "err");
  });

  /* ------------------------------------------------------------ 07 frames */
  window.addEventListener("message", function (ev) {
    var d = ev.data || {};
    if (d.source !== "novacart") return;
    qa("frame-messages").textContent = d.type + " → " + JSON.stringify(
      Object.keys(d).reduce(function (a, k) { if (k !== "source") a[k] = d[k]; return a; }, {}));
  });

  /* ----------------------------------------------------------- 08 uploads */
  qa("up-single").addEventListener("change", function (e) {
    var f = e.target.files[0];
    qa("up-single-out").textContent = f ? f.name + " · " + Math.max(1, Math.round(f.size / 1024)) + " KB"
                                        : "No file chosen";
  });
  qa("up-multi").addEventListener("change", function (e) {
    var n = e.target.files.length;
    qa("up-multi-out").textContent = n + " file" + (n === 1 ? "" : "s") + (n ?
      ": " + Array.from(e.target.files).map(function (f) { return f.name; }).join(", ") : "");
  });
  qa("up-image").addEventListener("change", function (e) {
    var f = e.target.files[0], box = qa("up-image-preview");
    box.innerHTML = "";
    if (!f) return;
    var img = document.createElement("img");
    img.src = URL.createObjectURL(f);
    img.alt = f.name;
    img.setAttribute("data-qa", "up-image-thumb");
    img.style.cssText = "max-width:160px;border-radius:10px;border:1px solid var(--line)";
    box.appendChild(img);
  });
  qa("up-hidden-trigger").addEventListener("click", function () { qa("up-hidden").click(); });
  qa("up-hidden").addEventListener("change", function (e) {
    var f = e.target.files[0];
    qa("up-hidden-out").textContent = f ? f.name : "No file chosen";
  });

  var pgDz = qa("pg-dropzone"), pgDzIn = qa("pg-dz-input"), dzFiles = [];
  pgDz.addEventListener("click", function () { pgDzIn.click(); });
  pgDz.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pgDzIn.click(); }
  });
  ["dragenter", "dragover"].forEach(function (t) {
    pgDz.addEventListener(t, function (e) { e.preventDefault(); pgDz.classList.add("dragover"); });
  });
  ["dragleave", "drop"].forEach(function (t) {
    pgDz.addEventListener(t, function (e) { e.preventDefault(); pgDz.classList.remove("dragover"); });
  });
  function dzAdd(list) {
    Array.from(list).forEach(function (f) { dzFiles.push(f); });
    qa("pg-dz-list").innerHTML = dzFiles.map(function (f, i) {
      return '<li class="file-item" data-qa="pg-dz-file-' + (i + 1) + '">' +
        '<div class="file-thumb">📄</div><div class="grow"><b>' + NC.esc(f.name) + "</b>" +
        '<div class="tiny muted">' + Math.max(1, Math.round(f.size / 1024)) + " KB</div></div></li>";
    }).join("");
    if (list.length) NC.toast(list.length + " file(s) dropped", "ok");
  }
  pgDz.addEventListener("drop", function (e) { dzAdd(e.dataTransfer.files); });
  pgDzIn.addEventListener("change", function (e) { dzAdd(e.target.files); });

  qa("up-progress-start").addEventListener("click", function () {
    var pct = 0, bar = qa("up-progress-bar"), out = qa("up-progress-out");
    var t = setInterval(function () {
      pct = Math.min(100, pct + 4);
      bar.style.width = pct + "%";
      out.textContent = pct + "%";
      if (pct >= 100) { clearInterval(t); NC.toast("Upload complete", "ok"); }
    }, 110);
  });

  /* ------------------------------------------------------------ 09 timing */
  qa("t-appear-start").addEventListener("click", function () {
    var slot = qa("t-appear-slot");
    slot.innerHTML = '<div class="skeleton" style="height:16px;width:70%"></div>';
    setTimeout(function () {
      slot.innerHTML = '<div class="alert alert-ok" data-qa="t-appeared">' +
        "✓ <span>Loaded after 2 seconds. Token <b class='mono'>" +
        Math.random().toString(36).slice(2, 8).toUpperCase() + "</b></span></div>";
      NC.chaosify(slot);
    }, 2000);
  });

  qa("t-vanish-start").addEventListener("click", function () {
    var b = qa("t-vanish");
    b.classList.remove("hidden");
    setTimeout(function () { b.classList.add("hidden"); }, 3000);
  });

  var tick = null;
  qa("t-ticker-toggle").addEventListener("click", function (e) {
    var b = e.currentTarget;
    if (tick) { clearInterval(tick); tick = null; b.textContent = "Start"; return; }
    b.textContent = "Stop";
    var n = 0;
    tick = setInterval(function () {
      n++;
      qa("t-ticker").textContent = "tick " + n + " · " + new Date().toLocaleTimeString();
    }, 1000);
  });

  var staleN = 0;
  function wireStale() {
    qa("t-stale-btn").addEventListener("click", function () {
      staleN++;
      qa("t-stale-count").textContent = String(staleN);
      var host = qa("t-stale-host");
      host.innerHTML = '<button class="btn btn-sm" data-qa="t-stale-btn">Rebuilt #' + staleN + "</button>";
      NC.chaosify(host);
      wireStale();
    }, { once: true });
  }
  wireStale();

  var rid = "rnd-" + Math.random().toString(36).slice(2, 9);
  qa("t-random-id").id = rid;
  qa("t-random-id-out").textContent = rid;

  var states = ["idle", "pending", "running", "complete", "failed"], si = 0;
  qa("t-state-cycle").addEventListener("click", function () {
    si = (si + 1) % states.length;
    var b = qa("t-state-badge");
    b.setAttribute("data-state", states[si]);
    b.textContent = states[si];
    b.className = "badge " + ({ complete: "badge-new", failed: "badge-sale",
                                running: "badge-hot", pending: "badge-stock" }[states[si]] || "");
  });

  var scrollList = qa("t-scroll-list"), scrollBox = qa("t-scrollbox"), rowN = 0;
  function addRows(n) {
    var html = "";
    for (var i = 0; i < n; i++) {
      rowN++;
      html += '<div class="spread" style="padding:7px 0;border-bottom:1px solid var(--line)" ' +
              'data-qa="scroll-row-' + rowN + '"><span>Row ' + rowN + "</span>" +
              '<span class="tiny muted mono">#' + String(rowN).padStart(4, "0") + "</span></div>";
    }
    scrollList.insertAdjacentHTML("beforeend", html);
    qa("t-scroll-status").textContent = rowN + " rows loaded — keep scrolling";
  }
  addRows(8);
  scrollBox.addEventListener("scroll", function () {
    if (scrollBox.scrollTop + scrollBox.clientHeight >= scrollBox.scrollHeight - 12 && rowN < 80) {
      addRows(8);
    }
  });

  /* ------------------------------------------------------------ 10 tables */
  var NAMES = ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson", "Linus Pauling",
               "Marie Curie", "Rosalind Franklin", "Nikola Tesla", "Barbara Liskov", "Tim Berners-Lee",
               "Margaret Hamilton", "Donald Knuth", "Shafi Goldwasser", "Edsger Dijkstra",
               "Radia Perlman", "Vint Cerf", "Anita Borg", "John Backus"];
  var STATUSES = ["Paid", "Pending", "Refunded", "Failed"];
  var rows = NAMES.map(function (n, i) {
    return {
      id: "INV-" + (1040 + i),
      name: n,
      city: (window.CITIES || ["London"])[(i * 5 + 3) % (window.CITIES || ["London"]).length],
      status: STATUSES[i % 4],
      amount: Math.round((80 + ((i * 137) % 900)) * 100) / 100
    };
  });
  var tState = { page: 1, size: 5, key: null, dir: 1, q: "" };

  function tFiltered() {
    var out = rows.slice();
    if (tState.q) {
      var q = tState.q.toLowerCase();
      out = out.filter(function (r) {
        return (r.id + r.name + r.city + r.status).toLowerCase().indexOf(q) > -1;
      });
    }
    if (tState.key) {
      out.sort(function (a, b) {
        var va = a[tState.key], vb = b[tState.key];
        return (va > vb ? 1 : va < vb ? -1 : 0) * tState.dir;
      });
    }
    return out;
  }
  function tRender() {
    var all = tFiltered();
    var pages = Math.max(1, Math.ceil(all.length / tState.size));
    tState.page = Math.min(tState.page, pages);
    var start = (tState.page - 1) * tState.size;
    var slice = all.slice(start, start + tState.size);

    qa("tbl-body").innerHTML = slice.map(function (r) {
      var cls = { Paid: "badge-new", Pending: "badge-hot", Refunded: "badge-stock", Failed: "badge-sale" }[r.status];
      return '<tr data-qa="tbl-row-' + r.id + '">' +
        '<td><input type="checkbox" class="tblcheck" data-qa="tbl-check-' + r.id + '" aria-label="Select ' + r.id + '"></td>' +
        '<td class="mono" data-qa="tbl-id-' + r.id + '">' + r.id + "</td>" +
        '<td data-qa="tbl-name-' + r.id + '">' + NC.esc(r.name) + "</td>" +
        "<td>" + NC.esc(r.city) + "</td>" +
        '<td><span class="badge ' + cls + '" data-qa="tbl-status-' + r.id + '">' + r.status + "</span></td>" +
        '<td class="num" data-qa="tbl-amount-' + r.id + '">' + NC.money(r.amount) + "</td>" +
        '<td><button class="btn btn-sm btn-ghost" data-qa="tbl-view-' + r.id + '">View</button> ' +
        '<button class="btn btn-sm btn-ghost" data-qa="tbl-del-' + r.id + '">✕</button></td></tr>';
    }).join("") || '<tr data-qa="tbl-empty"><td colspan="7" class="center muted" style="padding:28px">No rows match.</td></tr>';

    qa("tbl-total").textContent = String(all.length);
    qa("tbl-range").textContent = all.length ? (start + 1) + "–" + Math.min(start + tState.size, all.length) : "0";

    var pg = "";
    for (var i = 1; i <= pages; i++) {
      pg += '<button data-page="' + i + '" data-qa="tbl-page-' + i + '"' +
            (i === tState.page ? ' class="on"' : "") + ">" + i + "</button>";
    }
    qa("tbl-pager").innerHTML = pg;
    NC.chaosify(qa("tbl-body"));
  }
  qa("tbl-filter").addEventListener("input", function (e) {
    tState.q = e.target.value.trim(); tState.page = 1; tRender();
  });
  qa("tbl-pagesize").addEventListener("change", function (e) {
    tState.size = Number(e.target.value); tState.page = 1; tRender();
  });
  qa("tbl-pager").addEventListener("click", function (e) {
    var b = e.target.closest("[data-page]"); if (!b) return;
    tState.page = Number(b.dataset.page); tRender();
  });
  $$('[data-qa="pg-table"] th.sortable').forEach(function (th) {
    th.addEventListener("click", function () {
      var k = th.dataset.k;
      tState.dir = tState.key === k ? -tState.dir : 1;
      tState.key = k;
      $$('[data-qa="pg-table"] th.sortable').forEach(function (x) {
        x.textContent = x.textContent.replace(/ [▲▼]$/, "");
      });
      th.textContent = th.textContent + (tState.dir === 1 ? " ▲" : " ▼");
      tRender();
    });
  });
  qa("tbl-body").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var key = b.getAttribute("data-qa") || "";
    var id = key.split("-").slice(2).join("-");
    if (key.indexOf("tbl-view-") === 0) NC.toast("Viewing " + id, "");
    if (key.indexOf("tbl-del-") === 0) {
      rows = rows.filter(function (r) { return r.id !== id; });
      NC.toast(id + " deleted", ""); tRender();
    }
  });
  qa("tbl-body").addEventListener("change", function () {
    qa("tbl-selected").textContent = String($$(".tblcheck:checked").length);
  });
  qa("tbl-select-all").addEventListener("change", function (e) {
    $$(".tblcheck").forEach(function (c) { c.checked = e.target.checked; });
    qa("tbl-selected").textContent = String($$(".tblcheck:checked").length);
  });
  tRender();

  /* ----------------------------------------------------------- 11 dialogs */
  qa("dlg-alert").addEventListener("click", function () {
    window.alert("This is a native alert from NovaCart.");
    qa("dlg-result").textContent = "alert dismissed";
  });
  qa("dlg-confirm").addEventListener("click", function () {
    var r = window.confirm("Native confirm — accept or dismiss?");
    qa("dlg-result").textContent = "confirm → " + (r ? "accepted" : "dismissed");
  });
  qa("dlg-prompt").addEventListener("click", function () {
    var r = window.prompt("Native prompt — type anything:", "hello");
    qa("dlg-result").textContent = "prompt → " + (r === null ? "dismissed" : JSON.stringify(r));
  });
  qa("dlg-delayed").addEventListener("click", function () {
    setTimeout(function () {
      window.alert("Delayed alert, fired 2 seconds after the click.");
      qa("dlg-result").textContent = "delayed alert dismissed";
    }, 2000);
  });
  qa("dlg-modal").addEventListener("click", async function () {
    var ok = await NC.modal({
      title: "Custom modal",
      body: '<p class="muted">An in-page modal, not a browser dialog.</p>' +
            '<input class="input" placeholder="Type something" data-qa="pg-modal-input">',
      ok: "Save", cancel: "Cancel"
    });
    qa("dlg-result").textContent = "custom modal → " + (ok ? "saved" : "cancelled");
  });
  function openDrawer() { qa("pg-drawer").hidden = false; qa("pg-drawer-backdrop").hidden = false; }
  function closeDrawer() { qa("pg-drawer").hidden = true; qa("pg-drawer-backdrop").hidden = true; }
  qa("dlg-drawer").addEventListener("click", openDrawer);
  qa("pg-drawer-close").addEventListener("click", closeDrawer);
  qa("pg-drawer-backdrop").addEventListener("click", closeDrawer);
  qa("pg-drawer-save").addEventListener("click", function () {
    NC.toast("Drawer saved: " + (qa("pg-drawer-input").value || "(empty)"), "ok");
    closeDrawer();
  });
  qa("dlg-toast-ok").addEventListener("click", function () { NC.toast("Operation completed successfully", "ok"); });
  qa("dlg-toast-err").addEventListener("click", function () { NC.toast("Something went wrong — code 500", "err"); });

  var nd = qa("native-dialog");
  qa("dlg-native").addEventListener("click", function () {
    if (nd.showModal) nd.showModal(); else NC.toast("<dialog> not supported here", "err");
  });
  qa("native-dialog-close").addEventListener("click", function () { nd.close(); });
  qa("native-dialog-ok").addEventListener("click", function () {
    qa("dlg-result").textContent = "<dialog> → " + (qa("native-dialog-input").value || "(empty)");
    nd.close();
  });

  /* ------------------------------------------------------------- 12 mouse */
  ["hover-item-1", "hover-item-2", "hover-item-3"].forEach(function (k) {
    qa(k).addEventListener("click", function (e) {
      e.preventDefault();
      qa("hover-out").textContent = e.currentTarget.textContent;
    });
  });
  qa("dbl-target").addEventListener("dblclick", function () {
    qa("click-out").textContent = "double-click";
    NC.toast("Double-click registered", "ok");
  });
  qa("dbl-target").addEventListener("click", function () {
    /* single clicks are ignored on purpose */
  });
  var ctx = qa("ctx-menu");
  qa("ctx-target").addEventListener("contextmenu", function (e) {
    e.preventDefault();
    ctx.style.left = e.clientX + "px";
    ctx.style.top = e.clientY + "px";
    ctx.hidden = false;
    qa("click-out").textContent = "right-click";
  });
  document.addEventListener("click", function () { ctx.hidden = true; });
  ["ctx-open", "ctx-duplicate", "ctx-delete"].forEach(function (k) {
    qa(k).addEventListener("click", function () {
      qa("click-out").textContent = "context: " + k.replace("ctx-", "");
      NC.toast("Context action: " + k.replace("ctx-", ""), "");
    });
  });

  var ds = qa("drag-slider");
  ds.addEventListener("input", function () {
    qa("drag-slider-out").textContent = ds.value;
    qa("drag-slider-hit").classList.toggle("hidden", Number(ds.value) !== 77);
  });

  var dragged = null;
  $$(".dnd-chip").forEach(function (c) {
    c.addEventListener("dragstart", function (e) {
      dragged = c;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", c.getAttribute("data-qa"));
    });
  });
  [qa("dnd-source"), qa("dnd-target")].forEach(function (col) {
    col.addEventListener("dragover", function (e) { e.preventDefault(); col.classList.add("over"); });
    col.addEventListener("dragleave", function () { col.classList.remove("over"); });
    col.addEventListener("drop", function (e) {
      e.preventDefault(); col.classList.remove("over");
      var id = e.dataTransfer.getData("text/plain");
      var node = dragged || document.querySelector('[data-qa="' + id + '"]');
      if (node) col.appendChild(node);
      qa("dnd-count").textContent = String(qa("dnd-target").children.length);
      dragged = null;
    });
  });

  /* ---------------------------------------------------------- 13 keyboard */
  qa("kb-capture").addEventListener("keydown", function (e) {
    qa("kb-last").textContent = e.key;
    var mods = ["ctrlKey", "shiftKey", "altKey", "metaKey"]
      .filter(function (m) { return e[m]; })
      .map(function (m) { return m.replace("Key", ""); });
    qa("kb-mods").textContent = mods.length ? mods.join("+") : "none";
  });
  qa("kb-enter").addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      qa("kb-enter-out").classList.remove("hidden");
      NC.toast("Enter submitted: " + (e.target.value || "(empty)"), "ok");
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.shiftKey && (e.key === "K" || e.key === "k") &&
        !/input|textarea/i.test((e.target.tagName || ""))) {
      qa("kb-shortcut-out").textContent = new Date().toLocaleTimeString();
      NC.toast("Shortcut Shift+K fired", "ok");
    }
  });

  /* ------------------------------------------------------------- 15 links */
  var popups = 0;
  qa("lnk-window-open").addEventListener("click", function () {
    var w = window.open("confirmation.html", "novacartPopup", "width=620,height=720");
    popups++; qa("popup-count").textContent = String(popups);
    if (!w) NC.toast("Popup blocked by the browser", "err");
  });
  qa("lnk-download").addEventListener("click", function () {
    var csv = "id,customer,city,status,amount\n" + rows.slice(0, 10).map(function (r) {
      return [r.id, '"' + r.name + '"', r.city, r.status, r.amount].join(",");
    }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "sample.csv";
    document.body.appendChild(a); a.click(); a.remove();
    NC.toast("sample.csv downloaded", "ok");
  });

  /* ------------------------------------------------------- smooth nav fix */
  $$('[data-qa="pg-nav"] a').forEach(function (a) {
    a.addEventListener("click", function () {
      setTimeout(function () {
        $$('[data-qa="pg-nav"] a').forEach(function (x) { x.style.background = ""; });
        a.style.background = "var(--violet-soft)";
      }, 10);
    });
  });

  NC.chaosify(document.body);
});
