// All data is saved in the browser using localStorage.
const STATUSES = ["Pending", "In Progress", "Resolved"];

let currentUser = loadData("currentUser", null);
let isAdmin = false;
let toastTimer;

function byId(id) {
    return document.getElementById(id);
}

/* ---------- Helpers ---------- */

function loadData(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch (error) {
        return fallback;
    }
}

function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        showMessage("Could not save. Try a smaller photo.");
        return false;
    }
}

function showMessage(text) {
    const toast = byId("toast");
    toast.textContent = text;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

// Stops user input from being run as HTML
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Passwords are stored as a hash, not as plain text
async function hashPassword(password) {
    const data = new TextEncoder().encode(password);
    const buffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buffer))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

/* ---------- Navigation ---------- */

function showPage(pageId) {
    if (!currentUser && (pageId === "complaint" || pageId === "mine")) {
        showMessage("Please login first.");
        pageId = "login";
    }

    document.querySelectorAll(".page").forEach(page => {
        page.classList.toggle("hidden", page.id !== pageId);
    });
    document.querySelectorAll("nav button").forEach(button => {
        button.classList.toggle("active", button.dataset.page === pageId);
    });
    document.querySelectorAll(".guest-only").forEach(el => el.classList.toggle("hidden", !!currentUser));
    document.querySelectorAll(".user-only").forEach(el => el.classList.toggle("hidden", !currentUser));

    if (pageId === "mine") showMyComplaints();
    if (pageId === "admin") showAdmin();
    window.scrollTo(0, 0);
}

document.querySelectorAll("button[data-page]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

/* ---------- Register, login, logout ---------- */

byId("registerForm").addEventListener("submit", async event => {
    event.preventDefault();
    const users = loadData("users", []);
    const email = byId("regEmail").value.trim().toLowerCase();

    if (users.some(user => user.email === email)) {
        showMessage("That email is already registered.");
        return;
    }

    users.push({
        name: byId("regName").value.trim(),
        email: email,
        roll: byId("regRoll").value.trim(),
        password: await hashPassword(byId("regPassword").value)
    });

    if (!saveData("users", users)) return;
    event.target.reset();
    byId("loginEmail").value = email;
    showPage("login");
    showMessage("Account created. Please login.");
});

byId("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const email = byId("loginEmail").value.trim().toLowerCase();
    const password = await hashPassword(byId("loginPassword").value);
    const user = loadData("users", []).find(u => u.email === email && u.password === password);

    if (!user) {
        showMessage("Email or password is incorrect.");
        return;
    }

    currentUser = { name: user.name, email: user.email };
    saveData("currentUser", currentUser);
    event.target.reset();
    showPage("complaint");
    showMessage("Welcome, " + user.name);
});

byId("logoutButton").addEventListener("click", () => {
    currentUser = null;
    saveData("currentUser", null);
    showPage("home");
    showMessage("Logged out.");
});

/* ---------- Submit a complaint ---------- */

// Makes the photo smaller so it fits in localStorage
function resizeImage(file) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
            const scale = Math.min(1, 800 / Math.max(image.width, image.height));
            const canvas = document.createElement("canvas");
            canvas.width = image.width * scale;
            canvas.height = image.height * scale;
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(image.src);
            resolve(canvas.toDataURL("image/jpeg", 0.7));
        };
        image.onerror = reject;
        image.src = URL.createObjectURL(file);
    });
}

byId("complaintForm").addEventListener("submit", async event => {
    event.preventDefault();
    const file = byId("complaintPhoto").files[0];
    let photo = "";

    if (file) {
        try {
            photo = await resizeImage(file);
        } catch (error) {
            showMessage("That image could not be read.");
            return;
        }
    }

    const complaints = loadData("complaints", []);
    const complaint = {
        id: "CMP" + (1001 + complaints.length),
        title: byId("complaintTitle").value.trim(),
        category: byId("complaintCategory").value,
        location: byId("complaintLocation").value.trim(),
        description: byId("complaintDescription").value.trim(),
        photo: photo,
        email: currentUser.email,
        status: "Pending",
        date: Date.now()
    };

    complaints.push(complaint);
    if (!saveData("complaints", complaints)) return;

    event.target.reset();
    byId("charCount").textContent = 0;
    showPage("mine");
    showMessage("Submitted. Your complaint ID is " + complaint.id);
});

byId("complaintDescription").addEventListener("input", event => {
    byId("charCount").textContent = event.target.value.length;
});

/* ---------- Show complaints ---------- */

