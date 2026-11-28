// Teacher-format checks: compare an assignment with the rules taken from the
// teacher's format file (or typed in by the student). Every finding is evidence
// from this file only. Nothing here grades work or edits the student's file.
//
// Status meaning, as elsewhere in SubmitSafe:
//   PASS   the rule was checked and met.
//   FAIL   the rule was checked on fully readable text and not met.
//   REVIEW the rule could not be checked reliably (scan, partial text, Word page
//          layout), or the result needs a human decision.

const norm = text => String(text).normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const words = text => String(text).trim() ? String(text).trim().split(/\s+/u).length : 0;
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "2. Results:" and "Result" are the same heading; "a) Aim -" and "Aim" too.
export function headingKey(text) {
    return norm(text)
        .replace(/^(?:\d+(?:\.\d+)*|[ivx]+|[a-z])[.)]\s+/, "")
        .replace(/^(?:\d+(?:\.\d+)*)\s+/, "")
        .replace(/[\s:.\-–—]+$/, "")
        .split(" ").map(word => word.length > 3 ? word.replace(/s$/, "") : word).join(" ");
}

// A line counts as a section heading when it is the heading itself, or the
// heading followed by a colon/dash and inline content ("Aim: To study ...").
function headingPosition(lines, section) {
    const key = headingKey(section);
    if (!key) return -1;
    const keyWords = key.split(" ").length;
    return lines.findIndex(line => {
        const lineKey = headingKey(line);
        if (lineKey === key) return true;
        const inline = norm(line).replace(/^(?:\d+(?:\.\d+)*|[ivx]+|[a-z])[.)]\s+/, "");
        const head = inline.split(/\s*[:\-–—]\s+|\s*:\s*/)[0];
        if (head !== inline && headingKey(head) === key) return true;
        return lineKey.startsWith(key + " ") && words(lineKey) <= keyWords + 3;
    });
}

// "functions" also matches "function"; phrases allow any spacing between words.
function topicPattern(topic) {
    const parts = norm(topic).split(" ").filter(Boolean).map(word => {
        const stem = word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
        return escapeRegExp(stem) + (/[a-z]$/.test(stem) ? "(?:s|es)?" : "");
    });
    return new RegExp("(?:^|[^\\p{L}\\p{N}])" + parts.join("[\\s\\-_]+") + "(?![\\p{L}\\p{N}])", "iu");
}

