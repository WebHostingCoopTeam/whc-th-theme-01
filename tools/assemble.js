/**
 * TownHall site assembler — run with:  node tools/assemble.js
 *
 * 1. Injects the shared header/footer partials into every *.html page in
 *    the site root (pages carry <!-- @HEADER:Key --> and <!-- @FOOTER -->
 *    markers; Key is the active main-nav item: Home, TownHall, Blog,
 *    Meetings, Projects, or None for pages with no header).
 * 2. Builds js/modals.js from partials/modals/*.html (each modal fragment
 *    becomes a template string keyed by its filename).
 * 3. Generates index-linked.html — identical to index.html except its main
 *    navigation links to the real pages (index.html itself keeps the
 *    placeholder "#" nav links, matching the earlier townhall-tailwind
 *    build).
 *
 * Pages are the source of truth for their own content; this script only
 * injects shared chrome. Run it again after any partial/modal change.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PARTIALS = path.join(ROOT, "partials");

const headerRaw = fs.readFileSync(path.join(PARTIALS, "header.html"), "utf8");
const footerRaw = fs.readFileSync(path.join(PARTIALS, "footer.html"), "utf8");

// Header variant for index.html: main-nav/top-bar page links stay "#"
// placeholders (matching the earlier townhall-tailwind index); GitHub link
// stays real. The Brian dropdown (#brian-menu) is NOT placeholdered: its
// Account Settings link keeps account-settings.html and its Log Out link
// keeps login.html (Round 11, Task 4) — the placeholder replacement runs
// only on the header outside the #brian-menu block. The mobile nav menu
// (#mobile-nav-menu) is likewise NOT placeholdered (Round 15, mobile
// round): its 8 links keep their real hrefs on index.html, since the
// hamburger menu is the only navigation on mobile there.
const headerPlaceholder = (() => {
  // Both spared blocks contain no nested <div>, so the non-greedy match
  // stops at each block's own closing </div>.
  const parts = headerRaw.split(/(<div id="(?:brian-menu|mobile-nav-menu)"[\s\S]*?<\/div>)/);
  return parts
    .map((part) =>
      part.startsWith('<div id="brian-menu"') || part.startsWith('<div id="mobile-nav-menu"')
        ? part // Brian dropdown keeps its real links (Account Settings, Log Out); mobile nav menu keeps its real links too
        : part.replace(
            /href="(index|townhall|blog|board-meetings|inverted-project-management-system|how-townhall-works|about-us|member-profile|account-settings|login)\.html"/g,
            'href="#"'
          )
    )
    .join("");
})();

function markActive(header, key) {
  if (!key || key === "None") return header;
  return header.replace(/<a([^>]*data-nav="([^"]+)"[^>]*)>/g, (m, attrs, nav) => {
    if (nav !== key) return m;
    let out = m;
    if (/class="[^"]*"/.test(out)) {
      out = out.replace(/class="([^"]*)"/, 'class="$1 border-b-4 border-brand font-medium"');
    }
    if (!/aria-current/.test(out)) out = out.replace("<a", '<a aria-current="page"');
    return out;
  });
}

function ensureScripts(html) {
  if (!html.includes('src="js/modals.js"')) {
    html = html.replace("</body>", '  <script src="js/modals.js"></script>\n</body>');
  }
  if (!html.includes('src="js/site.js"')) {
    html = html.replace("</body>", '  <script src="js/site.js"></script>\n</body>');
  }
  return html;
}

const HEADER_START = "<!-- ============ Top bar ============ -->";
const HEADER_END = "<!-- ============ /Header ============ -->";
const FOOTER_START = "<!-- ============ Footer ============ -->";
const FOOTER_END = "</footer>";

/* The active main-nav item baked into a page's current header block
 * (the <a data-nav="..."> carrying aria-current="page"), or "None". */
function detectActiveKey(headerBlock) {
  const links = headerBlock.match(/<a[^>]*data-nav="[^"]+"[^>]*>/g) || [];
  for (const link of links) {
    if (link.includes('aria-current="page"')) {
      return link.match(/data-nav="([^"]+)"/)[1];
    }
  }
  return "None";
}

