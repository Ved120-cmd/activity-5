# CampusConnect prototype

A working front-end prototype of **CampusConnect**, a website where students of one college can buy, sell, swap or give away used books and study materials, chat with each other and meet on campus.

Made for **Activity 3 (Quick prototyping)** of the PICT CSI Students Branch co-curricular activity, Semester I, 2026-27. Group 2.

## What you can do in the prototype

| Module | What works |
|---|---|
| Accounts | Sign up with a college email (only `@ms.pict.edu` addresses are accepted). A 6-digit one-time code is checked before the account is created. Profile with branch, year and semester. Log out and log back in. |
| Finding a book | Home page with books for your semester, recently added books and free items. Search by title, author, subject or ISBN. Filters for listing type, category, branch, year, semester, condition and maximum price. Sort by newest or price. |
| Listing a book | Sell, swap or give away. Title suggestions from a built-in book list that fill in the author, subject and semester. ISBN check (10 or 13 digits with the check digit). Condition grade with its meaning. Price with a negotiable switch, or what you want in exchange. Up to 4 photos. Meet-up spot on campus. |
| Book page | Photos (or a generated cover), price, condition and its meaning, year and semester, meet-up spot, seller with a verified-student badge, and safety tips. |
| Making the deal | Chat with the seller, ready-made questions, and an offer box. Sample sellers reply automatically so the chat can be tried alone (marked "Demo reply"). The seller can mark the item as sold, swapped or given away, or delete it. |
| Trust and safety | College-email accounts only, verified badge, report a listing, safety tips on every book page. |

The 12 books already on the site and their sellers are sample data made up for the demo.

## How to run it

No installation is needed.

1. Download or clone this folder.
2. Open `index.html` in Chrome, Edge or Firefox. (In VS Code you can also right-click `index.html` and use **Open with Live Server**.)
3. Sign up with any address ending in `@ms.pict.edu`, for example `yourname@ms.pict.edu`. The prototype cannot send emails, so it shows the one-time code on the screen.

To start again with only the sample data, go to **My books → Reset demo data**.

## Files

```
campusconnect/
├── index.html            page skeleton: top bar, navigation, footer
├── css/style.css         all styles, light and dark theme, phone layout
├── js/data.js            branches, years, condition grades, meet-up spots, book list, sample listings
├── js/store.js           saves users, listings and chats in the browser (localStorage)
├── js/app.js             pages, search and filters, sell form, chat, routing
└── tests/
    ├── test_prototype.py automated browser test of the main user journey
    ├── sample-photo.jpg  photo used by the upload test
    ├── results.json      results of the last test run
    └── screenshots/      screenshots taken during the test
```

## How it works

- **Pages.** The part of the address after `#` decides which page is shown, for example `#browse`, `#sell` or `#book-b3`. `app.js` listens for changes to it and draws the right page.
- **Data.** A listing is a JavaScript object with its type (sell, swap or free), title, author, ISBN, subject, branch, year, semester, condition, price, photos, meet-up spot, seller and status. Users and chats are stored the same way.
- **Saving.** There is no server yet, so everything is saved in the browser's `localStorage`. Data stays after a reload but is only visible in that one browser.
- **Photos.** Uploaded photos are shrunk to at most 720 px on a canvas and stored as JPEG data.
- **Safety in the code.** Everything a user types is escaped before it is shown on a page, so typed HTML cannot run.

## Testing

The test opens the prototype in a browser and goes through 17 checks: sign-up with a wrong email and a wrong code, sign-up, semester books, search, filters, form checks, listing a book with a photo, finding it, trust details, chat and offers, swaps, reporting, marking as sold, reload, phone layout, and logging back in.

```
pip install playwright
playwright install chromium
python tests/test_prototype.py
```

Results are written to `tests/results.json`. The last run passed 17 of 17 checks.

## Limits of this prototype

- Data is stored only in the browser that created it, so two students on different phones can't see each other's listings yet.
- The one-time code is shown on screen instead of being emailed.
- Sample sellers answer chats automatically. Real chats need a server.
- ISBN auto-fill uses a small built-in book list instead of an online book database.

## Next steps

- Add the backend (Node.js or PHP) and a MySQL database for users, listings and chats.
- Send the one-time code by email.
- Look up book details by ISBN from an online book API.
- Deploy the website to the cloud (Activity 6).