// view is "track" (public), "mine" (student) or "admin"
function complaintCard(c, view) {
    const statusClass = "status-" + c.status.toLowerCase().replace(" ", "-");
    let html = `
        <article class="panel complaint">
            <h3>${escapeHtml(c.title)}</h3>
            <span class="status ${statusClass}">${c.status}</span>
            <p class="note">${c.id} | ${c.category} | ${new Date(c.date).toLocaleDateString("en-IN")}</p>`;

    // Private details are hidden on the public tracking page
    if (view !== "track") {
        html += `
            <p>${escapeHtml(c.description)}</p>
            <p class="note">Location: ${escapeHtml(c.location)}</p>`;
        if (c.photo) html += `<img class="small-image" src="${c.photo}" alt="Attached photo">`;
    }

    if (view === "admin") {
        const options = STATUSES.map(s => `<option ${s === c.status ? "selected" : ""}>${s}</option>`).join("");
        html += `
            <p class="note">Student: ${escapeHtml(c.email)}</p>
            <label>Update status <select data-id="${c.id}">${options}</select></label>`;
        if (c.feedback) html += `<p class="note">Feedback: ${c.feedback.rating}/5 ${escapeHtml(c.feedback.comment)}</p>`;
    }

    if (view === "mine" && c.status === "Resolved") {
        if (c.feedback) {
            html += `<p class="note">You rated this ${c.feedback.rating}/5. Thank you.</p>`;
        } else {
            html += `
                <form class="feedback filters" data-id="${c.id}">
                    <select name="rating" aria-label="Rating" required>
                        <option value="">Rate the fix</option>
                        <option value="5">5 - Excellent</option>
                        <option value="4">4 - Good</option>
                        <option value="3">3 - Okay</option>
                        <option value="2">2 - Poor</option>
                        <option value="1">1 - Bad</option>
                    </select>
                    <input name="comment" aria-label="Comment" placeholder="Comment (optional)">
                    <button type="submit">Send Feedback</button>
                </form>`;
        }
    }

    return html + "</article>";
}

function showMyComplaints() {
    const mine = loadData("complaints", []).filter(c => c.email === currentUser.email).reverse();
    byId("myComplaints").innerHTML = mine.length
        ? mine.map(c => complaintCard(c, "mine")).join("")
        : `<p class="panel">No complaints yet.</p>`;
}

byId("trackForm").addEventListener("submit", event => {
    event.preventDefault();
    const id = byId("trackId").value.trim().toUpperCase();
    const complaint = loadData("complaints", []).find(c => c.id === id);
    byId("trackResult").innerHTML = complaint
        ? complaintCard(complaint, "track")
        : `<p class="panel complaint">No complaint found with that ID.</p>`;
});

// Feedback forms are created later, so listen on the parent
byId("myComplaints").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.target;
    const complaints = loadData("complaints", []);
    const complaint = complaints.find(c => c.id === form.dataset.id);
    complaint.feedback = {
        rating: form.elements.rating.value,
        comment: form.elements.comment.value.trim()
    };
    if (!saveData("complaints", complaints)) return;
    showMyComplaints();
    showMessage("Feedback sent.");
});

/* ---------- Admin ---------- */

function showAdmin() {
    byId("adminLoginArea").classList.toggle("hidden", isAdmin);
    byId("adminDashboard").classList.toggle("hidden", !isAdmin);
    if (!isAdmin) return;

    const complaints = loadData("complaints", []);
    const search = byId("searchBox").value.toLowerCase();
    const filter = byId("statusFilter").value;

    const counts = [["Total", complaints.length]];
    STATUSES.forEach(s => counts.push([s, complaints.filter(c => c.status === s).length]));
    byId("stats").innerHTML = counts
        .map(([label, count]) => `<div class="panel">${label}<h2>${count}</h2></div>`)
        .join("");

    const list = complaints
        .filter(c => !filter || c.status === filter)
        .filter(c => `${c.id} ${c.title} ${c.location}`.toLowerCase().includes(search))
        .reverse();
    byId("allComplaints").innerHTML = list.length
        ? list.map(c => complaintCard(c, "admin")).join("")
        : `<p class="panel complaint">No matching complaints.</p>`;
}

byId("adminForm").addEventListener("submit", event => {
    event.preventDefault();
    // Demo only: a real website must check this on a server
    if (byId("adminName").value !== "demo" || byId("adminPassword").value !== "demo1234") {
        showMessage("Wrong admin details.");
        return;
    }
    isAdmin = true;
    event.target.reset();
    showAdmin();
});

byId("adminLogoutButton").addEventListener("click", () => {
    isAdmin = false;
    showAdmin();
});

byId("allComplaints").addEventListener("change", event => {
    const complaints = loadData("complaints", []);
    const complaint = complaints.find(c => c.id === event.target.dataset.id);
    complaint.status = event.target.value;
    if (!saveData("complaints", complaints)) return;
    showAdmin();
    showMessage("Status updated.");
});

byId("searchBox").addEventListener("input", showAdmin);
byId("statusFilter").addEventListener("change", showAdmin);

document.querySelectorAll("[data-show]").forEach(box => {
    box.addEventListener("change", () => {
        byId(box.dataset.show).type = box.checked ? "text" : "password";
    });
});

showPage("home");