function assemblePage(file, headerVariant) {
  let html = fs.readFileSync(file, "utf8");
  const headerMatch = html.match(/<!-- @HEADER:([A-Za-z-]+) -->/);
  let key = "None";
  if (headerMatch) {
    key = headerMatch[1];
    html = html.replace(
      headerMatch[0],
      markActive(headerVariant, key)
    );
  } else {
    // Markers are consumed on first assembly, so later runs re-inject
    // by replacing the existing header block (Top bar … /Header).
    const start = html.indexOf(HEADER_START);
    const end = html.indexOf(HEADER_END);
    if (start !== -1 && end !== -1 && end > start) {
      const block = html.slice(start, end + HEADER_END.length);
      key = detectActiveKey(block);
      html =
        html.slice(0, start) +
        markActive(headerVariant, key) +
        html.slice(end + HEADER_END.length);
    }
  }
  if (html.includes("<!-- @FOOTER -->")) {
    html = html.replace("<!-- @FOOTER -->", footerRaw);
  } else {
    // Same one-shot problem for the footer: replace the existing block.
    const start = html.indexOf(FOOTER_START);
    const end = html.indexOf(FOOTER_END);
    if (start !== -1 && end !== -1 && end > start) {
      html =
        html.slice(0, start) +
        footerRaw +
        html.slice(end + FOOTER_END.length);
    }
  }
  if (html.includes("<!-- @MODAL-ROOT -->")) {
    html = html.replace("<!-- @MODAL-ROOT -->", '<div id="modal-root"></div>');
  } else if (!html.includes('id="modal-root"')) {
    html = html.replace("</body>", '  <div id="modal-root"></div>\n</body>');
  }
  html = ensureScripts(html);
  fs.writeFileSync(file, html);
  return headerMatch ? headerMatch[1] : "None";
}

// ---- 1. Assemble every page in the site root ----
const pages = fs
  .readdirSync(ROOT)
  .filter((f) => f.endsWith(".html") && f !== "index-linked.html")
  .map((f) => path.join(ROOT, f));

for (const page of pages) {
  // index.html keeps placeholder "#" nav links (matching the earlier
  // townhall-tailwind build); every other page gets the real-link header.
  const variant = path.basename(page) === "index.html" ? headerPlaceholder : headerRaw;
  const key = assemblePage(page, variant);
  console.log("assembled", path.basename(page), "active:", key);
}

// ---- 2. index-linked.html: index.html with the real-link header ----
const indexPath = path.join(ROOT, "index.html");
const linkedPath = path.join(ROOT, "index-linked.html");
if (fs.existsSync(indexPath)) {
  const indexHtml = fs.readFileSync(indexPath, "utf8");
  const start = indexHtml.indexOf("<!-- ============ Top bar");
  const endMarker = "<!-- ============ /Header ============ -->";
  const end = indexHtml.indexOf(endMarker);
  if (start !== -1 && end !== -1) {
    const linked =
      indexHtml.slice(0, start) +
      markActive(headerRaw, "Home") +
      indexHtml.slice(end + endMarker.length);
    fs.writeFileSync(linkedPath, linked);
    console.log("generated index-linked.html (real-link header)");
  } else {
    console.log("WARNING: could not locate header block in index.html; index-linked.html not generated");
  }
}

// ---- 3. Build js/modals.js from partials/modals/*.html ----
const modalDir = path.join(PARTIALS, "modals");
const templates = {};
if (fs.existsSync(modalDir)) {
  for (const f of fs.readdirSync(modalDir).filter((x) => x.endsWith(".html"))) {
    const id = f.replace(/\.html$/, "");
    templates[id] = fs.readFileSync(path.join(modalDir, f), "utf8");
    console.log("modal template:", id);
  }
}

const modalsJs = `// AUTO-GENERATED by tools/assemble.js from partials/modals/*.html — do not edit by hand.
window.TownhallModals = (function () {
  var TEMPLATES = ${JSON.stringify(templates, null, 2)};
  function ensureRoot() {
    var root = document.getElementById("modal-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "modal-root";
      document.body.appendChild(root);
    }
    return root;
  }
  function open(id) {
    var html = TEMPLATES[id];
    if (!html) return;
    var root = ensureRoot();
    root.innerHTML = html;
    document.body.classList.add("modal-open");
    var panel = root.querySelector(".modal-panel");
    if (panel) panel.classList.add("modal-in");
  }
  function close() {
    var root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
    document.body.classList.remove("modal-open");
  }
  document.addEventListener("click", function (e) {
    if (e.target && e.target.classList && e.target.classList.contains("modal-backdrop")) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
  });
  return { open: open, close: close, templates: Object.keys(TEMPLATES) };
})();
`;
fs.writeFileSync(path.join(ROOT, "js", "modals.js"), modalsJs);
console.log("wrote js/modals.js with", Object.keys(templates).length, "modal(s)");
