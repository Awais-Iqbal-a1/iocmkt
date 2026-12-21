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

  function blogItem(article) {
    return (
      '<article class="blog-item">' +
        '<a class="blog-thumb" href="' + articleUrl(article.slug) + '" aria-label="' + esc(article.title) + '">' +
          (article.thumb || "📰") +
        "</a>" +
        "<div>" +
          '<span class="blog-tag">IOCMKT Blog</span>' +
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

    const eyebrow = document.getElementById("heroEyebrow");
    const title = document.getElementById("heroTitle");
    const excerpt = document.getElementById("heroExcerpt");
    const meta = document.getElementById("heroMeta");
    const link = document.getElementById("heroLink");

    if (eyebrow) eyebrow.textContent = "Featured — " + categoryName(featured.category);
    if (title) {
      title.innerHTML = esc(featured.title);
      document.title = featured.title + " — IOCMKT";
    }
    if (excerpt) excerpt.textContent = featured.excerpt;
    if (meta) {
      meta.innerHTML =
        '<span class="author">By ' + esc(authorName(featured.author)) + "</span>" +
        "<span>·</span><time>" + formatDate(featured.date) + "</time>" +
        "<span>·</span><span>" + featured.readTime + " min read</span>" +
        '<span>·</span><a href="' + categoryUrl(featured.category) + '" style="color:var(--accent);font-weight:700">' + esc(categoryName(featured.category)) + "</a>";
    }
    if (link) link.href = articleUrl(featured.slug);

    const latest = ARTICLES.filter(function (a) { return a.slug !== featured.slug; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6);
    const grid = document.getElementById("latestGrid");
    if (grid) grid.innerHTML = latest.map(articleCard).join("");

    const blogGrid = document.getElementById("blogGrid");
    if (blogGrid) {
      const posts = articlesByCategory("blog")
        .slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 4);
      blogGrid.innerHTML = posts.map(blogItem).join("");
    }

    const sections = document.getElementById("categorySections");
    if (sections) {
      sections.innerHTML = CATEGORIES.filter(function (c) { return c.slug !== "blog"; }).map(function (c) {
        const items = articlesByCategory(c.slug);
        if (!items.length) return "";
        return (
          '<div style="margin-bottom:44px">' +
            '<div class="section-head" style="margin-bottom:20px">' +
              "<h2 style='font-size:1.5rem'>" + esc(c.name) + "</h2>" +
              '<a class="section-link" href="' + categoryUrl(c.slug) + '">View all →</a>' +
            "</div>" +
            '<div class="article-grid cols-2">' + items.slice(0, 4).map(articleCard).join("") + "</div>" +
          "</div>"
        );
      }).join("");
    }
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
      ".section, .article-grid, .blog-grid, .page-hero, .newsletter, .article-header, .article-cover, .article-body-content, .cat-chips, .contact-grid"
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
    if (document.getElementById("heroTitle")) initHome();
    if (document.querySelector(".article-wrap")) initArticle();
    if (document.getElementById("catGrid")) initCategory();
    if (document.getElementById("searchGrid")) initSearch();
    initReveal();
  });
})();
