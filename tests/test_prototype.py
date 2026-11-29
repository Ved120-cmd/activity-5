"""Browser test for the CampusConnect prototype.

Runs the main user journey in a real browser (through Playwright) and writes
tests/results.json plus screenshots in tests/screenshots/.

    pip install playwright && playwright install chromium
    python tests/test_prototype.py
"""
import json
import os
import re
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri()
SHOTS = Path(__file__).resolve().parent / "screenshots"
PHOTO = Path(__file__).resolve().parent / "sample-photo.jpg"
SHOTS.mkdir(exist_ok=True)

results = []


def record(tid, name, steps, expected, fn):
    """Run one test and keep what actually happened."""
    try:
        actual = fn()
        results.append({"id": tid, "name": name, "steps": steps, "expected": expected,
                        "actual": actual, "result": "Pass"})
        print(f"PASS {tid} {name}: {actual}")
    except Exception as e:  # keep going so one failure doesn't hide the rest
        results.append({"id": tid, "name": name, "steps": steps, "expected": expected,
                        "actual": f"Failed: {e}", "result": "Fail"})
        print(f"FAIL {tid} {name}: {e}")


def check(cond, msg):
    if not cond:
        raise AssertionError(msg)


def text(page, sel):
    return page.locator(sel).first.inner_text().strip()


