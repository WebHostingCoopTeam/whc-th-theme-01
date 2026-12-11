/**
 * TownHall site — shared interactions (vanilla JS).
 * Used by every page. Page-specific behaviour lives in js/<page>.js.
 * (css/tailwind.css is compiled once from css/input.css — see README.)
 */
document.addEventListener("DOMContentLoaded", () => {
  /* ---------- Placeholder links: "#" goes nowhere for now ---------- */
  document.querySelectorAll('a[href="#"]').forEach((a) => {
    a.addEventListener("click", (e) => e.preventDefault());
  });

  /* ---------- Top-bar "Brian" dropdown ---------- */
  const brianBtn = document.getElementById("brian-menu-btn");
  const brianMenu = document.getElementById("brian-menu");
  if (brianBtn && brianMenu) {
    brianBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = brianMenu.classList.toggle("hidden");
      brianBtn.setAttribute("aria-expanded", open ? "false" : "true");
    });
    document.addEventListener("click", (e) => {
      if (!brianMenu.classList.contains("hidden") && !e.target.closest("#brian-menu-wrap")) {
        brianMenu.classList.add("hidden");
        brianBtn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") brianMenu.classList.add("hidden");
    });
  }

  /* ---------- Mobile hamburger menu (Round 15) ----------
   * #mobile-nav-btn toggles #mobile-nav-menu (both live in the header
   * partial, so they exist on every page). Clicking any link/button
   * inside the menu closes it; Escape closes it while open. This is
   * independent of the Brian dropdown above — separate elements, no
   * shared state — and the button deliberately does NOT stopPropagation,
   * so the Brian dropdown's document click-closer still runs. */
  const mobileNavBtn = document.getElementById("mobile-nav-btn");
  const mobileNavMenu = document.getElementById("mobile-nav-menu");
  if (mobileNavBtn && mobileNavMenu) {
    const setMobileNavOpen = (open) => {
      mobileNavMenu.classList.toggle("hidden", !open);
      mobileNavBtn.setAttribute("aria-expanded", open ? "true" : "false");
      mobileNavBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    mobileNavBtn.addEventListener("click", () => {
      setMobileNavOpen(mobileNavMenu.classList.contains("hidden"));
    });
    mobileNavMenu.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", () => setMobileNavOpen(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mobileNavMenu.classList.contains("hidden")) {
        setMobileNavOpen(false);
      }
    });
  }

  /* ---------- Generic dropdowns: [data-dropdown-btn] toggles next [data-dropdown-menu] ---------- */
  document.querySelectorAll("[data-dropdown-btn]").forEach((btn) => {
    const menu = btn.parentElement.querySelector("[data-dropdown-menu]");
    if (!menu) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isHidden = menu.classList.contains("hidden");
      document.querySelectorAll("[data-dropdown-menu]").forEach((m) => m.classList.add("hidden"));
      if (isHidden) menu.classList.remove("hidden");
    });
  });
  document.addEventListener("click", () => {
    document.querySelectorAll("[data-dropdown-menu]").forEach((m) => m.classList.add("hidden"));
  });

  /* ---------- Online Status picker (member-profile): choosing an option
   * updates the label and the status dot (green = Online, grey = Offline). */
  document.querySelectorAll("[data-status-option]").forEach((opt) => {
    opt.addEventListener("click", () => {
      const wrap = opt.closest("span.relative");
      if (!wrap) return;
      const label = wrap.querySelector("[data-status-label]");
      const dot = wrap.querySelector("[data-status-dot]");
      const offline = opt.dataset.statusOption === "offline";
      if (label) label.textContent = offline ? "Offline" : "Online";
      if (dot) {
        dot.classList.toggle("bg-gray-400", offline);
        dot.classList.toggle("bg-green-500", !offline);
      }
    });
  });

  /* ---------- Hero / featured sliders: slide in from RIGHT to LEFT ----------
   * Container: [data-slider]. Track: .slider-track (slides are .slider-slide,
   * each w-full shrink-0). Thumbs/dots: [data-slide-to]. Chevrons:
   * [data-slider-prev] / [data-slider-next].
   * The outgoing slide also fades (class .slide-exit, see css/input.css)
   * while the track carries it left; the incoming slide enters from the
   * right at full opacity.
   * Sliders marked [data-autorotate] advance every 5s; hovering or
   * focusing the slider pauses it, and any manual thumb/chevron/dot
   * use restarts the 5s timer. */
  document.querySelectorAll("[data-slider]").forEach((slider) => {
    const track = slider.querySelector(".slider-track");
    const slides = Array.from(slider.querySelectorAll(".slider-slide"));
    const targets = Array.from(slider.querySelectorAll("[data-slide-to]"));
    if (!track || slides.length === 0) return;
    let active = 0;
    const total = slides.length;

    /* Auto-rotate (only for sliders marked [data-autorotate]). */
    const AUTO_MS = 5000;
    const autoEnabled = slider.hasAttribute("data-autorotate");
    let autoTimer = null;
    function startAuto() {
      if (!autoEnabled || autoTimer !== null) return;
      autoTimer = window.setInterval(() => goTo(active + 1), AUTO_MS);
    }
    function stopAuto() {
      if (autoTimer !== null) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
    }
    function resetAuto() {
      stopAuto();
      startAuto();
    }

    function goTo(index) {
      const next = ((index % total) + total) % total;
      if (next !== active) {
        // Outgoing slide fades out as the track slides it left.
        slides.forEach((s) => s.classList.remove("slide-exit"));
        slides[active].classList.add("slide-exit");
      }
      active = next;
      track.style.transform = "translateX(-" + active * 100 + "%)";
      targets.forEach((t, i) => {
        // NOTE (Round 16): match by the control's own slide number, not by
        // its index in the combined list — dots are indices 0-6 and thumbs
        // 7-13, so `i === active` never highlighted a thumbnail.
        const isActive = Number(t.dataset.slideTo) === active;
        t.setAttribute("aria-current", isActive ? "true" : "false");
        // Thumbnail frame highlight
        const frame = t.querySelector(".thumb-frame");
        if (frame) {
          frame.classList.toggle("border-brand", isActive);
          frame.classList.toggle("border-white/70", !isActive);
          frame.classList.toggle("group-hover:border-brand", !isActive);
        }
        const title = t.querySelector(".thumb-title");
        if (title) {
          title.classList.toggle("font-semibold", isActive);
          title.classList.toggle("text-white", isActive);
          title.classList.toggle("text-white/90", !isActive);
        }
        // Dot highlight
        if (t.classList.contains("slider-dot")) {
          t.classList.toggle("bg-brand", isActive);
          t.classList.toggle("bg-gray-300", !isActive);
          t.classList.toggle("w-8", isActive);
          t.classList.toggle("w-3", !isActive);
        }
      });
    }
    targets.forEach((t) => {
      t.addEventListener("click", () => {
        goTo(Number(t.dataset.slideTo));
        resetAuto();
      });
    });
    const prev = slider.querySelector("[data-slider-prev]");
    const next = slider.querySelector("[data-slider-next]");
    if (prev) {
      prev.addEventListener("click", () => {
        goTo(active - 1);
        resetAuto();
      });
    }
    if (next) {
      next.addEventListener("click", () => {
        goTo(active + 1);
        resetAuto();
      });
    }
    // Pause auto-rotate while the pointer is over the slider or focus
    // is inside it; resume when the pointer / focus leaves.
    slider.addEventListener("mouseenter", stopAuto);
    slider.addEventListener("mouseleave", startAuto);
    slider.addEventListener("focusin", stopAuto);
    slider.addEventListener("focusout", (e) => {
      if (!slider.contains(e.relatedTarget)) startAuto();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAuto();
      else startAuto();
    });
    goTo(0);
    startAuto();
  });

  /* ---------- Sticky sub-nav: shadow only while stuck ---------- */
  const subnav = document.getElementById("subnav");
  if (subnav) {
    const onScroll = () => {
      subnav.classList.toggle(
        "shadow-[0_4px_16px_rgba(0,0,0,0.15)]",
        subnav.getBoundingClientRect().top <= 0
      );
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Sub-nav tabs ----------
   * Clicking a tab marks it active and re-renders the section below it
   * with the same (placeholder) content — see the voting list on index.
   * The voting section heading follows the active tab: "Featured"
   * shows "TownHall Voting"; any other tab shows that tab's label.
   * Each tab also has a short description, shown in
   * #voting-tab-description under the heading. The petition list itself
   * is the same on every tab — there is no per-tab petition filtering.
   * The voting section exits first — fades and slides to the left —
   * then the new heading/content slides in from the right. */
  const VOTING_TAB_DESCRIPTIONS = {
    Featured:
      "The petitions members are talking about most right now — the highlighted proposals the cooperative is voting on this week. Browse them, read the details, and add your vote to help decide what happens next.",
    "Web Hosting":
      "Petitions about the hosting itself — servers, speed, storage, uptime, and the plans members want. Vote on the upgrades and changes that shape the service your site runs on.",
    "Cyber Security":
      "Petitions that keep member sites safe — stronger logins, better backups, SSL, and protection against attacks. Have your say on how the cooperative defends your data.",
    Development:
      "Petitions for the builders — developer tools, APIs, staging environments, and the platform features members need to create and run their sites. Vote for the tooling that helps you work faster.",
    AI: "Petitions about artificial intelligence on the cooperative — AI assistants, smart support, and new automated features for members. Decide which AI ideas are worth building, and how they should work.",
    Networking:
      "Petitions about connectivity — domains, DNS, email delivery, and the networks that keep member sites reachable. Vote on the improvements that keep your site online and easy to find.",
    Coop: "Petitions about how the cooperative itself is run — governance, membership, voting rules, and member benefits. This is where members shape the coop, its values, and its future direction.",
    Innovation:
      "Petitions for brand-new ideas — fresh services, experiments, and bold proposals members want the cooperative to try. Vote for the next big thing, or share an idea of your own.",
  };
  const subnavLinks = Array.from(document.querySelectorAll(".subnav-link"));
  if (subnavLinks.length > 0) {
    let votingSwapTimer;
    // Mobile subnav dropdown (Round 15): #subnav-select exists only on
    // index.html / townhall.html; null elsewhere, so guard every use.
    const subnavSelect = document.getElementById("subnav-select");
    subnavLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        subnavLinks.forEach((l) => {
          l.classList.remove("border-b-4", "border-brand", "font-semibold", "text-brand");
          l.classList.add("text-black");
          l.removeAttribute("aria-current");
        });
        link.classList.add("border-b-4", "border-brand", "font-semibold", "text-brand");
        link.classList.remove("text-black");
        link.setAttribute("aria-current", "true");
        // Keep the mobile subnav <select> in sync with the desktop tab
        // just clicked (no-op on pages without the select).
        if (subnavSelect) subnavSelect.value = link.textContent.trim();
        const votingSection = document.getElementById("voting-section");
        const swapVotingContent = () => {
          // The voting heading follows the active tab ("Featured" keeps
          // "TownHall Voting"). Only the heading text changes — the
          // petition content stays the same placeholder content.
          const votingHeading = document.getElementById("voting-heading");
          if (votingHeading) {
            const label = link.textContent.trim();
            const title = label === "Featured" ? "TownHall Voting" : label;
            const textNode = Array.from(votingHeading.childNodes).find(
              (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim() !== ""
            );
            if (textNode) textNode.textContent = " " + title + " ";
          }
          // The description under the heading follows the active tab too
          // (default is the Featured text, already in the HTML on load).
          const votingTabDescription = document.getElementById("voting-tab-description");
          if (votingTabDescription) {
            const label = link.textContent.trim();
            votingTabDescription.textContent =
              VOTING_TAB_DESCRIPTIONS[label] || VOTING_TAB_DESCRIPTIONS.Featured;
          }
          // Re-render the voting section with the same placeholder content.
          const votingList = document.getElementById("voting-list");
          if (votingList) {
            const items = Array.from(votingList.children);
            items.forEach((item) => votingList.appendChild(item));
          }
          if (votingSection) {
            votingSection.classList.remove("slide-in-right");
            void votingSection.offsetWidth;
            votingSection.classList.add("slide-in-right");
          }
        };
        clearTimeout(votingSwapTimer);
        if (votingSection) {
          votingSection.classList.remove("slide-in-right");
          votingSection.classList.add("vote-exit");
          votingSwapTimer = setTimeout(() => {
            votingSection.classList.remove("vote-exit");
            swapVotingContent();
          }, 300);
        } else {
          swapVotingContent();
        }
      });
    });
    // Mobile subnav dropdown (Round 15): choosing an option activates
    // the matching desktop tab through its existing click behaviour —
    // the heading/description swap logic is NOT duplicated here.
    // Setting .value above never fires "change", so no loop.
    if (subnavSelect) {
      subnavSelect.addEventListener("change", () => {
        const match = subnavLinks.find(
          (l) => l.textContent.trim() === subnavSelect.value
        );
        if (match) match.click();
      });
    }
  }

  /* ---------- Blue "?" tooltips (placeholder text for now) ----------
   * Delegated on document, so tooltips work both on the page AND inside
   * modal markup injected later into #modal-root. */
  const tipWrapOf = (target) =>
    target && target.closest ? target.closest(".tip-wrap") : null;
  document.addEventListener("mouseover", (e) => {
    const wrap = tipWrapOf(e.target);
    if (wrap) {
      const bubble = wrap.querySelector(".tip-bubble");
      if (bubble) bubble.classList.remove("hidden");
    }
  });
  document.addEventListener("mouseout", (e) => {
    const wrap = tipWrapOf(e.target);
    if (wrap && !wrap.contains(e.relatedTarget)) {
      const bubble = wrap.querySelector(".tip-bubble");
      if (bubble) bubble.classList.add("hidden");
    }
  });
  document.addEventListener("focusin", (e) => {
    const wrap = tipWrapOf(e.target);
    if (wrap) {
      const bubble = wrap.querySelector(".tip-bubble");
      if (bubble) bubble.classList.remove("hidden");
    }
  });
  document.addEventListener("focusout", (e) => {
    const wrap = tipWrapOf(e.target);
    if (wrap) {
      const bubble = wrap.querySelector(".tip-bubble");
      if (bubble) bubble.classList.add("hidden");
    }
  });
  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest(".tip-btn") : null;
    if (btn) {
      const bubble = btn.parentElement.querySelector(".tip-bubble");
      if (bubble) bubble.classList.toggle("hidden");
    }
  });

  /* ---------- Comments: sort top-level comments by vote count ----------
   * Every comment section is a <section aria-label="Comments"> (the
   * petition page uses aria-labelledby="comments-heading" instead).
   * On load, its top-level comments are ordered by vote count, highest
   * first; ties keep their original order (stable sort). Voting on a
   * comment re-sorts its section immediately — see the vote handler
   * below, which calls sortCommentsForRow(row) after updating the count.
   * Only the top-level comments move: each one is moved as a whole
   * (avatar + body), so the reply composer nested inside a comment
   * travels with its parent and is never sorted as a separate item.
   * The list is the element whose direct children are the comments:
   * the section itself on blog-post, or the thread container div
   * directly inside the section on the petition / PMS pages (found as
   * the nearest common ancestor of the section's votable comments).
   * A comment with no vote box (the poll comments) counts as 0 votes
   * and sorts last. Pages without a comment section are untouched. */
  const COMMENT_SECTION_SELECTOR =
    'section[aria-label="Comments"], section[aria-labelledby="comments-heading"]';

  function commentVotesOf(unit) {
    const row = unit.classList.contains("petition")
      ? unit
      : unit.querySelector(".petition");
    if (!row) return 0; // no vote box (poll comment) — counts as 0 votes
    const fromData = Number(row.dataset.votes);
    if (Number.isFinite(fromData)) return fromData;
    const countEl = row.querySelector(".vote-count");
    const fromText = countEl ? Number(countEl.textContent.trim()) : NaN;
    return Number.isFinite(fromText) ? fromText : 0;
  }

  function commentListOf(section) {
    const rows = Array.from(section.querySelectorAll(".petition"));
    if (rows.length === 0) return null;
    let list = rows[0].parentElement;
    for (const row of rows.slice(1)) {
      while (list && !list.contains(row)) list = list.parentElement;
    }
    return list;
  }

  // A direct child of the comment list is a top-level comment if it is
  // (or contains) a votable .petition, or contains a nested reply
  // composer (.comment-box). The new-comment composer at the top of
  // the section is itself a .comment-box with no .comment-box inside
  // it, so it is not matched; neither are the heading / divider.
  function isCommentUnit(el) {
    return (
      el.nodeType === 1 &&
      (el.classList.contains("petition") ||
        el.querySelector(".petition, .comment-box") !== null)
    );
  }

  function sortCommentsIn(section) {
    const list = commentListOf(section);
    if (!list) return;
    const items = Array.from(list.children).filter(isCommentUnit);
    if (items.length < 2) return;
    const sorted = items
      .map((el, index) => ({ el, index, votes: commentVotesOf(el) }))
      .sort((a, b) => b.votes - a.votes || a.index - b.index);
    sorted.forEach(({ el }) => list.appendChild(el));
  }

  function sortCommentsForRow(row) {
    const section = row.closest(COMMENT_SECTION_SELECTOR);
    if (section) sortCommentsIn(section);
  }

  document.querySelectorAll(COMMENT_SECTION_SELECTOR).forEach(sortCommentsIn);

  /* ---------- TownHall Voting petitions: sort by vote count ----------
   * Same pattern as the comment sorter above, but scoped to the voting
   * list inside #voting-section — which exists only on index.html and
   * townhall.html (index-linked.html is regenerated from index.html).
   * Member-profile / member-profile-voting-history also have a
   * #voting-list, but no #voting-section, so their readonly rows are
   * never re-ordered; neither is the single petition on
   * individual-petition-page.html nor the display rows on
   * roadmap / vote-history (no #voting-section there either).
   * On load the list is ordered highest-first; ties keep their
   * original order (stable sort). Voting on a petition re-sorts its
   * list immediately — see the vote handler below, which calls
   * sortPetitionsForRow(row) after updating the count.
   * Runs before the List.js init further down, so List.js parses the
   * items in their sorted order. */
  const PETITION_LIST_SELECTOR = "#voting-section #voting-list";

  function petitionVotesOf(row) {
    const fromData = Number(row.dataset.votes);
    if (Number.isFinite(fromData)) return fromData;
    const countEl = row.querySelector(".vote-count");
    const fromText = countEl ? Number(countEl.textContent.trim()) : NaN;
    return Number.isFinite(fromText) ? fromText : 0;
  }

  /* Fade a voting petition's count out, swap the number, fade it back
   * in — voting petitions only (index / townhall #voting-list). The
   * 300ms hold matches the 0.3s opacity transition in css/input.css,
   * so the new number is swapped while the count is fully faded out.
   * Comment votes keep the instant update (no fade). A pending fade
   * on the same row is cancelled first, so rapid clicks cannot leave
   * a stale number or a stuck fading class behind. */
  function fadeVoteCount(row, countEl, votes) {
    if (!row.closest(PETITION_LIST_SELECTOR)) {
      countEl.textContent = String(votes);
      return;
    }
    clearTimeout(row._voteCountFadeTimer);
    countEl.classList.add("vote-count-fading");
    row._voteCountFadeTimer = setTimeout(() => {
      countEl.textContent = String(votes);
      countEl.classList.remove("vote-count-fading");
    }, 300);
  }

  function sortPetitionsIn(list, animate) {
    if (!list) return;
    const items = Array.from(list.children).filter(
      (el) => el.nodeType === 1 && el.classList.contains("petition")
    );
    if (items.length < 2) return;
    const sorted = items
      .map((el, index) => ({ el, index, votes: petitionVotesOf(el) }))
      .sort((a, b) => b.votes - a.votes || a.index - b.index);
    // Nothing moved — re-appending would be a visual no-op.
    if (sorted.every(({ el }, i) => items[i] === el)) return;
    if (animate) {
      // Rows that change position fade out as they move, then fade
      // back in at their new spot (300ms hold = the 0.3s transition
      // in css/input.css). Rows that stay put are left alone.
      const moved = sorted.filter(({ el }, i) => items[i] !== el).map(({ el }) => el);
      moved.forEach((el) => el.classList.add("petition-moving"));
      sorted.forEach(({ el }) => list.appendChild(el));
      clearTimeout(list._petitionMoveTimer);
      list._petitionMoveTimer = setTimeout(() => {
        moved.forEach((el) => el.classList.remove("petition-moving"));
      }, 300);
    } else {
      sorted.forEach(({ el }) => list.appendChild(el));
    }
  }

  function sortPetitionsForRow(row) {
    const list = row.closest(PETITION_LIST_SELECTOR);
    if (list) sortPetitionsIn(list, true);
  }

  document.querySelectorAll(PETITION_LIST_SELECTOR).forEach((list) => sortPetitionsIn(list));

  /* ---------- Voting (interactive) ----------
   * Thumbs up increases the count by 1, thumbs down decreases it by 1.
   * Clicking the same button again removes the vote (reversing the
   * change); switching sides moves the count by 2.
   * Vote status: every vote item starts at "Incomplete" on a silver/grey
   * strip (markup: .vote-status). The first vote click on a row flips
   * that row's status to "COMPLETED" on the blue strip (bg-brand-dark);
   * any later click leaves it COMPLETED. Rows with class
   * .petition-readonly are display-only: their buttons are disabled
   * in the markup and never get handlers, so they stay Incomplete.
   * (Contract for all pages: the status div carries class .vote-status;
   * grey is bg-gray-200/bg-gray-300 with text-gray-600/text-gray-700.)
   * Vote buttons using the uploaded solid thumb icons carry
   * data-solid-thumb on their <svg>; those stay filled (currentColor)
   * in both states instead of going outline when idle. */
  const ACTIVE = ["border-brand-dark", "bg-brand-dark", "text-white"];
  const INACTIVE = ["border-gray-400", "bg-white", "text-black"];

  document.querySelectorAll(".petition:not(.petition-readonly)").forEach((row) => {
    const countEl = row.querySelector(".vote-count");
    const buttons = row.querySelectorAll(".vote-btn");
    if (!countEl || buttons.length === 0) return;

    const paint = (btn, isActive) => {
      btn.classList.remove(...(isActive ? INACTIVE : ACTIVE));
      btn.classList.add(...(isActive ? ACTIVE : INACTIVE));
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      const svg = btn.querySelector("svg");
      if (svg) {
        // Solid uploaded thumbs (data-solid-thumb) are filled shapes
        // with no stroke: they stay filled in both states and take
        // their colour from the button (black idle, white active).
        // Stroke thumbs keep the old outline-when-idle behaviour.
        svg.setAttribute(
          "fill",
          isActive || svg.hasAttribute("data-solid-thumb") ? "currentColor" : "none"
        );
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const dir = btn.dataset.vote; // "up" | "down"
        const current = row.dataset.userVote || "";
        let votes = Number(row.dataset.votes);

        if (current === dir) {
          votes += dir === "up" ? -1 : 1;
          row.dataset.userVote = "";
        } else {
          const delta = current === "" ? 1 : 2;
          votes += dir === "up" ? delta : -delta;
          row.dataset.userVote = dir;
        }
        row.dataset.votes = String(votes);
        // Voting petitions fade the count out, swap the number, fade
        // back in (fadeVoteCount); comment votes update instantly.
        // The sort below reads row.dataset.votes, not the displayed
        // text, so it is unaffected by the delayed text swap.
        fadeVoteCount(row, countEl, votes);
        buttons.forEach((b) => paint(b, b.dataset.vote === row.dataset.userVote));

        // First (and every) vote marks this item COMPLETED: grey strip
        // becomes the blue COMPLETED strip.
        const statusEl = row.querySelector(".vote-status");
        if (statusEl) {
          statusEl.textContent = "COMPLETED";
          statusEl.classList.remove("bg-gray-200", "bg-gray-300", "text-gray-600", "text-gray-700");
          statusEl.classList.add("bg-brand-dark", "text-white");
        }

        // Live comment re-sort: if this row is a comment, re-order its
        // section by the new vote counts (no-op anywhere else).
        sortCommentsForRow(row);

        // Live petition re-sort: if this row is a TownHall Voting
        // petition (index / townhall only), re-order its list by the
        // new vote counts (no-op anywhere else).
        sortPetitionsForRow(row);
      });
    });
  });

  /* ---------- Generic tabs: [data-tabs] ----------
   * Buttons carry data-tab="name"; panels carry data-panel="name". */
  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const buttons = Array.from(group.querySelectorAll("[data-tab]"));
    const panels = Array.from(group.querySelectorAll("[data-panel]"));
    if (buttons.length === 0 || panels.length === 0) return;
    const TAB_ACTIVE = ["border-gray-300", "bg-white", "font-bold"];
    const TAB_IDLE = ["border-transparent", "bg-transparent"];
    function setTab(name) {
      buttons.forEach((b) => {
        const on = b.dataset.tab === name;
        b.classList.remove(...(on ? TAB_IDLE : TAB_ACTIVE));
        b.classList.add(...(on ? TAB_ACTIVE : TAB_IDLE));
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      panels.forEach((p) => p.classList.toggle("hidden", p.dataset.panel !== name));
    }
    buttons.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
  });

  /* ---------- Pagination ----------
   * Clicking a page number or ">" swaps the content above it for the same
   * content as a temporary placeholder (re-render the same items) and
   * updates the active page state. Containers: .pagination, optionally
   * data-target="#list-id" for the list to re-render. */
  document.querySelectorAll(".pagination").forEach((nav) => {
    const pageBtns = Array.from(nav.querySelectorAll(".page-btn"));
    const nextBtn = nav.querySelector("[data-page-next]");
    const target = nav.dataset.target ? document.querySelector(nav.dataset.target) : null;
    let page = 1;
    const total = pageBtns.length || 4;

    function rerender() {
      if (!target) return;
      const items = Array.from(target.children);
      items.forEach((item) => target.appendChild(item));
      target.classList.remove("slide-in-right");
      void target.offsetWidth;
      target.classList.add("slide-in-right");
    }
    function paintPages() {
      pageBtns.forEach((btn) => {
        const isActive = Number(btn.dataset.page) === page;
        btn.classList.toggle("border-[#155282]", isActive);
        btn.classList.toggle("bg-[#155282]", isActive);
        btn.classList.toggle("font-semibold", isActive);
        btn.classList.toggle("text-white", isActive);
        btn.classList.toggle("border-gray-400", !isActive);
        btn.classList.toggle("bg-white", !isActive);
        btn.classList.toggle("text-black", !isActive);
        if (isActive) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      });
    }
    pageBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        page = Number(btn.dataset.page);
        paintPages();
        rerender();
      });
    });
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        page = (page % total) + 1;
        paintPages();
        rerender();
      });
    }
  });

  /* ---------- Sidebar Featured / Recent tabs ----------
   * Both tabs show the same placeholder articles; switching tabs only
   * re-orders the list (and repaints the active tab). The current tab
   * is tracked so clicking the already-active tab changes nothing. */
  const tabFeatured = document.getElementById("tab-featured");
  const tabRecent = document.getElementById("tab-recent");
  const articleList = document.getElementById("sidebar-articles");
  if (tabFeatured && tabRecent && articleList) {
    const TAB_ACTIVE = ["border-gray-300", "bg-white", "font-bold"];
    const TAB_IDLE = ["border-transparent", "bg-transparent"];
    let currentTab = "Featured";
    function setTab(tab) {
      const featured = tab === "Featured";
      tabFeatured.classList.remove(...(featured ? TAB_IDLE : TAB_ACTIVE));
      tabFeatured.classList.add(...(featured ? TAB_ACTIVE : TAB_IDLE));
      tabRecent.classList.remove(...(featured ? TAB_ACTIVE : TAB_IDLE));
      tabRecent.classList.add(...(featured ? TAB_IDLE : TAB_ACTIVE));
      tabFeatured.setAttribute("aria-selected", featured ? "true" : "false");
      tabRecent.setAttribute("aria-selected", featured ? "false" : "true");
      if (tab !== currentTab) {
        const items = Array.from(articleList.children);
        items.reverse();
        items.forEach((item) => articleList.appendChild(item));
        currentTab = tab;
      }
    }
    tabFeatured.addEventListener("click", () => setTab("Featured"));
    tabRecent.addEventListener("click", () => setTab("Recent"));
  }

  /* ---------- Search filtering with List.js ----------
   * Container: [data-listjs] with an id; input inside with class "search";
   * items carry the class named in data-value-names (comma separated,
   * default "title"). Only matching titles stay visible. */
  document.querySelectorAll("[data-listjs]").forEach((container) => {
    if (typeof window.List === "undefined" || !container.id) return;
    const names = (container.dataset.valueNames || "title").split(",").map((s) => s.trim());
    new window.List(container.id, { valueNames: names });
  });

  /* ---------- Calendars (flatpickr) ----------
   * Any input with data-flatpickr gets a calendar; the calendar icon
   * inside a wrapping .date-field also opens it. */
  document.querySelectorAll("input[data-flatpickr]").forEach((input) => {
    if (typeof window.flatpickr === "undefined") return;
    const picker = window.flatpickr(input, { dateFormat: "m/d/Y" });
    const field = input.closest(".date-field");
    const icon = field ? field.querySelector("[data-calendar-icon]") : null;
    if (icon) icon.addEventListener("click", () => picker.open());
  });

  /* ---------- Emoji dropdowns ----------
   * .emoji-btn toggles .emoji-menu; picking an emoji sets the button label
   * (and appends it to a nearby [data-emoji-target] input if present). */
  document.querySelectorAll(".emoji-btn").forEach((btn) => {
    const menu = btn.parentElement.querySelector(".emoji-menu");
    if (!menu) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      menu.classList.toggle("hidden");
    });
    menu.querySelectorAll("[data-emoji]").forEach((opt) => {
      opt.addEventListener("click", () => {
        const face = btn.querySelector(".emoji-face");
        if (face) face.textContent = opt.dataset.emoji;
        const target = btn.closest(".comment-box")?.querySelector("[data-emoji-target]");
        if (target) target.value = (target.value || "") + opt.dataset.emoji + " ";
        menu.classList.add("hidden");
      });
    });
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".emoji-wrap")) {
      document.querySelectorAll(".emoji-menu").forEach((m) => m.classList.add("hidden"));
    }
  });

  /* ---------- Star rating: grey by default, yellow on hover ----------
   * Markup order is 5→1 with the row reversed in CSS, so the stars up to
   * the hovered one are its DOM siblings AFTER it (j >= i). Hover paints
   * via .lit only (no CSS :hover rule) so hover and click agree;
   * mouseleave restores the clicked rating, or all grey when nothing
   * was clicked. */
  document.querySelectorAll(".star-rating").forEach((rating) => {
    const stars = Array.from(rating.querySelectorAll(".star"));
    const paint = (idx) => {
      stars.forEach((s, j) => s.classList.toggle("lit", idx >= 0 && j >= idx));
    };
    const selected = () => {
      const r = Number(rating.dataset.rating || 0);
      return r > 0 ? stars.length - r : -1;
    };
    stars.forEach((star, i) => {
      star.addEventListener("mouseenter", () => paint(i));
      star.addEventListener("mouseleave", () => paint(selected()));
      star.addEventListener("click", () => {
        rating.dataset.rating = String(stars.length - i);
        paint(i);
      });
    });
  });

  /* ---------- Collapsible sections: [data-collapse-toggle] ---------- */
  document.querySelectorAll("[data-collapse-toggle]").forEach((btn) => {
    const target = document.querySelector(btn.dataset.collapseToggle);
    if (!target) return;
    btn.addEventListener("click", () => {
      const collapsed = target.classList.toggle("hidden");
      const arrow = btn.querySelector(".collapse-arrow");
      if (arrow) arrow.style.transform = collapsed ? "rotate(-90deg)" : "rotate(0deg)";
      btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    });
  });

  /* ---------- Modal triggers (markup is injected by js/modals.js) ---------- */
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-modal-open]");
    if (trigger && window.TownhallModals) {
      e.preventDefault();
      window.TownhallModals.open(trigger.dataset.modalOpen);
    }
    const closer = e.target.closest("[data-modal-close]");
    if (closer && window.TownhallModals) {
      window.TownhallModals.close();
    }
    /* Meeting notes Print / Download (Round 15, front-end only): the modal
       is injected dynamically, so these are delegated too. Print opens the
       browser print dialog; Download saves the notes text as a .txt file. */
    if (e.target.closest("[data-print-notes]")) {
      window.print();
      return;
    }
    const downloadBtn = e.target.closest("[data-download-notes]");
    if (downloadBtn) {
      const panel = downloadBtn.closest(".modal-panel") || document;
      const title = panel.querySelector("h2");
      const subtitle = panel.querySelector("p");
      const notes = Array.from(panel.querySelectorAll("div.space-y-3 p"))
        .map((p) => p.textContent.trim())
        .filter(Boolean);
      const lines = [];
      if (title) lines.push(title.textContent.trim());
      if (subtitle) lines.push(subtitle.textContent.trim());
      if (notes.length) lines.push("", ...notes);
      const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "meeting-notes-2026-06-15.txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
  });
});