const COVER_ALIASES = {
    "roll no": /\broll\s*(?:no\.?|number|#)?\b/i,
    "roll number": /\broll\s*(?:no\.?|number|#)?\b/i,
    "prn": /\bprn\b/i,
    "division": /\bdiv(?:ision)?\b/i,
    "div": /\bdiv(?:ision)?\b/i
};
const FILENAME_PLACEHOLDERS = new Set(["name", "rollno", "roll", "rollnumber", "subject", "class", "div", "division",
    "prn", "date", "id", "studentname", "firstname", "lastname", "surname", "course", "coursecode", "subjectcode",
    "experiment", "expno", "experimentno", "batch", "sem", "semester", "branch", "title", "assignment", "assignmentno", "topic", "year"]);

export function teacherChecks(report, segments = []) {
    const rules = report.requirements;
    const findings = [];
    const coverage = {};
    const analysis = report.analysis;
    const text = segments.map(segment => segment.text).join("\n");
    const lines = text.split("\n").map(line => line.trim()).filter(Boolean);
    const readable = analysis.status !== "failed" && text.trim().length > 0;
    const complete = readable && analysis.status === "complete";
    const textCoverage = !readable ? "not-assessed" : complete ? "complete" : "partial";
    const isPDF = report.file.extension === "pdf";
    const failedToOpen = analysis.status === "failed";

    function add(ruleId, key, label, status, detail, suggestion, evidence = {}) {
        findings.push({
            id: "teacher-" + (findings.length + 1), ruleId, fingerprint: ruleId + "|" + norm(key),
            label: label.slice(0, 180), status, severity: status === "fail" ? "high" : "medium",
            detail: detail.slice(0, 2500), suggestion, evidence, location: { kind: "document" }
        });
    }
    const unreadable = (ruleId, label, what) => add(ruleId, "unreadable", label, "review",
        "We could not read the text of this file, so we could not check " + what + ". " +
        (failedToOpen ? "The file could not be opened." : "It may be a scan or photo."),
        "Open your file and check " + what + " yourself against the teacher's format.");

    // 1. Page limits. PDF page counts are facts; Word page counts depend on layout.
    if (rules.minPages !== null || rules.maxPages !== null) {
        const range = rules.minPages !== null && rules.maxPages !== null ? rules.minPages + "–" + rules.maxPages + " pages" :
            rules.minPages !== null ? "at least " + rules.minPages + " page(s)" : "at most " + rules.maxPages + " page(s)";
        const label = "Teacher Page Limit";
        if (isPDF && Number.isInteger(analysis.pageCount)) {
            const pages = analysis.pageCount;
            const tooFew = rules.minPages !== null && pages < rules.minPages;
            const tooMany = rules.maxPages !== null && pages > rules.maxPages;
            add("teacher.pages", "pages", label, tooFew || tooMany ? "fail" : "pass",
                "Your PDF has " + pages + " page(s). Your teacher asked for " + range + ".",
                tooFew ? "Add the missing content so the PDF reaches at least " + rules.minPages + " pages, then export it again." :
                    tooMany ? "Shorten or remove material so the PDF has no more than " + rules.maxPages + " pages, then export it again." :
                        "No change needed.",
                { actualPages: pages, minPages: rules.minPages, maxPages: rules.maxPages });
            coverage["teacher.pages"] = "complete";
        } else {
            const saved = analysis.docxSavedPages;
            add("teacher.pages", "pages", label, "review",
                (isPDF ? "We could not count the pages of this PDF. " :
                    saved ? "Word last saved this file as " + saved + " page(s), but Word page counts change with fonts, margins and printers. " :
                        "Word files do not store a reliable page count. ") + "Your teacher asked for " + range + ".",
                "Open the file in Word (or export it as PDF) and confirm it has " + range + ".",
                { savedPages: saved || null, minPages: rules.minPages, maxPages: rules.maxPages });
            coverage["teacher.pages"] = "not-assessed";
        }
    }

    // 2. Word limits, counted on the extracted text.
    if (rules.minWords !== null || rules.maxWords !== null) {
        const label = "Teacher Word Limit";
        const range = rules.minWords !== null && rules.maxWords !== null ? rules.minWords.toLocaleString() + "–" + rules.maxWords.toLocaleString() + " words" :
            rules.minWords !== null ? "at least " + rules.minWords.toLocaleString() + " words" : "at most " + rules.maxWords.toLocaleString() + " words";
        if (!readable) unreadable("teacher.words", label, "the word count");
        else {
            const count = words(text);
            const tooFew = rules.minWords !== null && count < rules.minWords;
            const tooMany = rules.maxWords !== null && count > rules.maxWords;
            // With partial text, "too many" is still certain; "too few" is not.
            const status = tooMany ? "fail" : tooFew ? (complete ? "fail" : "review") : complete ? "pass" : "review";
            add("teacher.words", "words", label, status,
                "We counted about " + count.toLocaleString() + " words in the readable text. Your teacher asked for " + range + "." +
                (complete ? " Counts can differ slightly from Word's own count." : " Some text could not be read, so the real total may be higher."),
                tooFew ? "Add more content to reach " + range + "." : tooMany ? "Shorten your writing to " + range + "." : "No change needed.",
                { words: count, minWords: rules.minWords, maxWords: rules.maxWords });
        }
        coverage["teacher.words"] = textCoverage;
    }

    // 3. Typed or handwritten. A scan is never proof of handwriting (no OCR).
    if (rules.assignmentType) {
        const label = rules.assignmentType === "typed" ? "Typed Submission" : "Handwritten Submission";
        const kind = analysis.classification;
        const scanPages = analysis.pages.filter(page => page.needsReview).map(page => page.page);
        let status = "review", detail, suggestion;
        if (failedToOpen) {
            detail = "The file could not be opened, so we could not tell whether it is typed or handwritten.";
            suggestion = "Fix the file problem shown above, then check again.";
        } else if (rules.assignmentType === "typed") {
            if (kind === "text-based" || (kind === "text-with-images" && isPDF)) {
                status = "pass";
                detail = "Selectable typed text was found" + (kind === "text-with-images" ? ", and the pictures are alongside text, not full-page scans." : ".");
                suggestion = "No change needed.";
            } else if (kind === "text-with-images") {
                detail = "Typed text was found, and the Word file also contains " + analysis.imageCount + " picture(s). If any picture is a scanned or photographed page, it may not count as typed.";
                suggestion = "Check that every page is typed. Replace scanned pages with typed text if your teacher requires it.";
            } else if (kind === "no-readable-text") {
                detail = "No typed text was found. This looks like a scan or photo, but your teacher asked for a typed submission.";
                suggestion = "Submit a typed version (for example, export from Word or Google Docs as PDF).";
            } else {
                detail = "Page(s) " + scanPages.join(", ") + " look like scans or pictures with little typed text. Your teacher asked for a typed submission.";
                suggestion = "Check those pages. If they are scanned or handwritten, replace them with typed text.";
            }
        } else if (kind === "text-based") {
            status = "fail";
            detail = "This file contains typed text and no scanned pages, but your teacher asked for a handwritten submission.";
            suggestion = "Write the assignment by hand, then scan or photograph it clearly and save it as PDF.";
        } else if (kind === "text-with-images") {
            detail = "This file contains typed text as well as pictures. Your teacher asked for a handwritten submission.";
            suggestion = "Make sure the assignment itself is handwritten and scanned, not typed.";
        } else {
            detail = "This file looks scanned or photographed. SubmitSafe cannot read handwriting, so it cannot confirm the pages are handwritten or legible.";
            suggestion = "Open the file and check every page is handwritten, complete and easy to read.";
        }
        add("teacher.assignment-type", "writing", label, status, detail, suggestion,
            { required: rules.assignmentType, classification: kind, pages: scanPages });
        coverage["teacher.assignment-type"] = status === "review" ? (failedToOpen ? "not-assessed" : "partial") : "complete";
    }

    // 4. Filename. A rule with digits/codes is a literal; "RollNo_Name_Subject" is a template.
    if (rules.filenamePattern) {
        const pattern = rules.filenamePattern.replace(/\.(pdf|docx?)$/i, "").trim();
        const name = report.file.name.replace(/\.[^.]+$/, "");
        const separator = pattern.includes("_") ? "_" : pattern.includes("-") ? "-" : null;
        const tokens = separator ? pattern.split(separator).map(token => token.trim()).filter(Boolean) : [pattern];
        const isTemplate = tokens.every(token => /^[A-Za-z .]+$/.test(token)) &&
            tokens.some(token => FILENAME_PLACEHOLDERS.has(token.toLowerCase().replace(/[\s.]/g, "")));
        const label = "Teacher Filename Rule";
        if (!isTemplate) {
            const ok = name.toLowerCase().includes(pattern.toLowerCase());
            add("teacher.filename", "filename", label, ok ? "pass" : "fail",
                "Your file is named “" + report.file.name + "”. Your teacher's rule: the name must contain “" + pattern + "”.",
                ok ? "No change needed." : "Rename the file so it contains “" + pattern + "”, then upload it again.",
                { pattern, name: report.file.name });
        } else {
            const parts = separator ? name.split(separator).filter(Boolean) : [name];
            const ok = parts.length === tokens.length && !/\s/.test(name);
            add("teacher.filename", "filename", label, ok ? "pass" : "review",
                "Your file is named “" + report.file.name + "”. Your teacher's format is “" + pattern + "” (" + tokens.length +
                " part(s)" + (separator ? " separated by “" + separator + "”" : "") + "). " +
                (ok ? "The structure matches; check each part has your real details." : "The structure does not seem to match."),
                ok ? "Double-check each part of the name (for example your roll number) is correct." :
                    "Rename the file to follow “" + pattern + "”, using your own details and no spaces.",
                { pattern, name: report.file.name });
        }
        coverage["teacher.filename"] = "complete";
    }

    // 5. Required sections, then their order.
    if (rules.requiredSections.length) {
        if (!readable) unreadable("teacher.sections", "Required Sections", "the required sections");
        else {
            const positions = rules.requiredSections.map(section => ({ section, at: headingPosition(lines, section) }));
            const missing = positions.filter(item => item.at < 0);
            for (const { section } of missing) {
                add("teacher.sections", section, "Missing section: " + section, complete ? "fail" : "review",
                    "We could not find a “" + section + "” heading" + (complete ? "." : " in the text we could read. It may be on a page we could not read."),
                    "Add a “" + section + "” section with that heading. If it is there under a different name, rename the heading to match your teacher's format.",
                    { section });
            }
            if (!missing.length) {
                add("teacher.sections", "all", "Required Sections", "pass",
                    "All " + positions.length + " required section(s) were found: " + rules.requiredSections.join(", ") + ".",
                    "No change needed.", { sections: rules.requiredSections });
            }
            const found = positions.filter(item => item.at >= 0);
            if (rules.sectionOrderMatters && found.length > 1) {
                const actual = [...found].sort((a, b) => a.at - b.at).map(item => item.section);
                const inOrder = actual.every((section, index) => section === found[index].section);
                add("teacher.section-order", "order", "Section Order", inOrder ? "pass" : "fail",
                    inOrder ? "The sections we found are in your teacher's order." :
                        "Teacher's order: " + found.map(item => item.section).join(" → ") + ". Your file: " + actual.join(" → ") + ".",
                    inOrder ? "No change needed." : "Move the sections so they follow your teacher's order.",
                    { expected: found.map(item => item.section), actual });
                coverage["teacher.section-order"] = textCoverage;
            }
        }
        coverage["teacher.sections"] = textCoverage;
    }

    // 6. Required topics or keywords. Absence of a word is a prompt, not proof.
    if (rules.requiredTopics.length) {
        if (!readable) unreadable("teacher.topics", "Required Topics", "the required topics");
        else {
            const missing = rules.requiredTopics.filter(topic => !topicPattern(topic).test(text));
            for (const topic of missing) {
                add("teacher.topics", topic, "Topic not mentioned: " + topic, "review",
                    "Your teacher listed “" + topic + "” as a required topic, but we did not find that word in the readable text.",
                    "Check that you have covered “" + topic + "”. If you have, consider naming it clearly so the reader can find it.",
                    { topic });
            }
            if (!missing.length) {
                add("teacher.topics", "all", "Required Topics", "pass",
                    "All " + rules.requiredTopics.length + " required topic(s) are mentioned: " + rules.requiredTopics.join(", ") + ".",
                    "No change needed.", { topics: rules.requiredTopics });
            }
        }
        coverage["teacher.topics"] = textCoverage;
    }

    // 7. Cover-page details, looked for near the start of the document.
    if (rules.coverFields.length) {
        if (!readable) unreadable("teacher.cover", "Cover Page Details", "the cover page details");
        else {
            const start = text.slice(0, 1500);
            const missing = rules.coverFields.filter(field => {
                const pattern = COVER_ALIASES[norm(field)] || new RegExp("(?:^|[^\\p{L}])" + escapeRegExp(field).replace(/\s+/g, "\\s*") + "(?![\\p{L}])", "iu");
                return !pattern.test(start);
            });
            for (const field of missing) {
                add("teacher.cover", field, "Cover detail not found: " + field, "review",
                    "We did not find “" + field + "” near the start of your file. Your teacher's format lists it as a cover page detail.",
                    "Add “" + field + "” to your cover page. If it is inside a picture, check it yourself.", { field });
            }
            if (!missing.length) {
                add("teacher.cover", "all", "Cover Page Details", "pass",
                    "All cover page details were found near the start: " + rules.coverFields.join(", ") + ".",
                    "Check that each detail is filled in correctly.", { fields: rules.coverFields });
            }
        }
        coverage["teacher.cover"] = textCoverage;
    }

    return { findings, coverage };
}
