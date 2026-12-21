/* ============================================================
   IOCMKT — Frontend logic
   Renders all article content from data.js. When the backend is
   attached, swap the ARTICLES/CATEGORIES source for a JSON fetch.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Utilities ---------- */

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function articleUrl(slug) {
    return "article.html?slug=" + encodeURIComponent(slug);
  }

  function categoryUrl(slug) {
    return "category.html?cat=" + encodeURIComponent(slug);
  }

  function categoryName(slug) {
    const c = getCategory(slug);
    return c ? c.name : slug;
  }

  function authorName(slug) {
    const a = getAuthor(slug);
    return a ? a.name : slug;
  }

  /* ---------- Shared partials ---------- */

  function articleCard(article) {
    return (
      '<article class="article-card">' +
        '<a class="article-thumb" href="' + articleUrl(article.slug) + '" aria-label="' + esc(article.title) + '">' +
          '<span class="cat-tag">' + esc(categoryName(article.category)) + "</span>" +
          "<span>" + (article.thumb || "📰") + "</span>" +
        "</a>" +
        '<div class="article-body">' +
          "<h3><a href=\"" + articleUrl(article.slug) + '">' + esc(article.title) + "</a></h3>" +
          "<p>" + esc(article.excerpt) + "</p>" +
          '<div class="article-meta">' +
            '<span class="author">' + esc(authorName(article.author)) + "</span>" +
            "<span>·</span>" +
            "<time>" + formatDate(article.date) + "</time>" +
            "<span>·</span>" +
            "<span>" + article.readTime + " min read</span>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  var CAT_STYLE = {
    business:   { emoji: "💼", bg: "linear-gradient(135deg,#16304f,#0b1f3a)" },
    technology: { emoji: "💻", bg: "linear-gradient(135deg,#0e9f8a,#0a5f52)" },
    lifestyle:  { emoji: "☕", bg: "linear-gradient(135deg,#e07b1f,#a34d10)" },
    health:     { emoji: "❤️", bg: "linear-gradient(135deg,#e0457b,#8f2350)" },
    law:        { emoji: "⚖️", bg: "linear-gradient(135deg,#7c5cff,#4b2fb0)" },
    blog:       { emoji: "✍️", bg: "linear-gradient(135deg,#e07b1f,#e0457b)" },
  };

  function catCard(c) {
    var st = CAT_STYLE[c.slug] || { emoji: "📰", bg: "linear-gradient(135deg,#16304f,#0b1f3a)" };
    var n = articlesByCategory(c.slug).length;
    return (
      '<a class="cat-card" href="' + categoryUrl(c.slug) + '">' +
        '<span class="cc-bg" style="background:' + st.bg + '"></span>' +
        '<span class="cc-go" aria-hidden="true">↗</span>' +
        '<span class="cc-emoji" aria-hidden="true">' + st.emoji + "</span>" +
        "<h3>" + esc(c.name) + "</h3>" +
        '<span class="cc-count">' + n + " article" + (n === 1 ? "" : "s") + "</span>" +
      "</a>"
    );
  }

  function insightRow(a) {
    return (
      '<a class="insight-row" href="' + articleUrl(a.slug) + '">' +
        '<div class="ir-meta">' +
          '<div class="ir-cat">' + esc(categoryName(a.category)) + "</div>" +
          '<div class="ir-date">' + formatDate(a.date) + " · " + a.readTime + " min read</div>" +
        "</div>" +
        "<div>" +
          "<h3>" + esc(a.title) + "</h3>" +
          '<p class="ir-excerpt">' + esc(a.excerpt) + "</p>" +
        "</div>" +
        '<div class="ir-thumb" aria-hidden="true">' + (a.thumb || "📰") + "</div>" +
      "</a>"
    );
  }

  function writerCard(a) {
    var initials = a.name.split(" ").map(function (w) { return w.charAt(0); }).slice(0, 2).join("").toUpperCase();
    return (
      '<div class="writer-card">' +
        '<div class="writer-avatar" aria-hidden="true">' + esc(initials) + "</div>" +
        "<h3>" + esc(a.name) + "</h3>" +
        '<div class="role">' + esc(a.role) + "</div>" +
      "</div>"
    );
  }

  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target)) return;
    var dur = 1300, start = null;
    function tick(now) {
      if (!start) start = now;
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Global chrome ---------- */

  function initChrome() {
    document.getElementById("todayDate").textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    document.getElementById("year").textContent = new Date().getFullYear();

    const footerCats = document.getElementById("footerCats");
    if (footerCats) {
      footerCats.innerHTML = CATEGORIES.map(function (c) {
        return '<li><a href="' + categoryUrl(c.slug) + '">' + esc(c.name) + "</a></li>";
      }).join("");
    }

    // Mobile menu
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");
    if (menuToggle && navLinks) {
      menuToggle.addEventListener("click", function () {
        const open = navLinks.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", String(open));
        menuToggle.textContent = open ? "✕" : "☰";
      });
      navLinks.addEventListener("click", function (e) {
        if (e.target.tagName === "A") {
          navLinks.classList.remove("open");
          menuToggle.setAttribute("aria-expanded", "false");
          menuToggle.textContent = "☰";
        }
      });
    }

    // Search overlay
    const overlay = document.getElementById("searchOverlay");
    const toggle = document.getElementById("searchToggle");
    const close = document.getElementById("searchClose");
    const input = document.getElementById("searchInput");
    const results = document.getElementById("searchResults");
    const form = document.getElementById("searchForm");

    if (overlay && toggle) {
      toggle.addEventListener("click", function () {
        overlay.classList.add("open");
        setTimeout(function () { input && input.focus(); }, 50);
      });
    }
    if (close) close.addEventListener("click", function () { overlay.classList.remove("open"); });
    if (overlay) {
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) overlay.classList.remove("open");
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") overlay && overlay.classList.remove("open");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        overlay && overlay.classList.add("open");
      }
    });

    function runSearch() {
      if (!input || !results) return;
      const q = input.value.trim().toLowerCase();
      if (!q) { results.innerHTML = ""; return; }
      const hits = ARTICLES.filter(function (a) {
        return [a.title, a.excerpt, a.category, a.tags.join(" "), a.content.replace(/<[^>]*>/g, " ")]
          .join(" ").toLowerCase().includes(q);
      }).slice(0, 8);
      results.innerHTML = hits.length
        ? hits.map(function (a) {
            return '<a href="' + articleUrl(a.slug) + '">' + esc(a.title) +
              "<small>" + esc(categoryName(a.category)) + " · " + formatDate(a.date) + "</small></a>";
          }).join("")
        : "<p style='padding:12px 6px;color:var(--muted)'>No articles found for \"" + esc(q) + "\".</p>";
    }

    if (input) input.addEventListener("input", runSearch);
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (input && input.value.trim()) window.location.href = "search.html?q=" + encodeURIComponent(input.value.trim());
    });

    // Tricolor scroll progress bar
    const progress = document.getElementById("scrollProgress");
    if (progress) {
      const updateProgress = function () {
        const el = document.documentElement;
        const max = el.scrollHeight - el.clientHeight;
        progress.style.width = (max > 0 ? (el.scrollTop / max) * 100 : 0) + "%";
      };
      window.addEventListener("scroll", updateProgress, { passive: true });
      window.addEventListener("resize", updateProgress);
      updateProgress();
    }
  }

  /* ---------- Homepage ---------- */

  function initHome() {
    const featured = ARTICLES.find(function (a) { return a.featured; }) || ARTICLES[0];
    if (!featured) return;

    // Flagship featured card
    const fc = document.getElementById("featuredCard");
    if (fc) {
      fc.innerHTML =
        '<div class="fc-visual" aria-hidden="true">' + (featured.thumb || "📰") + "</div>" +
        '<div class="fc-body">' +
          '<span class="fc-tag">' + esc(categoryName(featured.category)) + " — Flagship</span>" +
          '<h3><a href="' + articleUrl(featured.slug) + '">' + esc(featured.title) + "</a></h3>" +
          "<p>" + esc(featured.excerpt) + "</p>" +
          '<div class="fc-meta">' +
            '<span class="author">By ' + esc(authorName(featured.author)) + "</span>" +
            "<span>·</span><time>" + formatDate(featured.date) + "</time>" +
            "<span>·</span><span>" + featured.readTime + " min read</span>" +
          "</div>" +
          '<div class="fc-actions"><a class="btn btn-accent" href="' + articleUrl(featured.slug) + '">Read the full story →</a></div>' +
        "</div>";
    }

    // Hero stat counters
    const stats = document.getElementById("heroStats");
    if (stats) {
      const tagCount = new Set();
      ARTICLES.forEach(function (a) {
        a.tags.forEach(function (t) { tagCount.add(t.toLowerCase()); });
      });
      stats.innerHTML =
        '<div class="stat"><strong data-count="' + ARTICLES.length + '">0</strong><span>Articles</span></div>' +
        '<div class="stat"><strong data-count="' + CATEGORIES.length + '">0</strong><span>Sections</span></div>' +
        '<div class="stat"><strong data-count="' + tagCount.size + '">0</strong><span>Topics tagged</span></div>' +
        '<div class="stat"><strong>100%</strong><span>Free to read</span></div>';

      if ("IntersectionObserver" in window &&
          !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.querySelectorAll("[data-count]").forEach(animateCount);
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.4 });
        io.observe(stats);
      } else {
        stats.querySelectorAll("[data-count]").forEach(function (el) {
          el.textContent = el.getAttribute("data-count");
        });
      }
    }

    // Section cards
    const catCards = document.getElementById("catCards");
    if (catCards) catCards.innerHTML = CATEGORIES.map(catCard).join("");

    // Insights list — latest stories, featured excluded
    const insightList = document.getElementById("insightList");
    if (insightList) {
      const items = ARTICLES.filter(function (a) { return a.slug !== featured.slug; })
        .sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6);
      insightList.innerHTML = items.map(insightRow).join("");
    }

    // Writers
    const writerRow = document.getElementById("writerRow");
    if (writerRow) writerRow.innerHTML = AUTHORS.map(writerCard).join("");
  }

  /* ---------- Article page ---------- */

  function initArticle() {
    const slug = new URLSearchParams(location.search).get("slug") || "";
    const article = getArticle(slug);
    const wrap = document.querySelector(".article-wrap");
    if (!wrap) return;

    // Active nav state
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === categoryUrl(article ? article.category : ""));
    });

    if (!article) {
      wrap.innerHTML =
        '<div class="empty-state"><h2>Article not found</h2>' +
        '<p>The story you are looking for does not exist or has moved.</p>' +
        '<p style="margin-top:16px"><a class="btn btn-primary" href="index.html">Back to homepage</a></p></div>';
      return;
    }

    document.title = article.title + " — IOCMKT";

    const related = ARTICLES.filter(function (a) {
      return a.slug !== article.slug && (a.category === article.category || a.tags.some(function (t) { return article.tags.includes(t); }));
    }).slice(0, 3);

    wrap.innerHTML =
      '<header class="article-header">' +
        '<a class="cat" href="' + categoryUrl(article.category) + '">' + esc(categoryName(article.category)) + "</a>" +
        "<h1>" + esc(article.title) + "</h1>" +
        '<div class="article-byline">' +
          '<span class="author">By ' + esc(authorName(article.author)) + "</span>" +
          "<span>·</span><time>" + formatDate(article.date) + "</time>" +
          "<span>·</span><span>" + article.readTime + " min read</span>" +
        "</div>" +
      "</header>" +
      '<div class="article-cover" aria-hidden="true">' + (article.thumb || "📰") + "</div>" +
      '<div class="article-body-content">' + article.content + "</div>" +
      '<div class="article-tags">' + article.tags.map(function (t) {
        return '<a href="search.html?q=' + encodeURIComponent(t) + '">#' + esc(t) + "</a>";
      }).join("") + "</div>" +
      (related.length
        ? '<section style="margin-top:56px;border-top:1px solid var(--line);padding-top:40px">' +
            '<div class="section-head"><h2 style="font-size:1.5rem">More stories</h2></div>' +
            '<div class="article-grid">' + related.map(articleCard).join("") + "</div>" +
          "</section>"
        : "");
  }

  /* ---------- Category page ---------- */

  function initCategory() {
    const slug = new URLSearchParams(location.search).get("cat") || "";
    const cat = getCategory(slug);
    const grid = document.getElementById("catGrid");
    const heading = document.getElementById("catHeading");
    const chips = document.getElementById("catChips");
    if (!grid) return;
    if (slug && !cat) {
      grid.innerHTML = '<div class="empty-state"><h2>Category not found</h2><p><a href="index.html">Back to homepage</a></p></div>';
      return;
    }

    const items = cat ? articlesByCategory(cat.slug) : ARTICLES.slice();
    document.title = (cat ? cat.name : "All Stories") + " — IOCMKT";
    if (heading) heading.innerHTML = (cat ? cat.name : "All Stories") + " <span style='color:var(--muted);font-size:0.5em;font-family:var(--font-sans);font-weight:500'> — " + items.length + " stories</span>";
    if (chips) {
      chips.innerHTML = ["All"].concat(CATEGORIES.map(function (c) { return c.name; })).map(function (name, i) {
        const cslug = i === 0 ? "" : CATEGORIES[i - 1].slug;
        const active = i === 0 ? !cat : cslug === (cat && cat.slug);
        return '<a class="cat-chip' + (active ? " active" : "") + '" href="' +
          (i === 0 ? "category.html" : categoryUrl(cslug)) + '">' + esc(name) + "</a>";
      }).join("");
    }
    grid.innerHTML = items.length ? items.map(articleCard).join("") :
      '<div class="empty-state" style="grid-column:1/-1"><h2>No stories yet</h2><p>Articles in this section are on the way.</p></div>';
  }

  /* ---------- Search page ---------- */

  function initSearch() {
    const q = new URLSearchParams(location.search).get("q") || "";
    const input = document.getElementById("pageSearch");
    const grid = document.getElementById("searchGrid");
    const count = document.getElementById("resultCount");
    if (input) input.value = q;
    if (!grid) return;

    function render() {
      const query = (input ? input.value : q).trim().toLowerCase();
      const hits = query
        ? ARTICLES.filter(function (a) {
            return [a.title, a.excerpt, categoryName(a.category), authorName(a.author), a.tags.join(" "), a.content.replace(/<[^>]*>/g, " ")]
              .join(" ").toLowerCase().includes(query);
          })
        : ARTICLES.slice();
      if (count) count.textContent = query ? hits.length + ' result' + (hits.length === 1 ? "" : "s") + ' for "' + query + '"' : ARTICLES.length + " articles";
      grid.innerHTML = hits.length ? hits.map(articleCard).join("") :
        '<div class="empty-state" style="grid-column:1/-1"><h2>No results</h2><p>Try a different keyword.</p></div>';
    }

    if (input) {
      let t;
      input.addEventListener("input", function () {
        clearTimeout(t);
        t = setTimeout(render, 250);
      });
    }
    render();
  }

  /* ---------- Newsletter ---------- */

  function initNewsletter() {
    const form = document.getElementById("newsletterForm");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const btn = form.querySelector("button");
      btn.textContent = "Subscribed ✓";
      btn.disabled = true;
      form.reset();
      // TODO: POST to backend /api/subscribe when attached
    });
  }

  /* ---------- Scroll reveal animations ---------- */

  function initReveal() {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var targets = document.querySelectorAll(
      ".section, .article-grid, .blog-grid, .page-hero, .newsletter, .article-header, .article-cover, .article-body-content, .cat-chips, .contact-grid, .cat-card, .insight-row, .writer-card, .featured-card"
    );
    if (!targets.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

    var perParent = {};
    targets.forEach(function (el) {
      var key = el.parentElement;
      var n = perParent[key] = (perParent[key] || 0);
      perParent[key] = n + 1;
      el.classList.add("reveal");
      if (n > 0) el.classList.add("reveal-d" + Math.min(n, 3));
      io.observe(el);
    });
  }

  /* ---------- Boot ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    initChrome();
    initNewsletter();
    if (document.getElementById("featuredCard")) initHome();
    if (document.querySelector(".article-wrap")) initArticle();
    if (document.getElementById("catGrid")) initCategory();
    if (document.getElementById("searchGrid")) initSearch();
    initReveal();
  });
})();
