import { loadAssessment, compareReports } from "./comparison.js";
import { createRecommendations } from "./smart-fix-center.js";
import { locationLabel, reviewWording } from "./content-inspector.js";
import { formatBytes } from "./document-checker.js";
import { describeRules, hasTeacherRules } from "./teacher-rules.js";

const { state, message } = loadAssessment();
const report = state?.current;
const validStatuses = ["pass", "fail", "review"];

// All uploaded strings and saved values are rendered as text, never innerHTML.
function node(tagName, text = "", className = "") {
    const element = document.createElement(tagName);
    element.textContent = String(text).slice(0, 3000);
    if (className) element.className = className;
    return element;
}

// Status words remain visible as well as coloured, so meaning does not rely on colour.
function tag(status) {
    const value = validStatuses.includes(status) ? status : "review";
    return node("span", value.toUpperCase(), "check-tag " + value);
}

function empty(container, text) {
    container.append(node("p", text, "results-empty"));
}

// Reuse one safe, keyboard-accessible link from advice and comparison cards.
function findingLink(findingId) {
    if (!/^finding-\d+$/.test(findingId)) return null;
    const link = node("a", "View highlighted passage", "passage-link");
    link.href = "#" + findingId;
    link.addEventListener("click", () => {
        document.getElementById(findingId)?.focus({ preventScroll: true });
    });
    return link;
}

// Summary totals describe actual checks and findings, not unconfigured teacher rules.
function displayChecks() {
    const checks = [...report.checks, ...report.teacher.findings];
    const counts = [...checks, ...report.inspection.findings];
    for (const [status, id] of [["pass", "passedCount"], ["fail", "failedCount"], ["review", "reviewCount"]]) {
        document.getElementById(id).textContent = counts.filter(item => item.status === status).length;
    }
    document.getElementById("reportFileName").textContent = report.file.name;
    document.getElementById("reportSubtitle").textContent = state.isRevision ?
        "Here are the checks for your revised copy. Scroll down to see what changed from your first upload." :
        "Here are your file checks and the parts worth reviewing. You can upload a revised copy when you are ready.";
    const container = document.getElementById("checksList");
    container.replaceChildren();
    for (const check of checks) {
        const row = node("div", "", "check-row");
        const content = node("div");
        content.append(node("h3", check.label), node("p", check.detail));
        row.append(content, tag(check.status));
        container.append(row);
    }
    const rules = report.requirements;
    document.getElementById("requirementsSummary").textContent = "Size limit for this assessment: " + formatBytes(rules.maxFileBytes) +
        ". Accepted formats: " + (rules.allowedTypes || ["pdf", "docx"]).join(", ").toUpperCase() + ". " +
        (hasTeacherRules(rules) ?
            "Teacher format" + (rules.sourceFile ? " (" + rules.sourceFile + ")" : "") + ": " + describeRules(rules).join(" · ") +
                ". Its checks appear in Detailed Validation with a teacher rule name." :
            "No teacher format was added. You can add one on the Teacher Format page before your next check.");
}

// Recommendations link back to the matching highlighted evidence where available.
function displayFixCenter() {
    const container = document.getElementById("smartFixCenter");
    container.replaceChildren();
    const recommendations = createRecommendations(report);
    if (!recommendations.length) {
        empty(container, "There is nothing to fix based on the checks we ran. Give your assignment a final read before submitting it.");
        return;
    }
    for (const recommendation of recommendations) {
        const article = node("article", "", "fix-item");
        const heading = node("div", "", "finding-heading");
        heading.append(node("h3", recommendation.label), tag(recommendation.status));
        article.append(heading, node("p", recommendation.location, "results-muted"),
            node("p", recommendation.explanation), node("p", "Next step: " + recommendation.action));
        const link = recommendation.canPreview ? findingLink(recommendation.findingId) : null;
        if (link) article.append(link);
        container.append(article);
    }
}

// Build three safe text pieces around a bounded mark; never insert uploaded markup.
function highlightedPreview(preview, label = "Passage to check", showLocation = true) {
    const box = node("div", "", "text-preview");
    if (!preview || typeof preview.text !== "string") return box;
    const text = preview.text.slice(0, 800);
    const start = Number.isInteger(preview.highlightStart) ? Math.max(0, Math.min(text.length, preview.highlightStart)) : 0;
    const end = Number.isInteger(preview.highlightEnd) ? Math.max(start, Math.min(text.length, preview.highlightEnd)) : start;
    box.append(node("p", label, "preview-title"));
    if (showLocation) box.append(node("p", locationLabel(preview.location), "preview-location"));
    const passage = node("p", "", "preview-passage");
    passage.append(document.createTextNode(text.slice(0, start)), node("mark", text.slice(start, end)),
        document.createTextNode(text.slice(end)));
    box.append(passage);
    if (preview.clipped) box.append(node("p", "This is a short extract. Open your file to read the surrounding text.", "results-muted"));
    return box;
}

