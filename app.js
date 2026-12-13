"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ld = (k, d) => { try { const v = JSON.parse(localStorage.getItem("oh_" + k)); return v ?? d; } catch (e) { return d; } };
const sv = (k, v) => { try { localStorage.setItem("oh_" + k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CATS = ["Internship", "Hackathon", "Scholarship", "Competition"], TOPICS = ["Technology", "Design", "Business", "Science", "Writing"];
const YEARS = ["", "1st year", "2nd year", "3rd year", "4th year", "Postgraduate"], VIEWS = ["home", "dashboard", "browse", "recommended", "saved", "submit", "admin"];
const pad = n => String(n).padStart(2, "0"), ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const fmt = d => new Date(d + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

// Sample data (fictional): title, organisation, category, topic, days until deadline, mode, reward, eligible years, description, link
const ROWS = [
 ["Software Engineering Intern", "Halden Systems", "Internship", "Technology", 5, "Hybrid, Pune", "INR 40,000 per month", [2, 4], "Ten-week paid placement on the cloud platform team, with a named mentor and a final project presentation.", "https://example.com/halden"],
 ["Product Design Intern", "Brightwell Studio", "Internship", "Design", 19, "Remote", "INR 25,000 per month", [3, 5], "Work alongside senior designers on mobile products. A portfolio link is required with the application.", "https://example.com/brightwell"],
 ["Equity Research Analyst Intern", "Corvane Capital", "Internship", "Business", 34, "On-site, Mumbai", "INR 30,000 per month", [3, 5], "Support the research desk with company models and sector notes during a twelve-week programme.", "https://example.com/corvane"],
 ["Data Science Summer Placement", "Northgate Analytics", "Internship", "Technology", 12, "Remote", "INR 35,000 per month", [2, 5], "Build and evaluate forecasting models on anonymised retail data with a small applied research team.", "https://example.com/northgate"],
 ["Meridian Hack 2026", "Meridian Tech Society", "Hackathon", "Technology", 3, "On-site, Bengaluru", "INR 2,00,000 in prizes", [1, 5], "A 36-hour build event open to teams of two to four, with mentors from industry and free accommodation.", "https://example.com/meridian"],
 ["Climate Solutions Challenge", "Terrafirma Institute", "Hackathon", "Science", 14, "Online", "INR 1,00,000 in prizes", [1, 5], "A weekend challenge to prototype tools for measuring campus emissions, judged by environmental scientists.", "https://example.com/terrafirma"],
 ["Interface Sprint Weekend", "Design Collective India", "Hackathon", "Design", 27, "Hybrid, Delhi", "Certificates and mentoring", [1, 4], "Teams redesign a public service interface over two days and present to a panel of practising designers.", "https://example.com/sprint"],
 ["Aster STEM Merit Scholarship", "Aster Foundation", "Scholarship", "Science", 9, "Annual award", "Full tuition", [1, 3], "Covers tuition for undergraduates in science and engineering with strong academic records and demonstrated need.", "https://example.com/aster"],
 ["Women in Computing Grant", "Larkspur Trust", "Scholarship", "Technology", 24, "Annual award", "INR 1,00,000", [1, 5], "A one-time grant for women studying computer science or related disciplines, with a short statement required.", "https://example.com/larkspur"],
 ["Young Founders Fellowship", "Open Ledger Fund", "Scholarship", "Business", 44, "Two-year programme", "INR 50,000 plus mentoring", [2, 5], "Funding and mentoring for students building an early-stage venture alongside their degree.", "https://example.com/ledger"],
 ["National Essay Prize", "Council of Young Writers", "Competition", "Writing", 7, "Online submission", "INR 25,000 first prize", [1, 5], "An essay of up to 2,000 words on technology and society. Open to all enrolled students.", "https://example.com/essay"],
 ["Inter-college Case Competition", "Forum of Management Schools", "Competition", "Business", 16, "On-site, Hyderabad", "Pre-placement interviews", [2, 5], "Teams of three solve a live case for a consumer goods company and present to senior executives.", "https://example.com/case"],
 ["Science Quiz League", "Scientia Society", "Competition", "Science", 31, "Regional rounds", "Trophy and medals", [1, 5], "Inter-college quiz covering physics, chemistry and biology, with national finals for the top teams.", "https://example.com/quiz"],
 ["Open Source Contributor Programme", "Commons Code Foundation", "Internship", "Technology", 21, "Remote", "INR 20,000 per month", [2, 5], "A mentored programme to ship contributions to widely used open source projects over twelve weeks.", "https://example.com/commons"],
 ["Campus Poster Award", "Creative Guild", "Competition", "Design", 18, "Online submission", "INR 15,000 prize", [1, 5], "Design a poster for a social cause of your choice.", "https://example.com/poster"],
 ["Startup Pitch Day", "Venture Club", "Hackathon", "Business", 10, "On-site", "Seed funding", [1, 5], "Pitch to investors.", "http://pitchday.example"]
];
const BASE = ROWS.map((r, i) => ({ id: i + 1, title: r[0], org: r[1], cat: r[2], topic: r[3], dl: iso(r[4]), mode: r[5], reward: r[6], yr: r[7], desc: r[8], link: r[9], st: i >= 14 ? "pending" : "verified" }));

let P = ld("p", null), saved = ld("s", {}), ov = ld("o", {}), subs = ld("u", []), admin = false, tab = "pending";
let F = { q: "", cats: [], topic: "", within: "", saved: false, sort: "dl" };

const ALL = () => BASE.concat(subs), st = o => ov[o.id] ? ov[o.id].s : o.st, isSaved = id => id in saved;
const ms = o => new Date(o.dl + "T23:59:59") - Date.now(), dleft = o => Math.floor(ms(o) / 864e5);
const OPEN = () => ALL().filter(o => st(o) === "verified" && ms(o) > 0), byDl = (a, b) => ms(a) - ms(b);
const when = o => { const d = dleft(o); return ms(o) <= 0 ? ["Closed", "ur"] : [d === 0 ? "Closes today" : d === 1 ? "1 day left" : d + " days left", d <= 3 ? "ur" : d <= 10 ? "wn" : "ok"]; };
const due = () => OPEN().filter(o => isSaved(o.id) && dleft(o) <= saved[o.id]).sort(byDl);
const eligible = o => !P || (P.year >= o.yr[0] && P.year <= o.yr[1]);
function reasons(o) { const r = []; if (!P) return r; if (P.cats.includes(o.cat)) r.push("Category: " + o.cat); if (P.topics.includes(o.topic)) r.push("Topic: " + o.topic); if (r.length && dleft(o) <= 14) r.push("Closing soon"); return r; }
const picks = () => OPEN().filter(o => eligible(o) && (P.cats.includes(o.cat) || P.topics.includes(o.topic))).sort((a, b) => reasons(b).length - reasons(a).length || byDl(a, b));
const gcal = o => { const e = new Date(o.dl + "T00:00:00"); e.setDate(e.getDate() + 1); return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Deadline: " + o.title) + "&dates=" + o.dl.replace(/-/g, "") + "/" + ymd(e).replace(/-/g, "") + "&details=" + encodeURIComponent(o.link); };
const toast = t => { const x = $("#toast"); x.textContent = t; x.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => x.classList.remove("on"), 2000); };

// ---------- Templates ----------
const BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
const mono = o => o.org.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
function item(o, showWhy) {
  const [t, c] = when(o), w = showWhy ? reasons(o) : [];
  return `<article class="it"><div class="mono" aria-hidden="true">${mono(o)}</div>
  <div><h3><button data-a="open" data-id="${o.id}">${esc(o.title)}</button></h3><p class="mu small">${esc(o.org)} · ${esc(o.mode)} · ${esc(o.reward)}</p>
  <div class="tags"><span class="tag k-${o.cat}">${o.cat}</span><span class="tag">${esc(o.topic)}</span></div>${w.length ? `<p class="why">${w.join(" · ")}</p>` : ""}</div>
  <div class="rd"><b class="${c}">${t}</b><span class="mu">${fmt(o.dl)}</span></div>
  <button class="ib" data-a="save" data-id="${o.id}" aria-pressed="${isSaved(o.id)}" aria-label="${isSaved(o.id) ? "Remove bookmark" : "Bookmark"}">${BOOK}</button></article>`;
}
const items = (l, empty, w) => l.length ? l.map(o => item(o, w)).join("") : `<p class="empty">${empty}</p>`;
const mini = o => { const [t, c] = when(o); return `<button class="mini" data-a="open" data-id="${o.id}"><span><b>${esc(o.title)}</b><small>${esc(o.org)}</small></span><span class="d ${c}">${t}</span></button>`; };
const figs = a => a.map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join("");
const gate = () => `<div class="empty" style="margin-top:2rem"><p>Create a profile to see personalised results.</p><p><button class="btn pri" data-a="profile">Create profile</button></p></div>`;

// ---------- Views ----------
function home() {
  const op = OPEN().sort(byDl), wk = op.filter(o => dleft(o) <= 7);
  $("#wk").innerHTML = wk.slice(0, 5).map(mini).join("") || '<p class="empty">Nothing closes in the next seven days.</p>';
  $("#figs").innerHTML = figs([["Open listings", op.length], ["Closing within 7 days", wk.length], ["Categories", CATS.length], ["Awaiting review", ALL().filter(o => st(o) === "pending").length]]);
  $("#cl").innerHTML = CATS.map(c => `<button data-a="cat" data-v="${c}"><span><b>${c}s</b><small>${op.filter(o => o.cat === c).length} open</small></span><span aria-hidden="true">→</span></button>`).join("");
}
function dashboard() {
  if (!P) { $("#dbc").innerHTML = `<h1 class="h1s">Dashboard</h1>` + gate(); return; }
  const r = picks(), d = due(), wk = OPEN().filter(o => dleft(o) <= 7).sort(byDl);
  $("#dbc").innerHTML = `<h1 class="h1s">Welcome back, ${esc(P.name)}</h1><p class="mu">${YEARS[P.year]} · ${P.cats.length + P.topics.length} interests selected</p>
  <div class="figs">${figs([["Open listings", OPEN().length], ["Recommended", r.length], ["Bookmarked", Object.keys(saved).length], ["Reminders due", d.length]])}</div>
  <div class="dash"><div><div class="ph"><h2>Recommended for you</h2><button class="lk" data-go="recommended">See all</button></div>${items(r.slice(0, 3), "Select interests in your profile to see matches.", 1)}</div>
  <div><div class="panel" style="margin-bottom:1.5rem"><div class="ph"><h2>Reminders</h2><button class="lk" data-go="saved">Manage</button></div>${d.map(mini).join("") || '<p class="mu">No saved deadlines are due.</p>'}</div>
  <div class="panel"><div class="ph"><h2>Closing in 7 days</h2></div>${wk.slice(0, 4).map(mini).join("") || '<p class="mu">Nothing closing this week.</p>'}</div></div></div>`;
}
function browse() {
  const q = F.q.toLowerCase(), op = OPEN();
  CATS.forEach(c => { const e = $("#n-" + c); if (e) e.textContent = op.filter(o => o.cat === c).length; });
  const l = op.filter(o => (!F.cats.length || F.cats.includes(o.cat)) && (!F.topic || o.topic === F.topic) && (!F.within || dleft(o) <= +F.within) && (!F.saved || isSaved(o.id)) && (o.title + o.org + o.topic + o.desc).toLowerCase().includes(q));
  F.sort === "az" ? l.sort((a, b) => a.title.localeCompare(b.title)) : l.sort(byDl);
  $("#bc").textContent = l.length + (l.length === 1 ? " listing" : " listings") + " found";
  $("#bl").innerHTML = items(l, "No listings match these filters. Try clearing some of them.");
}
function recommended() { $("#rc").innerHTML = P ? items(picks(), "No matches yet. Add more interests to your profile.", 1) : gate(); }
function savedV() {
  const l = OPEN().filter(o => isSaved(o.id)).sort(byDl), d = due();
  $("#sv").innerHTML = (d.length ? `<div class="alert">${d.length} saved ${d.length === 1 ? "deadline is" : "deadlines are"} within your reminder window.</div>` : "") +
  (l.length ? `<div class="tw"><table><thead><tr><th>Opportunity</th><th>Deadline</th><th>Status</th><th>Remind me</th><th></th></tr></thead><tbody>${l.map(o => { const [t, c] = when(o); return `<tr><td><button class="lk" data-a="open" data-id="${o.id}">${esc(o.title)}</button><br><span class="mu small">${esc(o.org)}</span></td><td>${fmt(o.dl)}</td><td class="${c}"><b>${t}</b></td>
  <td><select data-rm="${o.id}" aria-label="Reminder for ${esc(o.title)}">${[1, 3, 7, 14].map(n => `<option value="${n}" ${saved[o.id] === n ? "selected" : ""}>${n} day${n > 1 ? "s" : ""} before</option>`).join("")}</select></td>
  <td><a class="lk" target="_blank" rel="noopener" href="${gcal(o)}">Add to calendar</a> &nbsp; <button class="lk" data-a="save" data-id="${o.id}">Remove</button></td></tr>`; }).join("")}</tbody></table></div>` : `<p class="empty">No saved opportunities yet. Use the bookmark icon on any listing to track its deadline here.</p>`);
}
const SX = { pending: ["Pending review", "wn"], verified: ["Verified", "ok"], rejected: ["Rejected", "ur"] };
function mine() {
  $("#mine").innerHTML = subs.length ? `<div class="tw"><table><thead><tr><th>Title</th><th>Deadline</th><th>Status</th></tr></thead><tbody>${subs.map(o => { const s = SX[st(o)]; return `<tr><td>${esc(o.title)}<br><span class="mu small">${esc(o.org)}</span></td><td>${fmt(o.dl)}</td><td><span class="st ${s[1]}">${s[0]}</span>${ov[o.id] && ov[o.id].r ? `<br><span class="mu small">${esc(ov[o.id].r)}</span>` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : `<p class="empty">You have not submitted anything yet.</p>`;
}
const checks = o => [["Deadline is in the future", ms(o) > 0], ["Application link is secure (https)", /^https:\/\/[^\s.]+\.\S+$/.test(o.link)], ["Description gives enough detail (60+ characters)", o.desc.length >= 60]];
const REASONS = ["Incomplete details", "Link could not be verified", "Duplicate listing", "Deadline already passed"];
function adminV() {
  $("#lf").hidden = admin; $("#panel").hidden = !admin; if (!admin) return;
  const A = ALL(), K = ["pending", "verified", "rejected"];
  $("#as").innerHTML = figs(K.map(k => [SX[k][0], A.filter(o => st(o) === k).length]));
  $("#tabs").innerHTML = K.map(k => `<button class="${k === tab ? "on" : ""}" data-a="tab" data-v="${k}">${SX[k][0]}</button>`).join("");
  const l = A.filter(o => st(o) === tab);
  $("#aq").innerHTML = l.length ? l.map(o => `<article class="it" style="grid-template-columns:1fr auto"><div><h3>${esc(o.title)}</h3><p class="mu small">${esc(o.org)} · ${o.cat} · closes ${fmt(o.dl)}</p><p class="small">${esc(o.desc)}</p><p class="small mu">${esc(o.link)}</p>
   <div class="chk">${checks(o).map(c => `<div class="${c[1] ? "y" : "n"}">${c[0]}</div>`).join("")}</div></div>
   <div>${tab === "pending" ? `<select id="rs${o.id}" aria-label="Rejection reason">${REASONS.map(r => `<option>${r}</option>`).join("")}</select><p><button class="btn pri" data-a="set" data-s="verified" data-id="${o.id}">Approve</button> <button class="btn dng" data-a="set" data-s="rejected" data-id="${o.id}">Reject</button></p>` : `<button class="btn" data-a="set" data-s="pending" data-id="${o.id}">Return to queue</button>`}</div></article>`).join("") : `<p class="empty">Nothing in this list.</p>`;
}
function paint() {
  home(); dashboard(); browse(); recommended(); savedV(); mine(); adminV();
  const n = due().length, b = $("#bell"); b.hidden = !n; b.textContent = n;
  $("#prof").textContent = P ? P.name.split(" ")[0] + " · Profile" : "Create profile";
}
function route() {
  let v = location.hash.slice(1); if (!VIEWS.includes(v)) v = P ? "dashboard" : "home";
  $$(".view").forEach(x => x.hidden = x.id !== v);
  $$("#nav a").forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + v ? "page" : "false"));
  paint(); scrollTo(0, 0);
}

// ---------- Dialogs ----------
function detail(id) {
  const o = ALL().find(x => x.id == id), [t, c] = when(o), d = $("#dlg");
  d.innerHTML = `<div class="dh"><div><div class="tags" style="margin:0 0 .5rem"><span class="tag k-${o.cat}">${o.cat}</span><span class="tag">${esc(o.topic)}</span></div><h2>${esc(o.title)}</h2><p class="mu">${esc(o.org)}</p></div><button data-a="x" aria-label="Close">Close</button></div>
  <p style="margin-top:1rem">${esc(o.desc)}</p>
  <div class="kv"><div><small>Deadline</small>${fmt(o.dl)}</div><div><small>Time left</small><b class="${c}">${t}</b></div><div><small>Format</small>${esc(o.mode)}</div><div><small>Reward</small>${esc(o.reward)}</div><div><small>Eligibility</small>${YEARS[o.yr[0]]} to ${YEARS[o.yr[1]]}</div></div>
  <div class="acts"><button class="btn" data-a="save" data-id="${o.id}">${isSaved(o.id) ? "Remove bookmark" : "Bookmark"}</button><a class="btn" target="_blank" rel="noopener" href="${gcal(o)}">Add to calendar</a><a class="btn pri" target="_blank" rel="noopener" href="${esc(o.link)}">Apply</a></div>`;
  if (!d.open) d.showModal();
}
const pk = (id, items) => $(id).innerHTML = items.map(i => `<label class="pk"><input type="checkbox" value="${i}"><span>${i}</span></label>`).join("");
const ticked = id => $$(id + " input:checked").map(i => i.value);
function profile() {
  if (P) { $("#pn").value = P.name; $("#py").value = P.year; $$("#pc input,#pt input").forEach(i => i.checked = P.cats.concat(P.topics).includes(i.value)); }
  $("#pdlg").showModal();
}

// ---------- Events ----------
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { location.hash = g.dataset.go; return; }
  if (e.target.tagName === "DIALOG") { e.target.close(); return; }
  const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, id = b.dataset.id;
  if (a === "open") detail(id);
  if (a === "x") b.closest("dialog").close();
  if (a === "profile") profile();
  if (a === "save") { if (isSaved(+id)) delete saved[id]; else saved[id] = 3; sv("s", saved); toast(isSaved(+id) ? "Bookmarked. Reminder set for 3 days before." : "Bookmark removed."); paint(); if ($("#dlg").open) detail(id); }
  if (a === "cat") { F.cats = [b.dataset.v]; $$("#fc input").forEach(i => i.checked = i.value === b.dataset.v); location.hash = "browse"; }
  if (a === "tab") { tab = b.dataset.v; adminV(); }
  if (a === "set") { const r = $("#rs" + id); ov[id] = { s: b.dataset.s, r: b.dataset.s === "rejected" && r ? r.value : "" }; sv("o", ov); toast("Listing " + b.dataset.s + "."); paint(); }
});
document.addEventListener("change", e => { if (e.target.dataset.rm) { saved[e.target.dataset.rm] = +e.target.value; sv("s", saved); paint(); toast("Reminder updated."); } });
$("#prof").onclick = profile;
$("#reset").onclick = () => { if (confirm("Delete your profile, bookmarks and submissions from this browser?")) { ["p", "s", "o", "u"].forEach(k => { try { localStorage.removeItem("oh_" + k); } catch (e) {} }); location.hash = "home"; location.reload(); } };
$("#pf").onsubmit = e => { e.preventDefault(); P = { name: $("#pn").value.trim(), year: +$("#py").value, cats: ticked("#pc"), topics: ticked("#pt") }; sv("p", P); $("#pdlg").close(); toast("Profile saved."); if (!VIEWS.includes(location.hash.slice(1)) || location.hash === "#home") location.hash = "dashboard"; route(); };
$("#hs").onsubmit = e => { e.preventDefault(); $("#fq").value = F.q = $("#hq").value.trim(); location.hash = "browse"; };
function filters() { F = { q: $("#fq").value.trim(), cats: ticked("#fc"), topic: $("#ft").value, within: $("#fw").value, saved: $("#fs").checked, sort: $("#fo").value }; browse(); }
$("#bf").addEventListener("input", filters); $("#bf").addEventListener("submit", e => e.preventDefault()); $("#fo").onchange = filters;
$("#fr").onclick = () => { $("#bf").reset(); filters(); };
$("#lf").onsubmit = e => { e.preventDefault(); admin = $("#pw").value === "admin123"; $("#lm").textContent = admin ? "" : "Incorrect password."; $("#pw").value = ""; adminV(); };
$("#lo").onclick = () => { admin = false; adminV(); };
$("#sf").onsubmit = e => { e.preventDefault(); subs.push({ id: Date.now(), title: $("#st").value.trim(), org: $("#so").value.trim(), cat: $("#sc").value, topic: $("#sp").value, dl: $("#sd").value, mode: "See listing", reward: $("#sr").value.trim() || "Not specified", yr: [1, 5], desc: $("#se").value.trim(), link: $("#sl").value.trim(), st: "pending" }); sv("u", subs); e.target.reset(); toast("Submitted. An administrator will review it."); paint(); };
addEventListener("hashchange", route);
addEventListener("error", e => { const x = $("#err"); x.hidden = false; x.textContent = "Something went wrong: " + e.message + " (line " + e.lineno + ")"; });

// ---------- Start ----------
$("#fc").innerHTML = CATS.map(c => `<label><input type="checkbox" value="${c}"> ${c}<em id="n-${c}"></em></label>`).join("");
$("#ft").innerHTML += TOPICS.map(t => `<option>${t}</option>`).join("");
$("#sc").innerHTML = CATS.map(c => `<option>${c}</option>`).join(""); $("#sp").innerHTML = TOPICS.map(t => `<option>${t}</option>`).join("");
pk("#pc", CATS); pk("#pt", TOPICS); $("#sd").min = iso(0);
route();
