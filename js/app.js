/* CampusConnect prototype: pages and behaviour.
   Each page is drawn by a render function. The part of the address after # picks the page,
   for example #browse or #book-b3. */
(function () {
  "use strict";

  var D = window.CC_DATA;
  var S = window.CC_STORE;
  var app = document.getElementById("app");

  // Things the current visitor has typed or chosen, kept while they move between pages
  var ui = {
    query: "",
    sort: "newest",
    filters: emptyFilters(),
    auth: { step: "email", email: "", code: "", tries: 0 },
    afterLogin: "",
    sellPhotos: [],
    sellDraft: null
  };

  function emptyFilters() {
    return { type: "all", category: "all", branch: "all", year: "all", sem: "all", condition: "all", maxPrice: "" };
  }

  /* ------------------------------------------------------------------ helpers */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function money(n) { return "₹" + Number(n).toLocaleString("en-IN"); }

  function timeAgo(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    var h = Math.round(m / 60);
    if (h < 24) return h + " h ago";
    var d = Math.round(h / 24);
    return d === 1 ? "yesterday" : d + " days ago";
  }

  function firstName(name) { return String(name).trim().split(/\s+/)[0]; }
  function initials(name) {
    return String(name).trim().split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join("");
  }
  function yearLabel(id) {
    if (id === "Any") return "Any year";
    var y = D.years.find(function (x) { return x.id === id; });
    return y ? y.label : id;
  }
  function semLabel(sem) { return sem === "Any" ? "Any semester" : "Sem " + sem; }
  function condition(id) { return D.conditions.find(function (c) { return c.id === id; }); }

  function me() {
    var db = S.db();
    return db.users.find(function (u) { return u.id === db.currentUserId; }) || null;
  }
  function userById(id) { return S.db().users.find(function (u) { return u.id === id; }) || null; }
  function listingById(id) { return S.db().listings.find(function (l) { return l.id === id; }) || null; }
  function chatById(id) { return S.db().chats.find(function (c) { return c.id === id; }) || null; }

  function activeListings() {
    return S.db().listings
      .filter(function (l) { return l.status === "active"; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function persist() {
    if (!S.save()) toast("This browser isn't saving data, so changes will be lost when you close the page.");
  }

  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2800);
  }

  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  /* ------------------------------------------------------------------ book covers, prices and cards */
  var COVER_COLOURS = ["#2448b8", "#1d6b57", "#8a3b12", "#5b3a8c", "#0f6c8a", "#7a2244", "#3d5a1e", "#7a5a00"];
  function coverColour(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return COVER_COLOURS[h % COVER_COLOURS.length];
  }

  function coverHTML(l, big) {
    if (l.photos && l.photos.length) {
      return '<img class="cover-img" src="' + esc(l.photos[0]) + '" alt="Photo of ' + esc(l.title) + '">';
    }
    return '<div class="cover' + (big ? " cover-big" : "") + '" style="--cover:' + coverColour(l.subject + l.title) + '" aria-hidden="true">' +
      '<span class="cover-kind">' + (l.category === "material" ? "Study material" : esc(l.subject)) + "</span>" +
      '<span class="cover-title">' + esc(l.title) + "</span>" +
      '<span class="cover-author">' + esc(l.author) + "</span></div>";
  }

  function priceHTML(l) {
    if (l.type === "free") return '<span class="price free">Free</span>';
    if (l.type === "swap") return '<span class="price swap">Swap</span>';
    return '<span class="price">' + money(l.price) + "</span>";
  }

  function whereHTML(l) {
    var parts = [];
    parts.push(yearLabel(l.year).replace(/ \(.*\)/, ""));
    parts.push(semLabel(l.sem));
    parts.push(l.branch === "All branches" ? "All branches" : l.branch);
    return parts.map(esc).join(" · ");
  }

  function cardHTML(l) {
    var c = condition(l.condition);
    var status = l.status !== "active" ? '<span class="status-flag">' + statusLabel(l) + "</span>" : "";
    return '<a class="card" href="#book-' + esc(l.id) + '" data-id="' + esc(l.id) + '">' +
      '<div class="card-cover">' + coverHTML(l) + '<span class="stamp">' + esc(c.label) + "</span>" + status + "</div>" +
      '<div class="card-body">' +
      '<div class="card-top">' + priceHTML(l) + (l.type === "sell" && l.negotiable ? '<span class="pill">Negotiable</span>' : "") + "</div>" +
      '<h3 class="card-title">' + esc(l.title) + "</h3>" +
      (l.author ? '<p class="card-meta">' + esc(l.author) + "</p>" : "") +
      '<p class="card-meta">' + whereHTML(l) + "</p>" +
      '<p class="card-foot">' + esc(timeAgo(l.createdAt)) + " · " + esc(l.meetup) + "</p>" +
      "</div></a>";
  }

  function statusLabel(l) {
    if (l.status === "sold") return "Sold";
    if (l.status === "swapped") return "Swapped";
    if (l.status === "given") return "Given away";
    return "Active";
  }

  function gridHTML(list, emptyText) {
    if (!list.length) return '<p class="empty">' + esc(emptyText) + "</p>";
    return '<div class="grid">' + list.map(cardHTML).join("") + "</div>";
  }

  /* ------------------------------------------------------------------ routing */
  var LOGIN_ONLY = ["home", "sell", "chats", "my-books"];

  function route() {
    var u = me();
    var hash = location.hash.replace(/^#/, "") || (u ? "home" : "welcome");
    var m;
    if (!u && (LOGIN_ONLY.indexOf(hash) >= 0 || /^chat-/.test(hash))) {
      ui.afterLogin = hash === "home" ? "" : hash;
      renderWelcome(hash === "home" ? "" : "Log in with your college email to continue.");
    } else if (hash === "welcome") renderWelcome();
    else if (hash === "home") renderHome();
    else if (hash === "browse") renderBrowse();
    else if (hash === "sell") renderSell();
    else if (hash === "chats") renderChats();
    else if (hash === "my-books") renderMyBooks();
    else if ((m = /^book-([\w-]+)$/.exec(hash))) renderBook(m[1]);
    else if ((m = /^chat-([\w-]+)$/.exec(hash))) renderChat(m[1]);
    else renderNotFound("We couldn't find that page.");
    updateNav(hash);
    window.scrollTo(0, 0);
  }

  function updateNav(hash) {
    var u = me();
    $$(".nav a").forEach(function (a) {
      var target = a.getAttribute("href").slice(1);
      var on = hash === target || (target === "browse" && /^book-/.test(hash)) || (target === "chats" && /^chat-/.test(hash));
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    var chip = document.getElementById("user-chip");
    if (u) {
      chip.href = "#my-books";
      chip.innerHTML = '<span class="avatar" aria-hidden="true">' + esc(initials(u.name)) + '</span><span class="chip-name">' + esc(firstName(u.name)) + "</span>";
      chip.setAttribute("aria-label", "My books and profile");
    } else {
      chip.href = "#welcome";
      chip.textContent = "Log in";
      chip.removeAttribute("aria-label");
    }
    var unread = u ? S.db().chats.filter(function (c) { return (c.buyerId === u.id || c.sellerId === u.id) && c.unreadFor === u.id; }).length : 0;
    var badge = document.getElementById("chat-badge");
    badge.textContent = unread;
    badge.hidden = unread === 0;
  }

  function renderNotFound(msg) {
    app.innerHTML = '<section class="page narrow"><h1>Not found</h1><p class="lead">' + esc(msg) + '</p><p><a class="btn" href="#browse">Browse books</a></p></section>';
  }

  /* ------------------------------------------------------------------ welcome and sign-up */
  function isCollegeEmail(email) {
    var m = /^[^\s@]+@([a-z0-9.-]+)$/i.exec(String(email).trim());
    if (!m) return false;
    var dom = m[1].toLowerCase();
    return dom === D.college.domain || dom.slice(-(D.college.domain.length + 1)) === "." + D.college.domain;
  }

  function yearOptions(selected, withAny) {
    return (withAny ? '<option value="Any"' + (selected === "Any" ? " selected" : "") + ">Any year</option>" : "") +
      D.years.map(function (y) {
        return '<option value="' + y.id + '"' + (selected === y.id ? " selected" : "") + ">" + esc(y.label) + "</option>";
      }).join("");
  }
  function semOptions(yearId, selected, withAny) {
    var y = D.years.find(function (x) { return x.id === yearId; });
    var sems = y ? y.sems : [1, 2, 3, 4, 5, 6, 7, 8];
    return (withAny ? '<option value="Any"' + (String(selected) === "Any" ? " selected" : "") + ">Any semester</option>" : "") +
      sems.map(function (s) {
        return '<option value="' + s + '"' + (String(selected) === String(s) ? " selected" : "") + ">Semester " + s + "</option>";
      }).join("");
  }
  function branchOptions(selected, withAll) {
    return (withAll ? '<option value="All branches"' + (selected === "All branches" ? " selected" : "") + ">All branches</option>" : "") +
      D.branches.map(function (b) {
        return '<option value="' + esc(b) + '"' + (selected === b ? " selected" : "") + ">" + esc(b) + "</option>";
      }).join("");
  }

  function authHTML(note) {
    var a = ui.auth;
    var head = note ? '<p class="note" role="note">' + esc(note) + "</p>" : "";
    if (a.step === "otp") {
      return head +
        '<form id="otp-form" novalidate>' +
        '<h2 class="auth-title">Check your email</h2>' +
        '<p class="muted">We sent a 6-digit code to <strong>' + esc(a.email) + "</strong>.</p>" +
        '<p class="demo-box">Demo code <code id="demo-otp">' + esc(a.code) + '</code><span>The real site will email this code. The prototype shows it here.</span></p>' +
        '<label for="otp">6-digit code</label>' +
        '<input id="otp" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="otp-error">' +
        '<p class="field-error" id="otp-error" hidden></p>' +
        '<div class="row"><button class="btn primary" type="submit">Verify</button>' +
        '<button class="btn ghost" type="button" id="change-email">Change email</button></div></form>';
    }
    if (a.step === "profile") {
      return head +
        '<form id="profile-form" novalidate>' +
        '<h2 class="auth-title">Tell us about you</h2>' +
        '<p class="muted">This helps us show books for your year and semester.</p>' +
        '<label for="name">Full name</label><input id="name" name="name" autocomplete="name" aria-describedby="name-error">' +
        '<p class="field-error" id="name-error" hidden></p>' +
        '<label for="branch">Branch</label><select id="branch" name="branch">' + branchOptions("Computer") + "</select>" +
        '<div class="two"><div><label for="year">Year</label><select id="year" name="year">' + yearOptions("FY") + "</select></div>" +
        '<div><label for="sem">Semester</label><select id="sem" name="sem">' + semOptions("FY", 1) + "</select></div></div>" +
        '<button class="btn primary wide" type="submit">Create account</button></form>';
    }
    return head +
      '<form id="email-form" novalidate>' +
      '<h2 class="auth-title">Join with your college email</h2>' +
      '<p class="muted">Only students with an @' + esc(D.college.domain) + " email can buy, sell or chat.</p>" +
      '<label for="email">College email</label>' +
      '<input id="email" name="email" type="email" autocomplete="email" placeholder="yourname@' + esc(D.college.domain) + '" value="' + esc(a.email) + '" aria-describedby="email-error">' +
      '<p class="field-error" id="email-error" hidden></p>' +
      '<button class="btn primary wide" type="submit">Send code</button></form>';
  }

  function showError(id, msg) {
    var el = document.getElementById(id);
    el.textContent = msg;
    el.hidden = !msg;
    var input = document.querySelector('[aria-describedby="' + id + '"]');
    if (input) {
      if (msg) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function renderWelcome(note) {
    if (me()) { go("#home"); return; }
    var recent = activeListings().slice(0, 4);
    app.innerHTML =
      '<section class="hero">' +
      '<div class="hero-text">' +
      '<p class="eyebrow">For ' + esc(D.college.name) + " students only</p>" +
      "<h1>Pass your books on to the next batch.</h1>" +
      '<p class="lead">Buy, sell and swap used textbooks, lab kits and calculators with students of your own college. Meet on campus. No shipping, no strangers.</p>' +
      '<ul class="ticks"><li>Every account is a verified college email</li><li>Filter by branch, year and semester</li><li>Chat here, then meet at the library or canteen</li></ul>' +
      "</div>" +
      '<div class="panel auth" id="auth">' + authHTML(note) + "</div>" +
      "</section>" +
      '<section class="section"><div class="section-head"><h2>Recently added</h2><a href="#browse">Browse all</a></div>' +
      gridHTML(recent, "No books listed yet.") +
      '<p class="sample-note">These are sample listings made for the prototype.</p></section>' +
      '<section class="section steps"><h2>How it works</h2><ol class="step-list">' +
      "<li><strong>Sign up with your college email</strong><span>A one-time code proves you are a student here.</span></li>" +
      "<li><strong>List or find a book</strong><span>Sell, swap or give away. Search by subject, semester or ISBN.</span></li>" +
      "<li><strong>Chat and meet on campus</strong><span>Agree on a price in the chat, check the book, then pay in person.</span></li>" +
      "</ol></section>";
    bindAuth(note);
  }

  function bindAuth(note) {
    var box = document.getElementById("auth");
    box.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = ui.auth;
      if (e.target.id === "email-form") {
        var email = $("#email").value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError("email-error", "Enter a valid email address, like yourname@" + D.college.domain + ".");
        if (!isCollegeEmail(email)) return showError("email-error", "Use your college email ending in @" + D.college.domain + ". Personal emails like Gmail can't join.");
        a.email = email.toLowerCase();
        a.code = String(Math.floor(100000 + Math.random() * 900000));
        a.tries = 0;
        a.step = "otp";
        box.innerHTML = authHTML(note);
        $("#otp").focus();
      } else if (e.target.id === "otp-form") {
        var code = $("#otp").value.trim();
        if (!/^\d{6}$/.test(code)) return showError("otp-error", "Enter the 6-digit code.");
        if (code !== a.code) {
          a.tries += 1;
          return showError("otp-error", "That code doesn't match. Check it and try again." + (a.tries >= 3 ? " You can also change the email." : ""));
        }
        var db = S.db();
        var existing = db.users.find(function (u) { return u.email === a.email; });
        if (existing) {
          db.currentUserId = existing.id;
          persist();
          finishLogin("Welcome back, " + firstName(existing.name) + ".");
        } else {
          a.step = "profile";
          box.innerHTML = authHTML(note);
          bindYearSem($("#year"), $("#sem"), false);
          $("#name").focus();
        }
      } else if (e.target.id === "profile-form") {
        var name = $("#name").value.trim().replace(/\s+/g, " ");
        if (name.length < 2) return showError("name-error", "Enter your name as other students will see it.");
        var db2 = S.db();
        var user = {
          id: S.newId("u"), name: name, email: a.email, branch: $("#branch").value,
          year: $("#year").value, sem: Number($("#sem").value), verified: true, joinedAt: Date.now()
        };
        db2.users.push(user);
        db2.currentUserId = user.id;
        persist();
        finishLogin("Welcome to CampusConnect, " + firstName(name) + ".");
      }
    });
    box.addEventListener("click", function (e) {
      if (e.target.id === "change-email") {
        ui.auth.step = "email";
        box.innerHTML = authHTML(note);
        $("#email").focus();
      }
    });
  }

  function finishLogin(msg) {
    ui.auth = { step: "email", email: "", code: "", tries: 0 };
    var next = ui.afterLogin ? "#" + ui.afterLogin : "#home";
    ui.afterLogin = "";
    toast(msg);
    go(next);
  }

  function bindYearSem(yearSel, semSel, withAny) {
    yearSel.addEventListener("change", function () {
      semSel.innerHTML = semOptions(yearSel.value, withAny ? "Any" : "", withAny);
    });
  }

  /* ------------------------------------------------------------------ home */
  function renderHome() {
    var u = me();
    var all = activeListings();
    var forYou = all.filter(function (l) {
      return l.sellerId !== u.id && (l.year === u.year || l.year === "Any") && (String(l.sem) === String(u.sem) || l.sem === "Any");
    }).slice(0, 4);
    var free = all.filter(function (l) { return l.type === "free"; }).slice(0, 4);
    app.innerHTML =
      '<section class="welcome-band">' +
      '<p class="eyebrow">' + esc(yearLabel(u.year)) + " · " + esc(semLabel(u.sem)) + " · " + esc(u.branch) + "</p>" +
      "<h1>Hi " + esc(firstName(u.name)) + ", what do you need this semester?</h1>" +
      '<form class="search" id="home-search" role="search">' +
      '<label class="sr-only" for="home-q">Search books</label>' +
      '<input id="home-q" type="search" placeholder="Search by title, author, subject or ISBN">' +
      '<button class="btn primary" type="submit">Search</button></form>' +
      '<div class="quick" id="quick">' +
      '<button class="chip" type="button" data-quick="mysem">Books for ' + esc(semLabel(u.sem)) + "</button>" +
      '<button class="chip" type="button" data-quick="swap">Swaps</button>' +
      '<button class="chip" type="button" data-quick="free">Free for juniors</button>' +
      '<button class="chip" type="button" data-quick="material">Calculators and kits</button>' +
      "</div></section>" +
      '<section class="section"><div class="section-head"><h2>For your semester</h2><button class="link" type="button" data-quick="mysem">See all</button></div>' +
      gridHTML(forYou, "Nothing listed for your semester yet. Check back soon, or ask seniors in your branch.") + "</section>" +
      '<section class="section"><div class="section-head"><h2>Recently added</h2><a href="#browse">Browse all</a></div>' +
      gridHTML(all.slice(0, 8), "No books listed yet.") + "</section>" +
      (free.length ? '<section class="section"><div class="section-head"><h2>Free for juniors</h2><button class="link" type="button" data-quick="free">See all</button></div>' + gridHTML(free, "") + "</section>" : "");

    $("#home-search").addEventListener("submit", function (e) {
      e.preventDefault();
      ui.query = $("#home-q").value.trim();
      ui.filters = emptyFilters();
      go("#browse");
    });
    $$("[data-quick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = emptyFilters();
        var q = b.getAttribute("data-quick");
        if (q === "mysem") { f.year = u.year; f.sem = String(u.sem); }
        if (q === "swap") f.type = "swap";
        if (q === "free") f.type = "free";
        if (q === "material") f.category = "material";
        ui.filters = f;
        ui.query = "";
        go("#browse");
      });
    });
  }

  /* ------------------------------------------------------------------ browse and search */
  function filtered() {
    var q = ui.query.trim().toLowerCase();
    var words = q ? q.split(/\s+/) : [];
    var digits = q.replace(/[^0-9x]/gi, "");
    var f = ui.filters;
    var list = activeListings().filter(function (l) {
      if (words.length) {
        var hay = [l.title, l.author, l.subject, l.isbn, l.description].join(" ").toLowerCase();
        var isbnMatch = digits.length >= 10 && String(l.isbn).replace(/[^0-9x]/gi, "") === digits;
        var textMatch = words.every(function (w) { return hay.indexOf(w) >= 0; });
        if (!textMatch && !isbnMatch) return false;
      }
      if (f.type !== "all" && l.type !== f.type) return false;
      if (f.category !== "all" && l.category !== f.category) return false;
      if (f.branch !== "all" && l.branch !== f.branch && l.branch !== "All branches") return false;
      if (f.year !== "all" && l.year !== f.year && l.year !== "Any") return false;
      if (f.sem !== "all" && String(l.sem) !== f.sem && l.sem !== "Any") return false;
      if (f.condition !== "all" && l.condition !== f.condition) return false;
      if (f.maxPrice !== "" && l.type === "sell" && l.price > Number(f.maxPrice)) return false;
      return true;
    });
    function key(l) { return l.type === "free" ? 0 : l.type === "swap" ? null : l.price; }
    if (ui.sort === "price-asc" || ui.sort === "price-desc") {
      var dir = ui.sort === "price-asc" ? 1 : -1;
      list.sort(function (a, b) {
        var ka = key(a), kb = key(b);
        if (ka === null && kb === null) return 0;
        if (ka === null) return 1;
        if (kb === null) return -1;
        return (ka - kb) * dir;
      });
    }
    return list;
  }

  function select(id, label, options, value) {
    return '<label for="' + id + '">' + esc(label) + '</label><select id="' + id + '" name="' + id + '">' +
      options.map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (String(value) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>";
      }).join("") + "</select>";
  }

  function filterFormHTML() {
    var f = ui.filters;
    var semList = [["all", "Any semester"]];
    var y = D.years.find(function (x) { return x.id === f.year; });
    (y ? y.sems : [1, 2, 3, 4, 5, 6, 7, 8]).forEach(function (s) { semList.push([String(s), "Semester " + s]); });
    return '<form id="filters" class="filters">' +
      select("f-type", "Listing type", [["all", "Sell, swap and free"], ["sell", "For sale"], ["swap", "Swap"], ["free", "Free"]], f.type) +
      select("f-category", "Category", [["all", "Books and materials"], ["book", "Books"], ["material", "Other study materials"]], f.category) +
      select("f-branch", "Branch", [["all", "Any branch"]].concat(D.branches.map(function (b) { return [b, b]; })), f.branch) +
      select("f-year", "Year", [["all", "Any year"]].concat(D.years.map(function (x) { return [x.id, x.label]; })), f.year) +
      select("f-sem", "Semester", semList, f.sem) +
      select("f-condition", "Condition", [["all", "Any condition"]].concat(D.conditions.map(function (c) { return [c.id, c.label]; })), f.condition) +
      '<label for="f-max">Max price (₹)</label><input id="f-max" name="f-max" type="number" min="0" step="10" inputmode="numeric" placeholder="No limit" value="' + esc(f.maxPrice) + '">' +
      '<button class="btn ghost wide" type="button" id="clear-filters">Clear filters</button></form>';
  }

  function renderBrowse() {
    app.innerHTML =
      '<section class="page">' +
      '<div class="page-head"><h1>Browse books and materials</h1>' +
      '<form class="search" id="browse-search" role="search"><label class="sr-only" for="browse-q">Search books</label>' +
      '<input id="browse-q" type="search" placeholder="Search by title, author, subject or ISBN" value="' + esc(ui.query) + '">' +
      '<button class="btn primary" type="submit">Search</button></form></div>' +
      '<div class="browse">' +
      '<details class="filter-box" id="filter-box"><summary>Filters</summary>' + filterFormHTML() + "</details>" +
      '<div class="results-col"><div class="results-bar"><p id="count" aria-live="polite"></p>' +
      '<label class="sort"><span>Sort</span><select id="sort"><option value="newest">Newest first</option>' +
      '<option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label></div>' +
      '<div id="results"></div></div></div></section>';
    $("#sort").value = ui.sort;
    if (window.matchMedia("(min-width: 820px)").matches) $("#filter-box").open = true;
    drawResults();

    $("#browse-search").addEventListener("submit", function (e) {
      e.preventDefault();
      ui.query = $("#browse-q").value.trim();
      drawResults();
    });
    $("#sort").addEventListener("change", function () { ui.sort = this.value; drawResults(); });
    var form = $("#filters");
    form.addEventListener("change", function (e) {
      var f = ui.filters;
      f.type = $("#f-type").value;
      f.category = $("#f-category").value;
      f.branch = $("#f-branch").value;
      f.condition = $("#f-condition").value;
      f.maxPrice = $("#f-max").value;
      if (e.target.id === "f-year") {
        f.year = $("#f-year").value;
        f.sem = "all";
        refreshFilters();
      } else {
        f.year = $("#f-year").value;
        f.sem = $("#f-sem").value;
      }
      drawResults();
    });
    $("#f-max").addEventListener("input", function () { ui.filters.maxPrice = this.value; drawResults(); });
    form.addEventListener("click", function (e) {
      if (e.target.id === "clear-filters") {
        ui.filters = emptyFilters();
        ui.query = "";
        $("#browse-q").value = "";
        refreshFilters();
        drawResults();
      }
    });
  }

  function refreshFilters() {
    var box = $("#filter-box");
    var open = box.open;
    var old = $("#filters");
    var tmp = document.createElement("div");
    tmp.innerHTML = filterFormHTML();
    // keep the same form element so its listeners stay attached
    old.innerHTML = tmp.firstChild.innerHTML;
    $("#f-max").addEventListener("input", function () { ui.filters.maxPrice = this.value; drawResults(); });
    box.open = open;
  }

  function drawResults() {
    var list = filtered();
    var active = Object.keys(ui.filters).filter(function (k) {
      return ui.filters[k] !== "all" && ui.filters[k] !== "";
    }).length + (ui.query ? 1 : 0);
    $("#count").textContent = list.length + (list.length === 1 ? " listing" : " listings") +
      (ui.query ? " for “" + ui.query + "”" : "") + (active ? "" : " in total");
    $("#results").innerHTML = list.length ? '<div class="grid">' + list.map(cardHTML).join("") + "</div>" :
      '<div class="empty"><p><strong>No books match.</strong> Try fewer filters or a shorter search, like just the author\'s surname.</p>' +
      '<button class="btn" type="button" id="empty-clear">Clear search and filters</button></div>';
    var clear = $("#empty-clear");
    if (clear) clear.addEventListener("click", function () {
      ui.filters = emptyFilters();
      ui.query = "";
      $("#browse-q").value = "";
      refreshFilters();
      drawResults();
    });
  }

  /* ------------------------------------------------------------------ sell or swap a book */
  function validIsbn(raw) {
    var s = String(raw).replace(/[\s-]/g, "").toUpperCase();
    var sum = 0, i;
    if (/^\d{13}$/.test(s)) {
      for (i = 0; i < 12; i++) sum += Number(s[i]) * (i % 2 ? 3 : 1);
      return (10 - (sum % 10)) % 10 === Number(s[12]);
    }
    if (/^\d{9}[\dX]$/.test(s)) {
      for (i = 0; i < 10; i++) sum += (s[i] === "X" ? 10 : Number(s[i])) * (10 - i);
      return sum % 11 === 0;
    }
    return false;
  }

  function renderSell() {
    var u = me();
    ui.sellPhotos = [];
    var conds = D.conditions.map(function (c, i) {
      return '<label class="cond-option"><input type="radio" name="condition" value="' + c.id + '"' + (i === 1 ? " checked" : "") + ">" +
        "<span><strong>" + esc(c.label) + "</strong><small>" + esc(c.meaning) + "</small></span></label>";
    }).join("");
    app.innerHTML =
      '<section class="page narrow">' +
      '<div class="page-head"><h1>Sell, swap or give away</h1><p class="lead">Your listing goes live straight away. Buyers will chat with you here.</p></div>' +
      '<form id="sell-form" class="sell" novalidate>' +
      '<p class="form-error" id="form-error" role="alert" hidden></p>' +

      '<fieldset><legend>What do you want to do?</legend><div class="seg">' +
      '<label><input type="radio" name="type" value="sell" checked><span>Sell</span></label>' +
      '<label><input type="radio" name="type" value="swap"><span>Swap</span></label>' +
      '<label><input type="radio" name="type" value="free"><span>Give away free</span></label></div></fieldset>' +

      '<fieldset><legend>Item details</legend>' +
      '<div class="seg small"><label><input type="radio" name="category" value="book" checked><span>Book</span></label>' +
      '<label><input type="radio" name="category" value="material"><span>Other study material</span></label></div>' +
      '<label for="title">Title</label>' +
      '<input id="title" name="title" list="catalogue" autocomplete="off" placeholder="Start typing, for example Let Us C" aria-describedby="title-error title-hint">' +
      '<datalist id="catalogue">' + D.catalogue.map(function (b) { return '<option value="' + esc(b.title) + '">' + esc(b.author) + "</option>"; }).join("") + "</datalist>" +
      '<p class="hint" id="title-hint">Pick a book from the list to fill in the author, subject and semester.</p>' +
      '<p class="field-error" id="title-error" hidden></p>' +
      '<div class="two"><div><label for="author">Author</label><input id="author" name="author"></div>' +
      '<div><label for="isbn">ISBN <span class="optional">optional</span></label><input id="isbn" name="isbn" inputmode="numeric" placeholder="10 or 13 digits" aria-describedby="isbn-error"></div></div>' +
      '<p class="field-error" id="isbn-error" hidden></p>' +
      '<label for="subject">Subject</label><input id="subject" name="subject" placeholder="For example Engineering Mathematics" aria-describedby="subject-error">' +
      '<p class="field-error" id="subject-error" hidden></p>' +
      '<div class="three"><div><label for="s-branch">Branch</label><select id="s-branch" name="branch">' + branchOptions("All branches", true) + "</select></div>" +
      '<div><label for="s-year">Year</label><select id="s-year" name="year">' + yearOptions(u.year, true) + "</select></div>" +
      '<div><label for="s-sem">Semester</label><select id="s-sem" name="sem">' + semOptions(u.year, u.sem, true) + "</select></div></div>" +
      "</fieldset>" +

      '<fieldset><legend>Condition</legend><div class="cond-grid">' + conds + "</div></fieldset>" +

      '<fieldset id="price-box"><legend>Price</legend>' +
      '<div class="price-row"><label for="price">Price in ₹</label><input id="price" name="price" type="number" min="1" max="20000" step="1" inputmode="numeric" placeholder="For example 250" aria-describedby="price-error"></div>' +
      '<p class="field-error" id="price-error" hidden></p>' +
      '<label class="switch"><input type="checkbox" id="negotiable" checked><span>Price is negotiable</span></label></fieldset>' +

      '<fieldset id="swap-box" hidden><legend>Swap</legend>' +
      '<label for="swapFor">What would you take in exchange?</label><input id="swapFor" name="swapFor" placeholder="For example Engineering Drawing by N. D. Bhatt" aria-describedby="swap-error">' +
      '<p class="field-error" id="swap-error" hidden></p></fieldset>' +

      '<fieldset id="free-box" hidden><legend>Free</legend><p class="muted">Juniors will see this under “Free for juniors”. Thank you for passing it on.</p></fieldset>' +

      '<fieldset><legend>Photos <span class="optional">up to 4</span></legend>' +
      '<label class="upload" for="photos"><span>Add photos of the cover and a few inside pages</span><input id="photos" type="file" accept="image/*" multiple></label>' +
      '<div class="thumbs" id="thumbs"></div></fieldset>' +

      '<fieldset><legend>More details</legend>' +
      '<label for="description">Description <span class="optional">optional</span></label>' +
      '<textarea id="description" name="description" rows="3" maxlength="500" placeholder="Edition, missing pages, notes inside, anything a buyer should know"></textarea>' +
      '<label for="meetup">Where can you meet?</label><select id="meetup" name="meetup">' +
      D.meetups.map(function (m) { return "<option>" + esc(m) + "</option>"; }).join("") + "</select></fieldset>" +

      '<div class="row end"><a class="btn ghost" href="#home">Cancel</a><button class="btn primary" type="submit" id="publish">Publish listing</button></div>' +
      "</form></section>";

    var form = $("#sell-form");
    bindYearSem($("#s-year"), $("#s-sem"), true);

    form.addEventListener("change", function (e) {
      if (e.target.name === "type") {
        var t = e.target.value;
        $("#price-box").hidden = t !== "sell";
        $("#swap-box").hidden = t !== "swap";
        $("#free-box").hidden = t !== "free";
      }
    });

    $("#title").addEventListener("change", fillFromCatalogue);
    $("#title").addEventListener("input", function () {
      var match = D.catalogue.find(function (b) { return b.title.toLowerCase() === $("#title").value.trim().toLowerCase(); });
      if (match) fillFromCatalogue();
    });

    $("#photos").addEventListener("change", function () {
      var files = Array.prototype.slice.call(this.files || []);
      var room = 4 - ui.sellPhotos.length;
      if (files.length > room) toast("You can add up to 4 photos.");
      files.slice(0, Math.max(0, room)).forEach(function (file) {
        shrinkImage(file, function (url) {
          if (url && ui.sellPhotos.length < 4) {
            ui.sellPhotos.push(url);
            drawThumbs();
          }
        });
      });
      this.value = "";
    });

    form.addEventListener("input", function (e) {
      var errId = { title: "title-error", isbn: "isbn-error", subject: "subject-error", price: "price-error", swapFor: "swap-error" }[e.target.id];
      if (errId) showError(errId, "");
      $("#form-error").hidden = true;
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      publishListing();
    });
  }

  function fillFromCatalogue() {
    var title = $("#title").value.trim().toLowerCase();
    var b = D.catalogue.find(function (x) { return x.title.toLowerCase() === title; });
    if (!b) return;
    if (!$("#author").value) $("#author").value = b.author;
    if (!$("#subject").value) $("#subject").value = b.subject;
    showError("subject-error", "");
    showError("title-error", "");
    $("#s-year").value = b.year;
    $("#s-sem").innerHTML = semOptions(b.year, b.sem, true);
    $("#title-hint").textContent = "Filled in from our book list. Check the details before you publish.";
  }

  function shrinkImage(file, done) {
    if (!/^image\//.test(file.type)) { toast("That file isn't an image."); return done(null); }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 720;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        done(c.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = function () { toast("That image couldn't be opened."); done(null); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function drawThumbs() {
    $("#thumbs").innerHTML = ui.sellPhotos.map(function (url, i) {
      return '<figure class="thumb"><img src="' + esc(url) + '" alt="Photo ' + (i + 1) + '">' +
        '<button type="button" class="thumb-x" data-i="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></figure>';
    }).join("");
    $$(".thumb-x").forEach(function (b) {
      b.addEventListener("click", function () {
        ui.sellPhotos.splice(Number(b.getAttribute("data-i")), 1);
        drawThumbs();
      });
    });
  }

  function publishListing() {
    var u = me();
    var type = $('input[name="type"]:checked').value;
    var title = $("#title").value.trim().replace(/\s+/g, " ");
    var isbn = $("#isbn").value.trim();
    var subject = $("#subject").value.trim();
    var price = $("#price").value.trim();
    var swapFor = $("#swapFor").value.trim();
    var errors = 0;
    var first = null;
    function check(ok, id, msg, field) {
      showError(id, ok ? "" : msg);
      if (!ok) { errors += 1; if (!first) first = field; }
    }
    check(title.length >= 2, "title-error", "Enter the title of the book or item.", "#title");
    check(!isbn || validIsbn(isbn), "isbn-error", "This ISBN doesn't look right. Check the 10 or 13 digits on the back cover, or leave it empty.", "#isbn");
    check(subject.length >= 2, "subject-error", "Enter the subject, so students can find it by subject.", "#subject");
    if (type === "sell") {
      var n = Number(price);
      check(price !== "" && Number.isInteger(n) && n >= 1 && n <= 20000, "price-error", "Enter a price in whole rupees between ₹1 and ₹20,000.", "#price");
    } else showError("price-error", "");
    if (type === "swap") check(swapFor.length >= 2, "swap-error", "Say what you would take in exchange.", "#swapFor");
    else showError("swap-error", "");

    var formError = $("#form-error");
    if (errors) {
      formError.textContent = errors === 1 ? "One thing needs fixing before you can publish." : errors + " things need fixing before you can publish.";
      formError.hidden = false;
      $(first).focus();
      return;
    }
    formError.hidden = true;

    var db = S.db();
    var semVal = $("#s-sem").value;
    var listing = {
      id: S.newId("b"),
      type: type,
      category: $('input[name="category"]:checked').value,
      title: title,
      author: $("#author").value.trim(),
      isbn: isbn.replace(/[\s-]/g, ""),
      subject: subject,
      branch: $("#s-branch").value,
      year: $("#s-year").value,
      sem: semVal === "Any" ? "Any" : Number(semVal),
      condition: $('input[name="condition"]:checked').value,
      price: type === "sell" ? Number(price) : 0,
      negotiable: type === "sell" && $("#negotiable").checked,
      swapFor: type === "swap" ? swapFor : "",
      photos: ui.sellPhotos.slice(),
      description: $("#description").value.trim(),
      meetup: $("#meetup").value,
      sellerId: u.id,
      createdAt: Date.now(),
      status: "active",
      reports: []
    };
    db.listings.push(listing);
    if (!S.save()) {
      // photos can be too big for browser storage, so keep the listing without them
      listing.photos = [];
      if (!S.save()) toast("This browser isn't saving data, so the listing will be lost when you close the page.");
      else toast("Your listing is live, but the photos were too large to save in this browser.");
    } else {
      toast("Your listing is live.");
    }
    ui.sellPhotos = [];
    go("#book-" + listing.id);
  }

  /* ------------------------------------------------------------------ book page */
  function renderBook(id) {
    var l = listingById(id);
    if (!l) return renderNotFound("This listing was removed by the seller.");
    var u = me();
    var seller = userById(l.sellerId) || { name: "Student", branch: "", year: "" };
    var c = condition(l.condition);
    var own = u && u.id === l.sellerId;
    var reported = u && l.reports.some(function (r) { return r.by === u.id; });

    var gallery = l.photos && l.photos.length ?
      '<div class="gallery"><img id="main-photo" src="' + esc(l.photos[0]) + '" alt="Photo of ' + esc(l.title) + '">' +
      (l.photos.length > 1 ? '<div class="gallery-thumbs">' + l.photos.map(function (p, i) {
        return '<button type="button" class="g-thumb" data-src="' + esc(p) + '" aria-label="Show photo ' + (i + 1) + '"><img src="' + esc(p) + '" alt=""></button>';
      }).join("") + "</div>" : "") + "</div>" :
      '<div class="gallery">' + coverHTML(l, true) + '<p class="muted small">No photos yet. Ask the seller for some in the chat.</p></div>';

    var priceBlock;
    if (l.type === "sell") priceBlock = '<div class="price-big"><span class="price">' + money(l.price) + "</span><span>" + (l.negotiable ? "Price is negotiable" : "Fixed price") + "</span></div>";
    else if (l.type === "swap") priceBlock = '<div class="price-big"><span class="price swap">Swap</span><span>for ' + esc(l.swapFor) + "</span></div>";
    else priceBlock = '<div class="price-big"><span class="price free">Free</span><span>for any junior who needs it</span></div>';

    var actions;
    if (l.status !== "active") {
      actions = '<p class="notice">This item is ' + statusLabel(l).toLowerCase() + ". It no longer shows in search.</p>";
    } else if (own) {
      var doneLabel = l.type === "sell" ? "Mark as sold" : l.type === "swap" ? "Mark as swapped" : "Mark as given away";
      actions = '<div class="row"><button class="btn primary" type="button" id="mark-done">' + doneLabel + "</button>" +
        '<button class="btn ghost danger-text" type="button" id="delete-ask">Delete listing</button></div>' +
        '<div class="confirm" id="delete-confirm" hidden><p>Delete this listing? Buyers won\'t see it any more.</p>' +
        '<div class="row"><button class="btn danger" type="button" id="delete-yes">Delete</button><button class="btn ghost" type="button" id="delete-no">Keep it</button></div></div>';
    } else if (u) {
      actions = '<button class="btn primary wide" type="button" id="start-chat">Chat with ' + esc(firstName(seller.name)) + "</button>";
    } else {
      actions = '<a class="btn primary wide" href="#welcome" id="login-to-chat">Log in to chat with the seller</a>';
    }

    var report = "";
    if (u && !own) {
      report = reported ?
        '<p class="muted small" id="reported">You reported this listing. Our team will review it.</p>' :
        '<details class="report"><summary>Report this listing</summary><form id="report-form">' +
        '<fieldset><legend class="sr-only">Reason</legend>' +
        ["Wrong price or details", "Not a study material", "Seller asked to pay before meeting", "Something else"].map(function (r, i) {
          return '<label class="radio"><input type="radio" name="reason" value="' + esc(r) + '"' + (i === 0 ? " checked" : "") + "> " + esc(r) + "</label>";
        }).join("") +
        '</fieldset><button class="btn ghost" type="submit">Send report</button></form></details>';
    }

    var isbnRow = l.isbn ? "<div><dt>ISBN</dt><dd class=\"mono\">" + esc(l.isbn) + "</dd></div>" : "";
    app.innerHTML =
      '<section class="page">' +
      '<p class="back"><a href="#browse">← Back to browse</a></p>' +
      '<div class="book">' + gallery +
      '<div class="book-info">' +
      (l.status !== "active" ? '<span class="status-flag big">' + statusLabel(l) + "</span>" : "") +
      '<p class="eyebrow">' + (l.category === "material" ? "Study material" : "Book") + " · " + esc(l.subject) + "</p>" +
      '<h1 class="book-title">' + esc(l.title) + "</h1>" +
      (l.author ? '<p class="lead">' + esc(l.author) + "</p>" : "") +
      priceBlock +
      '<div class="cond"><span class="stamp inline">' + esc(c.label) + "</span><p>" + esc(c.meaning) + "</p></div>" +
      '<dl class="facts">' +
      "<div><dt>For</dt><dd>" + whereHTML(l) + "</dd></div>" + isbnRow +
      "<div><dt>Listed</dt><dd>" + esc(timeAgo(l.createdAt)) + "</dd></div>" +
      "<div><dt>Meet-up spot</dt><dd>" + esc(l.meetup) + "</dd></div></dl>" +
      (l.description ? '<p class="desc">' + esc(l.description) + "</p>" : "") +
      '<div class="seller"><span class="avatar big" aria-hidden="true">' + esc(initials(seller.name)) + "</span>" +
      "<div><p class=\"seller-name\">" + esc(seller.name) + (own ? " (you)" : "") + "</p>" +
      '<p class="muted small">' + esc(seller.branch) + " · " + esc(yearLabel(seller.year)) + "</p>" +
      (seller.verified ? '<span class="verified">Verified student</span>' : "") + "</div></div>" +
      actions + report +
      '<aside class="safety"><h2>Stay safe</h2><ul>' +
      "<li>Meet in a busy place on campus, like the library or canteen.</li>" +
      "<li>Check the book before you pay.</li>" +
      "<li>Pay in person or by UPI only once you have the book.</li>" +
      "<li>Never share your login code with anyone.</li></ul></aside>" +
      "</div></div></section>";

    $$(".g-thumb").forEach(function (b) {
      b.addEventListener("click", function () { $("#main-photo").src = b.getAttribute("data-src"); });
    });
    var start = $("#start-chat");
    if (start) start.addEventListener("click", function () { go("#chat-" + openChat(l, u).id); });
    var login = $("#login-to-chat");
    if (login) login.addEventListener("click", function () { ui.afterLogin = "book-" + l.id; });
    var mark = $("#mark-done");
    if (mark) mark.addEventListener("click", function () {
      l.status = l.type === "sell" ? "sold" : l.type === "swap" ? "swapped" : "given";
      persist();
      toast("Marked as " + statusLabel(l).toLowerCase() + ".");
      renderBook(l.id);
    });
    var del = $("#delete-ask");
    if (del) {
      del.addEventListener("click", function () { $("#delete-confirm").hidden = false; $("#delete-yes").focus(); });
      $("#delete-no").addEventListener("click", function () { $("#delete-confirm").hidden = true; });
      $("#delete-yes").addEventListener("click", function () {
        var db = S.db();
        db.listings = db.listings.filter(function (x) { return x.id !== l.id; });
        db.chats = db.chats.filter(function (x) { return x.listingId !== l.id; });
        persist();
        toast("Listing deleted.");
        go("#my-books");
      });
    }
    var rf = $("#report-form");
    if (rf) rf.addEventListener("submit", function (e) {
      e.preventDefault();
      l.reports.push({ by: u.id, reason: $('input[name="reason"]:checked', rf).value, at: Date.now() });
      persist();
      toast("Thanks. Our team will review this listing.");
      renderBook(l.id);
    });
  }

  /* ------------------------------------------------------------------ chats */
  function openChat(l, u) {
    var db = S.db();
    var chat = db.chats.find(function (c) { return c.listingId === l.id && c.buyerId === u.id; });
    if (!chat) {
      chat = { id: S.newId("c"), listingId: l.id, buyerId: u.id, sellerId: l.sellerId, messages: [], createdAt: Date.now(), unreadFor: null };
      db.chats.push(chat);
      persist();
    }
    return chat;
  }

  function lastAt(c) { return c.messages.length ? c.messages[c.messages.length - 1].at : c.createdAt; }

  function renderChats() {
    var u = me();
    var chats = S.db().chats.filter(function (c) { return c.buyerId === u.id || c.sellerId === u.id; })
      .sort(function (a, b) { return lastAt(b) - lastAt(a); });
    var rows = chats.map(function (c) {
      var l = listingById(c.listingId);
      if (!l) return "";
      var other = userById(c.buyerId === u.id ? c.sellerId : c.buyerId) || { name: "Student" };
      var last = c.messages[c.messages.length - 1];
      return '<a class="chat-row" href="#chat-' + esc(c.id) + '">' +
        '<span class="chat-cover">' + coverHTML(l) + "</span>" +
        '<span class="chat-text"><strong>' + esc(l.title) + "</strong>" +
        '<span class="muted small">' + esc(other.name) + " · " + (c.buyerId === u.id ? "you're buying" : "you're selling") + "</span>" +
        '<span class="snippet">' + (last ? esc(last.from === u.id ? "You: " + last.text : last.text) : "No messages yet") + "</span></span>" +
        '<span class="muted small">' + esc(timeAgo(lastAt(c))) + "</span>" +
        (c.unreadFor === u.id ? '<span class="dot" aria-label="New message"></span>' : "") + "</a>";
    }).join("");
    app.innerHTML = '<section class="page narrow"><div class="page-head"><h1>Chats</h1></div>' +
      (rows ? '<div class="chat-list">' + rows + "</div>" :
        '<div class="empty"><p><strong>No chats yet.</strong> Open a book and tap “Chat with the seller” to ask about it.</p><a class="btn" href="#browse">Browse books</a></div>') +
      "</section>";
  }

  function quickReplies(l) {
    var list = ["Is it still available?"];
    if (l.type === "sell" && l.negotiable) list.push("Is the price negotiable?");
    list.push("Can we meet at the " + l.meetup.toLowerCase() + "?");
    if (l.type === "swap") list.push("I have " + l.swapFor + ". Want to swap?");
    return list;
  }

  function renderChat(id) {
    var u = me();
    var chat = chatById(id);
    if (!chat || (chat.buyerId !== u.id && chat.sellerId !== u.id)) return renderNotFound("We couldn't find that chat.");
    var l = listingById(chat.listingId);
    if (!l) return renderNotFound("This listing was removed, so the chat is closed.");
    var other = userById(chat.buyerId === u.id ? chat.sellerId : chat.buyerId) || { name: "Student" };
    var buyer = chat.buyerId === u.id;
    if (chat.unreadFor === u.id) { chat.unreadFor = null; persist(); }
    var open = l.status === "active";

    app.innerHTML =
      '<section class="page narrow chat-page">' +
      '<p class="back"><a href="#chats">← All chats</a></p>' +
      '<a class="chat-head" href="#book-' + esc(l.id) + '"><span class="chat-cover">' + coverHTML(l) + "</span>" +
      "<span><strong>" + esc(l.title) + "</strong><span class=\"muted small\">" +
      (l.type === "sell" ? money(l.price) + (l.negotiable ? " · negotiable" : " · fixed") : l.type === "swap" ? "Swap for " + esc(l.swapFor) : "Free") +
      "</span></span></a>" +
      '<p class="with">Chat with <strong>' + esc(other.name) + "</strong>" + (other.verified ? ' <span class="verified">Verified student</span>' : "") + "</p>" +
      '<div class="messages" id="messages" aria-live="polite"></div>' +
      (open ?
        (buyer ? '<div class="quick" id="quick-replies">' + quickReplies(l).map(function (q) {
          return '<button class="chip" type="button" data-say="' + esc(q) + '">' + esc(q) + "</button>";
        }).join("") + "</div>" : "") +
        (buyer && l.type === "sell" ? '<form class="offer" id="offer-form"><label for="offer">Make an offer (₹)</label>' +
          '<input id="offer" type="number" min="1" step="1" inputmode="numeric" placeholder="' + Math.round(l.price * 0.9) + '">' +
          '<button class="btn" type="submit">Send offer</button></form>' : "") +
        '<form class="composer" id="composer"><label class="sr-only" for="msg">Message</label>' +
        '<input id="msg" autocomplete="off" placeholder="Write a message"><button class="btn primary" type="submit">Send</button></form>' :
        '<p class="notice">This item is ' + statusLabel(l).toLowerCase() + ". You can still read the chat.</p>") +
      "</section>";

    drawMessages(chat);
    if (!open) return;
    $$("[data-say]").forEach(function (b) {
      b.addEventListener("click", function () { sendMessage(chat, b.getAttribute("data-say"), "text"); });
    });
    var of = $("#offer-form");
    if (of) of.addEventListener("submit", function (e) {
      e.preventDefault();
      var amount = Number($("#offer").value);
      if (!Number.isInteger(amount) || amount < 1) { toast("Enter your offer in whole rupees."); return; }
      sendMessage(chat, "I'm willing to pay " + money(amount) + ".", "offer", amount);
      $("#offer").value = "";
    });
    $("#composer").addEventListener("submit", function (e) {
      e.preventDefault();
      var text = $("#msg").value.trim();
      if (!text) return;
      sendMessage(chat, text, "text");
      $("#msg").value = "";
    });
  }

  function drawMessages(chat) {
    var u = me();
    var box = $("#messages");
    if (!box) return;
    box.innerHTML = chat.messages.length ? chat.messages.map(function (m) {
      var mine = m.from === u.id;
      return '<div class="msg ' + (mine ? "mine" : "theirs") + (m.kind === "offer" ? " offer" : "") + '">' +
        "<p>" + esc(m.text) + "</p>" +
        '<span class="msg-meta">' + (m.demo ? "Demo reply · " : "") + esc(timeAgo(m.at)) + "</span></div>";
    }).join("") : '<p class="muted small center">Say hello and ask about the book. Agree on a price and a time to meet.</p>';
    box.scrollTop = box.scrollHeight;
  }

  function sendMessage(chat, text, kind, amount) {
    var u = me();
    chat.messages.push({ from: u.id, text: text, kind: kind, amount: amount || null, at: Date.now() });
    var otherId = chat.buyerId === u.id ? chat.sellerId : chat.buyerId;
    chat.unreadFor = otherId;
    persist();
    drawMessages(chat);
    var other = userById(otherId);
    if (other && other.sample) {
      // sample sellers answer automatically, so the chat can be tried without a second person
      var l = listingById(chat.listingId);
      setTimeout(function () {
        if (!chatById(chat.id) || !l) return;
        chat.messages.push({ from: otherId, text: demoReply(l, text, kind, amount), kind: "text", at: Date.now(), demo: true });
        chat.unreadFor = u.id;
        if (location.hash === "#chat-" + chat.id) chat.unreadFor = null;
        persist();
        drawMessages(chat);
        updateNav(location.hash.replace(/^#/, ""));
      }, 900);
    }
  }

  function demoReply(l, text, kind, amount) {
    var t = text.toLowerCase();
    if (kind === "offer") {
      if (l.type === "sell" && amount >= Math.round(l.price * 0.85)) return money(amount) + " is fine. Let's meet at the " + l.meetup.toLowerCase() + ".";
      return "I can do " + money(Math.round(l.price * 0.9)) + ". It's in " + condition(l.condition).label.toLowerCase() + " condition.";
    }
    if (t.indexOf("negotiable") >= 0) return l.negotiable ? "A little, yes. Make me an offer." : "Sorry, the price is fixed.";
    if (t.indexOf("available") >= 0) return "Yes, it's still available.";
    if (t.indexOf("meet") >= 0) return "Sure, the " + l.meetup.toLowerCase() + " works for me. Tomorrow after lectures?";
    if (l.type === "swap") return "Do you have " + l.swapFor + "? I'm happy to swap.";
    return "Sure. When are you free on campus?";
  }

  /* ------------------------------------------------------------------ my books and profile */
  function renderMyBooks() {
    var u = me();
    var mine = S.db().listings.filter(function (l) { return l.sellerId === u.id; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
    var active = mine.filter(function (l) { return l.status === "active"; }).length;
    app.innerHTML =
      '<section class="page">' +
      '<div class="profile panel"><span class="avatar big" aria-hidden="true">' + esc(initials(u.name)) + "</span>" +
      '<div class="profile-text"><h1>' + esc(u.name) + "</h1>" +
      '<p class="muted">' + esc(u.email) + "</p>" +
      "<p>" + esc(u.branch) + " · " + esc(yearLabel(u.year)) + " · " + esc(semLabel(u.sem)) + "</p>" +
      '<span class="verified">Verified student</span></div>' +
      '<dl class="stats"><div><dt>Active</dt><dd id="stat-active">' + active + "</dd></div>" +
      '<div><dt>Done</dt><dd id="stat-done">' + (mine.length - active) + "</dd></div></dl></div>" +
      '<section class="section"><div class="section-head"><h2>My listings</h2><a class="btn primary" href="#sell">List a book</a></div>' +
      gridHTML(mine, "You haven't listed anything yet. Sell, swap or give away a book you no longer need.") + "</section>" +
      '<section class="section account"><h2>Account</h2><div class="row">' +
      '<button class="btn ghost" type="button" id="logout">Log out</button>' +
      '<button class="btn ghost" type="button" id="reset-ask">Reset demo data</button></div>' +
      '<div class="confirm" id="reset-confirm" hidden><p>Reset the prototype? This removes your account, listings and chats from this browser and brings back the sample books.</p>' +
      '<div class="row"><button class="btn danger" type="button" id="reset-yes">Reset</button><button class="btn ghost" type="button" id="reset-no">Cancel</button></div></div>' +
      "</section></section>";

    $("#logout").addEventListener("click", function () {
      S.db().currentUserId = null;
      persist();
      toast("You're logged out.");
      go("#welcome");
    });
    $("#reset-ask").addEventListener("click", function () { $("#reset-confirm").hidden = false; });
    $("#reset-no").addEventListener("click", function () { $("#reset-confirm").hidden = true; });
    $("#reset-yes").addEventListener("click", function () {
      S.reset();
      ui.filters = emptyFilters();
      ui.query = "";
      toast("Demo data reset.");
      go("#welcome");
    });
  }

  /* ------------------------------------------------------------------ start */
  window.addEventListener("hashchange", route);
  route();
})();