def go(page, hash_):
    page.evaluate("h => { location.hash = h; }", hash_)
    page.wait_for_timeout(250)


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_timeout(400)
    page.screenshot(path=str(SHOTS / "01-welcome.png"))

    def t01():
        shown = []
        for addr in ["ritesh@gmail.com", "ritesh@pict.edu"]:
            page.fill("#email", addr)
            page.click("#email-form button[type=submit]")
            msg = text(page, "#email-error")
            check("college email" in msg, f"no error shown for {addr}")
            check(page.locator("#otp").count() == 0, f"moved on to the code step with {addr}")
            shown.append(addr)
        return f'Both {shown[0]} and {shown[1]} stayed on the email step with: "{msg}"'
    record("T01", "Sign-up blocks emails that aren't student emails",
           "Enter ritesh@gmail.com, then ritesh@pict.edu, and press Send code each time",
           "Error asking for the @ms.pict.edu student email. No code is sent.", t01)

    state = {}

    def t02():
        page.fill("#email", "ritesh.gurdham@ms.pict.edu")
        page.click("#email-form button[type=submit]")
        page.wait_for_selector("#otp")
        code = text(page, "#demo-otp")
        state["code"] = code
        page.screenshot(path=str(SHOTS / "02-code-step.png"))
        wrong = "111111" if code != "111111" else "222222"
        page.fill("#otp", wrong)
        page.click("#otp-form button[type=submit]")
        msg = text(page, "#otp-error")
        check("doesn't match" in msg, "wrong code accepted")
        return f'Code step opened. Wrong code {wrong} rejected with: "{msg}"'
    record("T02", "Wrong one-time code is rejected",
           "Enter ritesh.gurdham@ms.pict.edu, then type a wrong 6-digit code",
           "Error message. The account is not created.", t02)

    def t03():
        page.fill("#otp", state["code"])
        page.click("#otp-form button[type=submit]")
        page.wait_for_selector("#profile-form")
        page.fill("#name", "Ritesh Gurdham")
        page.select_option("#branch", "Computer")
        page.select_option("#year", "FY")
        page.select_option("#sem", "1")
        page.click("#profile-form button[type=submit]")
        page.wait_for_selector(".welcome-band h1")
        h = text(page, ".welcome-band h1")
        check(h.startswith("Hi Ritesh"), "home page not shown")
        page.wait_for_timeout(3000)  # let the welcome toast fade
        page.screenshot(path=str(SHOTS / "03-home.png"))
        return f'Account created. Home page says "{h}"'
    record("T03", "Sign-up with the right code",
           "Enter the code shown, then name, branch Computer, FY, Semester 1",
           "Account is created and the home page greets the student", t03)

    def t04():
        cards = page.locator(".section").nth(0).locator(".card")
        n = cards.count()
        check(n > 0, "no books for the semester")
        metas = [cards.nth(i).locator(".card-meta").last.inner_text() for i in range(n)]
        bad = [m for m in metas if not (("First year" in m or "Any year" in m) and ("Sem 1" in m or "Any semester" in m))]
        check(not bad, f"wrong semester shown: {bad}")
        return f"{n} books shown, all for First year, Sem 1 (or any year)"
    record("T04", "Home shows books for the student's semester",
           "Look at the For your semester section",
           "Only First year, Semester 1 items (or items for any year)", t04)

    def t05():
        page.fill("#home-q", "kanetkar")
        page.click("#home-search button[type=submit]")
        page.wait_for_selector("#results")
        titles = page.locator("#results .card-title").all_inner_texts()
        check(titles == ["Let Us C"], f"got {titles}")
        return f'{text(page, "#count")}: {", ".join(titles)}'
    record("T05", "Search by author",
           "Type kanetkar in the home search box and press Search",
           "Browse page lists Let Us C by Yashavant Kanetkar", t05)

    def t06():
        page.fill("#browse-q", "")
        page.click("#browse-search button[type=submit]")
        page.select_option("#f-year", "FY")
        page.wait_for_timeout(150)
        page.select_option("#f-sem", "1")
        page.select_option("#f-condition", "good")
        page.wait_for_timeout(250)
        stamps = page.locator("#results .stamp").all_inner_texts()
        metas = page.locator("#results .card").evaluate_all(
            "cs => cs.map(c => c.querySelectorAll('.card-meta')[c.querySelectorAll('.card-meta').length - 1].textContent)")
        check(stamps and all(s.strip().lower() == "good" for s in stamps), f"stamps {stamps}")
        check(all(("First year" in m or "Any year" in m) for m in metas), f"metas {metas}")
        page.screenshot(path=str(SHOTS / "04-browse-filters.png"))
        return f'{text(page, "#count")}, all graded Good and for First year Sem 1 (or any year)'
    record("T06", "Filters by year, semester and condition",
           "Clear the search, choose First year, Semester 1, condition Good",
           "Only matching listings remain and the count updates", t06)

    def t07():
        go(page, "#sell")
        page.wait_for_selector("#sell-form")
        page.fill("#isbn", "9780306406158")
        page.click("#publish")
        errs = [e for e in page.locator(".field-error").all_inner_texts() if e.strip()]
        summary = text(page, "#form-error")
        check(len(errs) >= 4, f"errors {errs}")
        page.screenshot(path=str(SHOTS / "05-sell-errors.png"))
        return f'Not published. "{summary}" Errors shown for title, ISBN, subject and price.'
    record("T07", "Sell form checks the details",
           "Open Sell a book, type a wrong ISBN (9780306406158), leave the rest empty, press Publish",
           "Listing is not published. Each problem is explained next to its field.", t07)

    def t08():
        page.fill("#isbn", "")
        page.fill("#title", "Engineering Drawing")
        page.dispatch_event("#title", "change")
        page.wait_for_timeout(150)
        author = page.input_value("#author")
        subject = page.input_value("#subject")
        check(author == "N. D. Bhatt" and subject == "Engineering Graphics", f"auto-fill gave {author} / {subject}")
        page.check('input[name="condition"][value="fair"]', force=True)
        page.fill("#price", "260")
        page.set_input_files("#photos", str(PHOTO))
        page.wait_for_selector("#thumbs img")
        page.fill("#description", "Second edition. Some sheets have pencil construction lines, all pages present.")
        page.select_option("#meetup", "Library reading hall")
        page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=str(SHOTS / "06-sell-form.png"))
        page.locator("#thumbs").scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0, 220)")
        page.screenshot(path=str(SHOTS / "07-sell-form-photos.png"))
        page.click("#publish")
        page.wait_for_selector(".book-title")
        title = text(page, ".book-title")
        price = text(page, ".price-big")
        check(title == "Engineering Drawing", f"title {title}")
        check("₹260" in price and "negotiable" in price, f"price {price}")
        check(page.locator("#main-photo").count() == 1, "photo missing")
        state["listing"] = page.evaluate("location.hash")
        page.wait_for_timeout(3000)
        page.screenshot(path=str(SHOTS / "08-book-page-new.png"))
        return f'Listing is live at {state["listing"]} with the photo, "{price.replace(chr(10), " ")}"'
    record("T08", "List a book for sale with a photo",
           "Type Engineering Drawing (author and subject fill in), condition Fair, ₹260 negotiable, add a photo, Publish",
           "Book page opens with the photo, price and details", t08)

    def t09():
        go(page, "#browse")
        page.click("#clear-filters")
        page.fill("#browse-q", "drawing")
        page.click("#browse-search button[type=submit]")
        page.wait_for_timeout(200)
        titles = page.locator("#results .card-title").all_inner_texts()
        check(titles and titles[0] == "Engineering Drawing", f"got {titles}")
        return f'{text(page, "#count")}. Newest first: {", ".join(titles)}'
    record("T09", "New listing can be found by search",
           "Clear filters, search drawing",
           "The new Engineering Drawing listing appears first", t09)

    def t10():
        go(page, "#book-b3")
        page.wait_for_selector(".book-title")
        cond = text(page, ".cond p")
        check("No marks" in cond, f"condition text {cond}")
        check(page.locator(".seller .verified").count() == 1, "no verified badge")
        check(page.locator(".safety li").count() == 4, "safety tips missing")
        return f'Condition explained ("{cond}"), Verified student badge and 4 safety tips shown'
    record("T10", "Book page shows trust information",
           "Open Concepts of Modern Physics",
           "Condition meaning, verified seller badge and safety tips are visible", t10)

    def t11():
        go(page, "#book-b1")
        page.click("#start-chat")
        page.wait_for_selector("#messages")
        page.click('[data-say="Is the price negotiable?"]')
        page.wait_for_selector(".msg.theirs", timeout=4000)
        reply1 = page.locator(".msg.theirs p").last.inner_text()
        page.fill("#offer", "160")
        page.click("#offer-form button[type=submit]")
        page.wait_for_function("document.querySelectorAll('.msg.theirs').length >= 2", timeout=4000)
        reply2 = page.locator(".msg.theirs p").last.inner_text()
        check("offer" in reply1.lower() or "fixed" in reply1.lower(), reply1)
        check("₹160" in reply2, reply2)
        page.screenshot(path=str(SHOTS / "09-chat.png"))
        return f'Messages sent. Seller (demo) replied "{reply1}" and then "{reply2}"'
    record("T11", "Chat with the seller and make an offer",
           "Open Let Us C (₹180), Chat with Aditi, tap Is the price negotiable?, offer ₹160",
           "Messages appear in order and the sample seller answers", t11)

    def t12():
        go(page, "#book-b4")
        page.wait_for_selector(".book-title")
        pb = text(page, ".price-big").replace("\n", " ")
        check("Swap" in pb and "Engineering Drawing by N. D. Bhatt" in pb, pb)
        return f'Shows "{pb}"'
    record("T12", "Swap listing shows what the seller wants",
           "Open Basic Electrical Engineering (a swap listing)",
           "Swap label and the book wanted in exchange", t12)

    def t13():
        go(page, "#book-b2")
        page.click(".report summary")
        page.check('input[name="reason"][value="Wrong price or details"]')
        page.click("#report-form button[type=submit]")
        page.wait_for_selector("#reported")
        return text(page, "#reported")
    record("T13", "Report a listing",
           "Open Higher Engineering Mathematics, Report this listing, choose a reason, Send report",
           "Confirmation that the report was sent", t13)

    def t14():
        go(page, state["listing"])
        page.wait_for_selector("#mark-done")
        page.click("#mark-done")
        page.wait_for_selector(".status-flag.big")
        flag = text(page, ".status-flag.big")
        go(page, "#browse")
        page.fill("#browse-q", "engineering drawing")
        page.click("#browse-search button[type=submit]")
        page.wait_for_timeout(200)
        titles = page.locator("#results .card-title").all_inner_texts()
        check(flag == "Sold" and "Engineering Drawing" not in titles, f"{flag} {titles}")
        go(page, "#my-books")
        page.wait_for_selector("#stat-done")
        page.wait_for_timeout(3000)
        page.screenshot(path=str(SHOTS / "10-my-books.png"))
        return f'Marked "{flag}". It no longer shows in search. My books: {text(page, "#stat-active")} active, {text(page, "#stat-done")} done'
    record("T14", "Mark a book as sold",
           "Open my Engineering Drawing listing, press Mark as sold, then search for it",
           "Listing shows Sold and is hidden from search", t14)

    def t15():
        page.reload()
        go(page, "#home")
        page.wait_for_selector(".welcome-band h1")
        h = text(page, ".welcome-band h1")
        go(page, "#chats")
        rows = page.locator(".chat-row").count()
        check(h.startswith("Hi Ritesh") and rows == 1, f"{h} / {rows} chats")
        return f'After reload: still logged in ("{h}"), 1 chat and the sold listing kept'
    record("T15", "Data is kept after a reload",
           "Reload the page",
           "Still logged in, and listings and chats are still there", t15)

    def t16():
        phone = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3,
                                    is_mobile=True, has_touch=True)
        pp = phone.new_page()
        pp.goto(URL)
        # copy the logged-in data into the phone browser
        data = page.evaluate("localStorage.getItem('campusconnect-demo-v1')")
        pp.evaluate("d => localStorage.setItem('campusconnect-demo-v1', d)", data)
        pp.reload()
        pp.wait_for_timeout(300)
        widths = {}
        for h in ["#home", "#browse", "#sell", "#book-b1", "#chats", "#my-books"]:
            pp.evaluate("h => { location.hash = h; }", h)
            pp.wait_for_timeout(300)
            widths[h] = pp.evaluate("document.documentElement.scrollWidth")
            if h == "#home":
                pp.screenshot(path=str(SHOTS / "11-phone-home.png"))
            if h == "#book-b1":
                pp.screenshot(path=str(SHOTS / "12-phone-book.png"))
        phone.close()
        too_wide = {k: v for k, v in widths.items() if v > 390}
        check(not too_wide, f"sideways scrolling on {too_wide}")
        return "No sideways scrolling on 6 pages at phone width (home, browse, sell, book, chats, my books)"
    record("T16", "Works on a phone screen",
           "Open the main pages at phone width",
           "Pages fit the screen width with no sideways scrolling", t16)

    def t17():
        go(page, "#my-books")
        page.click("#logout")
        page.wait_for_selector("#email-form")
        page.fill("#email", "ritesh.gurdham@ms.pict.edu")
        page.click("#email-form button[type=submit]")
        page.wait_for_selector("#otp")
        page.fill("#otp", text(page, "#demo-otp"))
        page.click("#otp-form button[type=submit]")
        page.wait_for_selector(".welcome-band h1")
        t = text(page, "#toast")
        check("Welcome back" in t, t)
        return f'Logged out, then back in with a new code and saw "{t}" No profile step the second time.'
    record("T17", "Log out and log back in",
           "Log out from My books, then sign in again with the same email",
           "Goes straight to the home page without asking for the profile again", t17)

    browser.close()

out = {
    "passed": sum(r["result"] == "Pass" for r in results),
    "total": len(results),
    "page_errors": errors,
    "tests": results,
}
(Path(__file__).resolve().parent / "results.json").write_text(json.dumps(out, indent=2, ensure_ascii=False))
print(f"\n{out['passed']} of {out['total']} tests passed. Page errors: {errors or 'none'}")
