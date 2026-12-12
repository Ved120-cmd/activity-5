/* =========================================
   BOOKNEST - MAIN JAVASCRIPT
========================================= */


/* BOOK COLLECTION */

const initialBooks = [
    {
        id: 1,
        title: "The Silent Patient",
        author: "Alex Michaelides",
        category: "Fiction",
        isbn: "9781250301697",
        cover: 1,
        available: true
    },
    {
        id: 2,
        title: "Atomic Habits",
        author: "James Clear",
        category: "Self-help",
        isbn: "9780735211292",
        cover: 2,
        available: true
    },
    {
        id: 3,
        title: "A Brief History of Time",
        author: "Stephen Hawking",
        category: "Science",
        isbn: "9780553380163",
        cover: 3,
        available: true
    },
    {
        id: 4,
        title: "The Hobbit",
        author: "J.R.R. Tolkien",
        category: "Fantasy",
        isbn: "9780547928227",
        cover: 4,
        available: true
    },
    {
        id: 5,
        title: "The Lean Startup",
        author: "Eric Ries",
        category: "Technology",
        isbn: "9780307887894",
        cover: 5,
        available: true
    },
    {
        id: 6,
        title: "Wings of Fire",
        author: "A.P.J. Abdul Kalam",
        category: "Biography",
        isbn: "9788173711466",
        cover: 6,
        available: true
    },
    {
        id: 7,
        title: "The Book Thief",
        author: "Markus Zusak",
        category: "Fiction",
        isbn: "9780375842207",
        cover: 7,
        available: true
    },
    {
        id: 8,
        title: "Clean Code",
        author: "Robert C. Martin",
        category: "Technology",
        isbn: "9780132350884",
        cover: 8,
        available: true
    }
];


/* LOAD SAVED DATA */

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        return fallback;
    }
}

let books = loadData("booknest_books", initialBooks);
let users = loadData("booknest_users", []);
let currentUser = loadData("booknest_currentUser", null);

let authMode = "login";
let toastTimer;


/* SAVE DATA */

function saveData() {
    localStorage.setItem("booknest_books", JSON.stringify(books));
    localStorage.setItem("booknest_users", JSON.stringify(users));
    localStorage.setItem("booknest_currentUser", JSON.stringify(currentUser));
}


/* =========================================
   PAGE NAVIGATION
========================================= */

function showPage(page) {

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    const target = document.getElementById(page + "Page");

    if (target) {
        target.classList.remove("hidden");
    }

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");

        if (link.getAttribute("href") === "#" + page) {
            link.classList.add("active");
        }
    });

    if (page === "catalogue") {
        renderCatalogue();
    }

    if (page === "dashboard") {
        renderDashboard();
    }

    if (page === "wishlist") {
        renderWishlist();
    }

    closeMobileMenu();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* MOBILE MENU */

function toggleMenu() {
    document.getElementById("mainNav").classList.toggle("open");
}

function closeMobileMenu() {
    document.getElementById("mainNav").classList.remove("open");
}


/* =========================================
   BOOK COVER IMAGES
========================================= */

function getBookCover(book) {

    const isbnList = {
        1: "9781250301697",
        2: "9780735211292",
        3: "9780553380163",
        4: "9780547928227",
        5: "9780307887894",
        6: "9788173711466",
        7: "9780375842207",
        8: "9780132350884"
    };

    const isbn = book.isbn || isbnList[book.id];

    if (!isbn) {
        return "";
    }

    return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
}


/* =========================================
   BOOK CARD
========================================= */

function bookCard(book, borrowed = false) {

    const isWishlisted = currentUser &&
        (currentUser.wishlist || []).includes(book.id);

    return `
        <article class="book-card">

            <div class="cover cover-${book.cover}">

                <img
                    src="${getBookCover(book)}"
                    alt="${escapeHTML(book.title)} book cover"
                    loading="lazy"
                    onerror="this.style.display='none'"
                >

            </div>

            <div class="book-info">

                <h3>${escapeHTML(book.title)}</h3>

                <p class="book-author">
                    by ${escapeHTML(book.author)}
                </p>

                <div class="book-meta">

                    <span class="tag">
                        ${escapeHTML(book.category)}
                    </span>

                    <span>
                        ${
                            borrowed
                                ? "Borrowed"
                                : book.available
                                    ? "Available"
                                    : "Unavailable"
                        }
                    </span>

                </div>

                <button
                    class="book-action ${borrowed ? "return" : ""}"
                    onclick="${
                        borrowed
                            ? `returnBook(${book.id})`
                            : `borrowBook(${book.id})`
                    }"
                    ${!borrowed && !book.available ? "disabled" : ""}
                >
                    ${
                        borrowed
                            ? "Return book"
                            : book.available
                                ? "Borrow book"
                                : "Currently borrowed"
                    }
                </button>

                <button
                    class="book-wishlist-btn"
                    onclick="toggleWishlist(${book.id})"
                >
                    ${isWishlisted ? "♥ Remove from wishlist" : "♡ Add to wishlist"}
                </button>

            </div>

        </article>
    `;
}