// Each finding includes its location, uncertainty and a source passage for review.
function displayInspector() {
    const container = document.getElementById("contentFindings");
    container.replaceChildren();
    const inspection = report.inspection;
    const count = inspection.findings.length;
    document.getElementById("inspectionSummary").textContent = inspection.status === "complete" ?
        (count ? "We found " + count + (count === 1 ? " thing" : " things") + " worth checking. Each note below explains why and what you can do." :
            "We did not find any of the text patterns we check for.") :
        inspection.truncated ? "We have shown the first 50 things to check. Please read through the rest of your assignment too." :
            "We could not check all of the text. Review the notes below and any parts of the file we could not read.";
    if (!inspection.findings.length) {
        empty(container, inspection.status === "complete" ?
            "Nothing was flagged by these text checks. You should still read the assignment and check your teacher's instructions." :
            "We have no text findings to show because the check was not complete. Open the file and review the unreadable or unchecked parts yourself.");
        return;
    }
    inspection.findings.forEach((finding, index) => {
        const article = node("article", "", "finding-card");
        article.id = /^finding-\d+$/.test(finding.id) ? finding.id : "finding-safe-" + index;
        article.tabIndex = -1;
        const wording = reviewWording(finding);
        const heading = node("div", "", "finding-heading");
        heading.append(node("h3", wording.label), tag(finding.status));
        const priority = { high: "High", medium: "Medium", low: "Low" }[finding.severity] || "Medium";
        article.append(heading, node("p", "Review priority: " + priority, "results-muted"),
            node("p", wording.detail), node("p", "Next step: " + wording.suggestion),
            highlightedPreview(finding.preview));
        if (finding.relatedPreview) {
            // Identical wording can be the evidence for repetition. Show one copy
            // first; let the student expand the earlier occurrence when needed.
            const related = finding.relatedPreview;
            const samePreview = related.text === finding.preview?.text &&
                related.highlightStart === finding.preview?.highlightStart && related.highlightEnd === finding.preview?.highlightEnd &&
                locationLabel(related.location) === locationLabel(finding.preview?.location);
            if (!samePreview) {
                const details = node("details", "", "related-passage");
                details.append(node("summary", (wording.relatedLabel || "Show related passage") + " — " + locationLabel(related.location)),
                    highlightedPreview(related, "Passage to compare with", false));
                article.append(details);
            }
        }
        container.append(article);
    });
}

// One finding gets one change group. REVIEW describes its certainty, not a second group.
function displayComparison() {
    document.getElementById("reviseLink").hidden = false;
    const summary = document.getElementById("comparisonSummary");
    const container = document.getElementById("comparisonGroups");
    container.replaceChildren();
    const files = document.getElementById("comparisonFiles");
    files.replaceChildren();
    files.hidden = !state.isRevision;
    if (!state.isRevision) {
        summary.textContent = "Your original is saved: " + state.baseline.file.name +
            ". After making your changes, choose Upload revised assignment below. We will check it against this original using the same size limit and rules.";
        return;
    }
    const comparison = compareReports(state.baseline, report);
    summary.textContent = comparison.compatible ?
        "Here is what changed from your first upload to your latest revision. Both use the same size limit and checking rules. Your first upload stays as the original, even if you check more revisions." :
        "These files used different checking rules, so we cannot compare them fairly. Start a new assessment to check both with the same rules.";
    for (const [label, file] of [["Original — your first upload", state.baseline.file], ["Revised — your latest upload", report.file]]) {
        const card = node("div", "", "comparison-file");
        card.append(node("p", label, "results-muted"), node("strong", file.name), node("p", formatBytes(file.size), "results-muted"));
        files.append(card);
    }
    const groups = [
        ["resolved", "No longer found", "These were flagged in your original, but were not found when we checked the revised copy.", "No original findings are listed here."],
        ["remaining", "Still found", "These were in your original and are still in the revised copy. Check whether they need changing.", "None of the original findings were found again."],
        ["added", "New in this revision", "These were found in the revised copy, but not in the original parts we could check.", "No new findings were detected."],
        ["manual", "Could not compare", "We could not check one of the files fully, or the file format or rules changed. These need a manual check.", "All detected findings could be compared."]
    ];
    for (const [key, title, description, emptyText] of groups) {
        const section = node("section", "", "comparison-group comparison-" + key);
        section.append(node("h3", title + " (" + comparison[key].length + ")"));
        section.append(node("p", description, "results-muted"));
        if (!comparison[key].length) empty(section, emptyText);
        for (const item of comparison[key]) {
            const row = node("div", "", "comparison-item");
            const finding = item.finding;
            const wording = reviewWording(finding);
            const source = item.source === "original" ? "In your original: " : "In your revised copy: ";
            row.append(node("h4", wording.label), node("p", item.note || wording.detail),
                node("p", source + locationLabel(finding.location), "results-muted"));
            // A short quote identifies the observation, especially after it disappears.
            // It is displayed once, even when both files contain identical wording.
            if (finding.quote) row.append(node("blockquote", finding.quote.slice(0, 300), "comparison-quote"));
            if (key !== "resolved") row.append(tag(finding.status));
            if ((key === "remaining" || key === "added") && wording.suggestion) row.append(node("p", "Next step: " + wording.suggestion));
            const link = item.source === "revised" && finding.domain === "content" ? findingLink(finding.id) : null;
            if (link) row.append(link);
            section.append(row);
        }
        container.append(section);
    }
}

if (!report) {
    document.getElementById("reportSubtitle").textContent = message;
    for (const id of ["smartFixCenter", "contentFindings", "comparisonGroups"]) {
        const container = document.getElementById(id);
        container.replaceChildren();
        empty(container, "Run a new assessment to load this section.");
    }
} else {
    displayChecks();
    displayFixCenter();
    displayInspector();
    displayComparison();
}
