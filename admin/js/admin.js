/* TownHall Admin Dashboard — front-end behaviour.
   Vanilla JS, no dependencies (Chart.js is optional and guarded).
   All actions update the page in place. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */

  function toastContainer() {
    var box = document.getElementById("admin-toasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "admin-toasts";
      box.className =
        "pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    return box;
  }

  window.adminToast = function (message) {
    var toast = document.createElement("div");
    toast.className =
      "admin-toast pointer-events-auto flex items-start gap-2.5 rounded-xl bg-navy px-4 py-3 text-sm font-medium text-white shadow-lg";
    toast.setAttribute("role", "status");

    var dot = document.createElement("span");
    dot.className = "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent";
    dot.setAttribute("aria-hidden", "true");

    var text = document.createElement("span");
    text.textContent = message;

    toast.appendChild(dot);
    toast.appendChild(text);
    toastContainer().appendChild(toast);

    window.setTimeout(function () {
      toast.classList.add("is-leaving");
      window.setTimeout(function () {
        toast.remove();
      }, 260);
    }, 3400);
  };

  /* ------------------------------------------------------------------ */
  /* Mobile sidebar                                                      */
  /* ------------------------------------------------------------------ */

  var sidebar = document.getElementById("admin-sidebar");
  var overlay = document.getElementById("admin-overlay");

  function setSidebar(open) {
    if (!sidebar) return;
    sidebar.classList.toggle("-translate-x-full", !open);
    sidebar.classList.toggle("translate-x-0", open);
    if (overlay) overlay.classList.toggle("hidden", !open);
    document.querySelectorAll("[data-admin-menu-btn]").forEach(function (btn) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function sidebarIsOpen() {
    return !!sidebar && !sidebar.classList.contains("-translate-x-full");
  }

  document.querySelectorAll("[data-admin-menu-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setSidebar(!sidebarIsOpen());
    });
  });

  if (overlay) {
    overlay.addEventListener("click", function () {
      setSidebar(false);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && sidebarIsOpen()) setSidebar(false);
  });

  /* ------------------------------------------------------------------ */
  /* Table search + status filter (they compose)                         */
  /*                                                                     */
  /*   <input  data-table-search="#members-table">                       */
  /*   <select data-status-filter="#members-table">                      */
  /*     <option value="all">All statuses</option> ...                   */
  /*   Rows carry data-status="active" etc.                              */
  /* ------------------------------------------------------------------ */

  function slugify(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function applyTableFilters(table) {
    if (!table) return;
    var selector = "#" + table.id;
    var search = document.querySelector(
      '[data-table-search="' + selector + '"]'
    );
    var filter = document.querySelector(
      '[data-status-filter="' + selector + '"]'
    );
    var query = search ? search.value.trim().toLowerCase() : "";
    var status = filter ? slugify(filter.value) : "all";

    table.querySelectorAll("tbody tr").forEach(function (row) {
      var matchesSearch =
        !query || row.textContent.toLowerCase().indexOf(query) !== -1;
      var matchesStatus =
        status === "all" || slugify(row.getAttribute("data-status")) === status;
      row.hidden = !(matchesSearch && matchesStatus);
    });
  }

  document.querySelectorAll("[data-table-search]").forEach(function (input) {
    var table = document.querySelector(input.getAttribute("data-table-search"));
    input.addEventListener("input", function () {
      applyTableFilters(table);
    });
  });

  document.querySelectorAll("[data-status-filter]").forEach(function (select) {
    var table = document.querySelector(
      select.getAttribute("data-status-filter")
    );
    select.addEventListener("change", function () {
      applyTableFilters(table);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Row actions                                                         */
  /*                                                                     */
  /*   <button data-action="approve" data-target-status="Approved">      */
  /* Updates the row's .status-pill + data-status, then toasts.          */
  /* Works in table rows and in list items carrying data-status.         */
  /* ------------------------------------------------------------------ */

  var STATUS_STYLES = {
    approved: "bg-emerald-100 text-emerald-700",
    active: "bg-emerald-100 text-emerald-700",
    published: "bg-emerald-100 text-emerald-700",
    resolved: "bg-emerald-100 text-emerald-700",
    completed: "bg-emerald-100 text-emerald-700",
    passed: "bg-brand/10 text-brand-dark",
    live: "bg-emerald-100 text-emerald-700",
    open: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    "pending-review": "bg-amber-100 text-amber-700",
    "in-review": "bg-amber-100 text-amber-700",
    review: "bg-amber-100 text-amber-700",
    flagged: "bg-amber-100 text-amber-700",
    "in-progress": "bg-sky-100 text-sky-700",
    scheduled: "bg-sky-100 text-sky-700",
    draft: "bg-slate-200 text-slate-600",
    closed: "bg-slate-200 text-slate-600",
    inactive: "bg-slate-200 text-slate-600",
    archived: "bg-slate-200 text-slate-600",
    rejected: "bg-red-100 text-red-700",
    removed: "bg-red-100 text-red-700",
    suspended: "bg-red-100 text-red-700",
    spam: "bg-red-100 text-red-700"
  };

  var ALL_STATUS_CLASSES = Object.keys(STATUS_STYLES)
    .map(function (key) {
      return STATUS_STYLES[key];
    })
    .join(" ")
    .split(" ")
    .filter(function (cls, index, arr) {
      return arr.indexOf(cls) === index;
    });

  function titleCase(value) {
    return String(value || "")
      .replace(/[-_]+/g, " ")
      .replace(/\w\S*/g, function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      });
  }

  document.querySelectorAll("[data-action]").forEach(function (button) {
    button.addEventListener("click", function () {
      var target = button.getAttribute("data-target-status");
      var row = button.closest("tr, li, [data-status]");
      var label =
        button.getAttribute("data-action-label") ||
        (row && row.getAttribute("data-label")) ||
        "";

      if (target && row) {
        row.setAttribute("data-status", slugify(target));
        var pill = row.querySelector(".status-pill");
        if (pill) {
          pill.textContent = titleCase(target);
          ALL_STATUS_CLASSES.forEach(function (cls) {
            pill.classList.remove(cls);
          });
          (STATUS_STYLES[slugify(target)] || "bg-slate-200 text-slate-600")
            .split(" ")
            .forEach(function (cls) {
              pill.classList.add(cls);
            });
        }
        /* Keep an active search/filter honest after the change. */
        var table = row.closest("table");
        if (table && table.id) applyTableFilters(table);
      }

      var message = button.getAttribute("data-toast");
      if (!message) {
        message =
          (label ? label + " — " : "") +
          (target
            ? "status set to " + titleCase(target) + ""
            : "done");
      }
      window.adminToast(message);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Toggle switches                                                     */
  /*   <button role="switch" aria-checked="false" data-toggle ...>       */
  /* ------------------------------------------------------------------ */

  document.querySelectorAll("[data-toggle]").forEach(function (toggle) {
    toggle.addEventListener("click", function () {
      var on = toggle.getAttribute("aria-checked") !== "true";
      toggle.setAttribute("aria-checked", on ? "true" : "false");
      toggle.classList.toggle("bg-brand", on);
      toggle.classList.toggle("bg-slate-300", !on);

      var knob =
        toggle.querySelector("[data-toggle-knob]") ||
        toggle.querySelector("span");
      if (knob) {
        knob.classList.toggle("translate-x-5", on);
        knob.classList.toggle("translate-x-0", !on);
      }

      var name =
        toggle.getAttribute("data-toggle-label") ||
        toggle.getAttribute("aria-label") ||
        "Setting";
      window.adminToast(name + " turned " + (on ? "on" : "off") + "");
    });
  });

  /* ------------------------------------------------------------------ */
  /* Charts (Chart.js, vendored — only where the canvas exists)          */
  /* ------------------------------------------------------------------ */

  if (!window.Chart) return;

  var BRAND = "#2e7cc0";
  var BRAND_DARK = "#155282";
  var BRAND_DARKER = "#0e3a5c";
  var BRAND_LIGHT = "#6798c5";
  var NAVY = "#0d1b2e";
  var ACCENT = "#f59e0b";
  var PALETTE = [BRAND, ACCENT, BRAND_DARK, BRAND_LIGHT, NAVY, "#38bdf8", "#94a3b8", BRAND_DARKER];

  Chart.defaults.font.family =
    "'Poppins', ui-sans-serif, system-ui, sans-serif";
  Chart.defaults.color = "#64748b";

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function legendBottom() {
    return {
      position: "bottom",
      labels: { boxWidth: 10, boxHeight: 10, padding: 14, usePointStyle: true }
    };
  }

  var votesCanvas = document.getElementById("chart-votes");
  if (votesCanvas) {
    new Chart(votesCanvas, {
      type: "line",
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: "Votes cast",
            data: [412, 468, 521, 497, 563, 612, 588, 645, 701, 664, 728, 794],
            borderColor: BRAND,
            backgroundColor: "rgba(46, 124, 192, 0.12)",
            borderWidth: 2.5,
            pointBackgroundColor: BRAND,
            pointRadius: 3,
            tension: 0.35,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.2)" } }
        }
      }
    });
  }

  var petitionsCanvas = document.getElementById("chart-petitions");
  if (petitionsCanvas) {
    new Chart(petitionsCanvas, {
      type: "doughnut",
      data: {
        labels: [
          "Featured",
          "Web Hosting",
          "Cyber Security",
          "Development",
          "AI",
          "Networking",
          "Coop",
          "Innovation"
        ],
        datasets: [
          {
            data: [9, 14, 7, 11, 6, 5, 8, 4],
            backgroundColor: PALETTE,
            borderColor: "#ffffff",
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: { legend: legendBottom() }
      }
    });
  }

  var membersCanvas = document.getElementById("chart-members");
  if (membersCanvas) {
    new Chart(membersCanvas, {
      type: "bar",
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: "New members",
            data: [38, 44, 51, 47, 59, 66, 61, 72, 78, 69, 84, 91],
            backgroundColor: BRAND,
            hoverBackgroundColor: BRAND_DARK,
            borderRadius: 6,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.2)" } }
        }
      }
    });
  }

  var reportsActivityCanvas = document.getElementById("chart-reports-activity");
  if (reportsActivityCanvas) {
    new Chart(reportsActivityCanvas, {
      type: "bar",
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: "Created",
            data: [18, 22, 19, 25, 21, 27, 24, 29, 26, 31, 28, 33],
            backgroundColor: BRAND,
            borderRadius: 6,
            maxBarThickness: 22
          },
          {
            label: "Resolved",
            data: [15, 19, 20, 22, 20, 24, 23, 26, 25, 28, 27, 30],
            backgroundColor: ACCENT,
            borderRadius: 6,
            maxBarThickness: 22
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: legendBottom() },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.2)" } }
        }
      }
    });
  }

  var reportsDoughnutCanvas = document.getElementById("chart-reports-doughnut");
  if (reportsDoughnutCanvas) {
    new Chart(reportsDoughnutCanvas, {
      type: "doughnut",
      data: {
        labels: ["In Progress", "Completed", "Pending Review", "On Hold"],
        datasets: [
          {
            data: [14, 11, 5, 3],
            backgroundColor: [BRAND, "#10b981", ACCENT, "#94a3b8"],
            borderColor: "#ffffff",
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: { legend: legendBottom() }
      }
    });
  }
})();