/* ESCAPE HTML */

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[character]));

}


/* =========================================
   FEATURED BOOKS
========================================= */

function renderFeatured() {

    const container = document.getElementById("featuredBooks");

    if (!container) return;

    container.innerHTML = books
        .slice(0, 4)
        .map(book => bookCard(book))
        .join("");

}


/* =========================================
   BOOK CATALOGUE
========================================= */

function renderCatalogue() {

    const searchInput = document.getElementById("searchInput");
    const categoryFilter = document.getElementById("categoryFilter");

    if (!searchInput || !categoryFilter) return;

    const search = searchInput.value.toLowerCase().trim();
    const category = categoryFilter.value;

    const filtered = books.filter(book => {

        const matchesCategory =
            category === "All" || book.category === category;

        const matchesSearch =
            `${book.title} ${book.author} ${book.category}`
                .toLowerCase()
                .includes(search);

        return matchesCategory && matchesSearch;

    });

    document.getElementById("bookCount").textContent =
        `Showing ${filtered.length} of ${books.length} books`;

    document.getElementById("catalogueBooks").innerHTML =
        filtered.length
            ? filtered.map(book => bookCard(book)).join("")
            : `<div class="empty-state">
                No books found. Try another search.
               </div>`;

}


/* CATEGORY FILTER */

function filterByCategory(category) {

    showPage("catalogue");

    document.getElementById("categoryFilter").value = category;

    renderCatalogue();

}


/* =========================================
   WISHLIST
========================================= */

function toggleWishlist(id) {

    if (!currentUser) {

        openAuth("login");

        showToast("Please log in to save your favourite books.");

        return;
    }

    if (!currentUser.wishlist) {
        currentUser.wishlist = [];
    }

    const index = currentUser.wishlist.indexOf(id);

    if (index === -1) {

        currentUser.wishlist.push(id);

        showToast("Book added to your wishlist!");

    } else {

        currentUser.wishlist.splice(index, 1);

        showToast("Book removed from your wishlist.");

    }

    updateUserRecord();

    saveData();

    renderFeatured();
    renderCatalogue();
    renderWishlist();
    renderDashboard();

}


function renderWishlist() {

    const container = document.getElementById("wishlistBooks");

    if (!container) return;

    if (!currentUser) {

        container.innerHTML = `
            <div class="empty-state">
                Please log in to view your wishlist.
                <br><br>
                <button class="btn btn-primary"
                    onclick="openAuth('login')">
                    Log in
                </button>
            </div>
        `;

        return;
    }

    const wishlist = currentUser.wishlist || [];

    const savedBooks = books.filter(book =>
        wishlist.includes(book.id)
    );

    container.innerHTML = savedBooks.length
        ? savedBooks.map(book => bookCard(book)).join("")
        : `
            <div class="empty-state">
                Your wishlist is empty.
                <br><br>
                Explore the library and save books you love!
                <br><br>
                <button class="btn btn-primary"
                    onclick="showPage('catalogue')">
                    Explore books
                </button>
            </div>
        `;

}


/* =========================================
   DASHBOARD
========================================= */

function renderDashboard() {

    if (!currentUser) {

        showPage("home");

        return;
    }

    const borrowed = books.filter(book =>
        (book.borrowedBy || "") === currentUser.email
    );

    const wishlist = currentUser.wishlist || [];

    document.getElementById("welcomeName").textContent =
        currentUser.name;

    document.getElementById("borrowedCount").textContent =
        borrowed.length;

    document.getElementById("availableCount").textContent =
        books.filter(book => book.available).length;

    document.getElementById("wishlistCount").textContent =
        wishlist.length;

    document.getElementById("borrowedBooks").innerHTML =
        borrowed.length
            ? borrowed.map(book => bookCard(book, true)).join("")
            : `
                <div class="empty-state">
                    You have no borrowed books yet.
                    Explore the catalogue and find your next read!
                    <br><br>
                    <button class="btn btn-primary"
                        onclick="showPage('catalogue')">
                        Explore books
                    </button>
                </div>
            `;

}


/* =========================================
   BORROW BOOK
========================================= */

function borrowBook(id) {

    if (!currentUser) {

        openAuth("login");

        showToast("Please log in to borrow a book.");

        return;
    }

    const book = books.find(book => book.id === id);

    if (!book || !book.available) return;

    book.available = false;
    book.borrowedBy = currentUser.email;

    saveData();

    renderFeatured();
    renderCatalogue();
    renderDashboard();
    renderWishlist();

    showToast("Book borrowed successfully!");

}


/* =========================================
   RETURN BOOK
========================================= */

function returnBook(id) {

    const book = books.find(book => book.id === id);

    if (!book || book.borrowedBy !== currentUser?.email) {
        return;
    }

    book.available = true;

    delete book.borrowedBy;

    saveData();

    renderDashboard();
    renderCatalogue();
    renderFeatured();
    renderWishlist();

    showToast("Book returned. Thank you!");

}


/* =========================================
   LOGIN AND REGISTRATION
========================================= */

function openAuth(mode) {

    authMode = mode;

    document.getElementById("authModal").classList.remove("hidden");

    document.getElementById("authError").textContent = "";

    document.getElementById("authForm").reset();

    const register = mode === "register";

    document.getElementById("authTitle").textContent =
        register ? "Create your account" : "Welcome back";

    document.getElementById("authSubtitle").textContent =
        register
            ? "Join BookNest and start exploring."
            : "Log in to continue your reading journey.";

    document.getElementById("nameLabel").classList.toggle(
        "hidden",
        !register
    );

    document.getElementById("nameInput").required = register;

    document.getElementById("authSubmit").textContent =
        register ? "Create account" : "Log in";

    document.getElementById("switchAuth").innerHTML = register
        ? `Already a member?
           <button type="button" onclick="openAuth('login')">
               Log in
           </button>`
        : `New to BookNest?
           <button type="button" onclick="openAuth('register')">
               Create an account
           </button>`;

}


function closeAuth() {

    document.getElementById("authModal").classList.add("hidden");

}


/* UPDATE USER RECORD */

function updateUserRecord() {

    if (!currentUser) return;

    const index = users.findIndex(user =>
        user.email === currentUser.email
    );

    if (index !== -1) {
        users[index] = currentUser;
    }

}


/* AUTH FORM SUBMISSION */

document.getElementById("authForm").addEventListener("submit", event => {

    event.preventDefault();

    const name = document.getElementById("nameInput").value.trim();

    const email = document.getElementById("emailInput")
        .value.trim().toLowerCase();

    const password = document.getElementById("passwordInput").value;

    const error = document.getElementById("authError");


    if (authMode === "register") {

        if (name.length < 2) {

            error.textContent = "Please enter a valid name.";

            return;
        }

        if (password.length < 6) {

            error.textContent =
                "Password must contain at least 6 characters.";

            return;
        }

        if (users.some(user => user.email === email)) {

            error.textContent =
                "An account with this email already exists.";

            return;
        }

        currentUser = {
            name,
            email,
            password,
            wishlist: []
        };

        users.push(currentUser);

        showToast("Account created. Welcome to BookNest!");

    } else {

        const user = users.find(user =>
            user.email === email && user.password === password
        );

        if (!user) {

            error.textContent =
                "Incorrect email or password. Please try again.";

            return;
        }

        currentUser = user;

        if (!currentUser.wishlist) {
            currentUser.wishlist = [];
        }

        showToast("Welcome back, " + user.name + "!");

    }


    saveData();

    closeAuth();

    updateNavigation();

    showPage("dashboard");

});


/* =========================================
   NAVIGATION ACCOUNT DISPLAY
========================================= */

function updateNavigation() {

    const loggedIn = !!currentUser;

    document.getElementById("navActions")
        .classList.toggle("hidden", loggedIn);

    document.getElementById("userActions")
        .classList.toggle("hidden", !loggedIn);

    document.getElementById("dashboardLink")
        .classList.toggle("hidden", !loggedIn);

    document.getElementById("navUser").textContent =
        loggedIn ? `Hi, ${currentUser.name}` : "";

}


/* =========================================
   LOGOUT
========================================= */

function logout() {

    currentUser = null;

    saveData();

    updateNavigation();

    renderWishlist();

    showPage("home");

    showToast("You have been logged out.");

}


/* =========================================
   TOAST NOTIFICATIONS
========================================= */

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 2600);

}


/* =========================================
   INITIALIZE WEBSITE
========================================= */

renderFeatured();

renderCatalogue();

renderWishlist();

updateNavigation();