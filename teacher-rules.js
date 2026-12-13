// Reads rules out of a teacher's format text and stores the confirmed rules for
// this browser tab. Pure functions only: no DOM, no network, no file bytes stored.
// Based on the team's first teacherRequirements.js draft, with fixes for PDF line
// breaks, negated wording ("no handwritten"), arrow-separated section lists,
// file types written as "PDF (.pdf) or Word (.docx)", "must contain" filenames and topics.

export const TEACHER_STORAGE_KEY = "submitsafe:teacher:v1";

const KNOWN_HEADINGS = [
    "Title", "Abstract", "Introduction", "Aim", "Aims", "Objective", "Objectives", "Problem Statement",
    "Theory", "Apparatus", "Materials Required", "Requirements", "Procedure", "Methodology", "Method",
    "Algorithm", "Flowchart", "Pseudocode", "Code", "C Code", "Source Code", "Program", "Output",
    "Sample Output", "Test Cases", "Observation", "Observations", "Calculation", "Calculations",
    "Result", "Results", "Analysis", "Discussion", "Conclusion", "Future Scope", "References",
    "Bibliography", "Acknowledgement", "Acknowledgements", "Index", "Certificate", "Declaration",
    "Learning Outcomes", "Summary"
];
const COVER_CANDIDATES = ["Name", "Roll No", "PRN", "Class", "Division", "Subject", "Batch", "Date"];
const NEGATION = /\b(?:no|not|never|don't|do not|cannot|can't|without|except)\b/i;
const sentencesOf = text => text.split(/(?<=[.!?;])\s+|\n+/).map(s => s.trim()).filter(Boolean);
const clean = text => String(text || "").replace(/ /g, " ").replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
const titleCase = item => item.replace(/\s+/g, " ").trim().replace(/^["'“‘(]+|["'”’).,;:]+$/g, "").trim();
const numberAt = (match, group) => match ? Number(match[group]) : null;

function firstMatch(text, patterns) {
    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) return match;
    }
    return null;
}

// Lines that mention a keyword, plus the next line (a heading followed by its value).
function windowsAround(lines, keyword) {
    const windows = [];
    lines.forEach((line, index) => {
        if (keyword.test(line)) windows.push(line + "\n" + (lines[index + 1] || ""));
    });
    return windows;
}

function fileTypes(source, lines) {
    const lower = source.toLowerCase();
    const types = new Set();
    if (/\bpdf\s+only\b|\bonly\s+(?:in\s+)?pdf\b|\bsubmit\s+(?:it\s+)?(?:as|in)\s+(?:a\s+)?pdf\b|\bformat\s*:\s*pdf\b/.test(lower)) types.add("pdf");
    if (/\bdocx?\s+only\b|\bonly\s+(?:in\s+)?(?:docx?|word)\b|\bsubmit\s+(?:it\s+)?(?:as|in)\s+(?:a\s+)?(?:docx?|word)\b|\bformat\s*:\s*docx?\b/.test(lower)) types.add("docx");
    if (types.size) return [...types].sort();
    for (const window of windowsAround(lines, /file\s*types?|file\s*format|submission\s*format|accepted\s*formats?|allowed\s*formats?|\bsubmit\b|\bupload\b/i)) {
        for (const sentence of sentencesOf(window)) {
            if (NEGATION.test(sentence)) continue;
            if (/\bpdf\b/i.test(sentence)) types.add("pdf");
            if (/\bdocx\b|\b(?:ms\s*)?word\b(?!\s*(?:limit|count))/i.test(sentence)) types.add("docx");
        }
    }
    if (!types.size && /\b(?:pdf\s*(?:\/|or|and)\s*docx?|docx?\s*(?:\/|or|and)\s*pdf)\b/.test(lower)) types.add("pdf").add("docx");
    return [...types].sort();
}

function maxFileMB(source) {
    const pattern = /(\d+(?:\.\d+)?)\s*(kb|mb|gb|megabytes?|kilobytes?|gigabytes?)\b/gi;
    for (const match of source.matchAll(pattern)) {
        const before = source.slice(Math.max(0, match.index - 70), match.index).toLowerCase();
        const after = source.slice(match.index, match.index + match[0].length + 25).toLowerCase();
        if (!/size|max|exceed|limit|upload|under|less than|up to|no (?:more|larger|bigger)/.test(before + after)) continue;
        const value = Number(match[1]);
        const unit = match[2].toLowerCase();
        return unit.startsWith("k") ? value / 1024 : unit.startsWith("g") ? value * 1024 : value;
    }
    return null;
}

function limits(source, noun) {
    const n = noun + "s?";
    const range = firstMatch(source, [
        new RegExp("(\\d+)\\s*(?:-|–|—|to)\\s*(\\d+)\\s*" + n + "\\b", "i"),
        new RegExp(n + "\\s*[:\\-]?\\s*(\\d+)\\s*(?:-|–|—|to)\\s*(\\d+)\\b", "i")
    ]);
    if (range) return [numberAt(range, 1), numberAt(range, 2)];
    const exact = firstMatch(source, [new RegExp("\\b(?:exactly|only)\\s+(\\d+)\\s*" + n + "\\b", "i")]);
    if (exact) return [numberAt(exact, 1), numberAt(exact, 1)];
    const min = firstMatch(source, [
        new RegExp("(?:min(?:imum)?\\.?|at\\s+least|no\\s+(?:less|fewer)\\s+than)\\s*(?:of\\s*)?(\\d+)\\s*" + n + "\\b", "i"),
        new RegExp("(\\d+)\\s*" + n + "\\s*(?:min(?:imum)?\\b|or\\s+more)", "i")
    ]);
    const max = firstMatch(source, [
        new RegExp("(?:max(?:imum)?\\.?|up\\s+to|at\\s+most|no\\s+more\\s+than|not\\s+more\\s+than|not\\s+(?:to\\s+)?exceed(?:ing)?)\\s*(?:of\\s*)?(\\d+)\\s*" + n + "\\b", "i"),
        new RegExp("(\\d+)\\s*" + n + "\\s*(?:max(?:imum)?\\b|or\\s+(?:less|fewer))", "i")
    ]);
    return [numberAt(min, 1), numberAt(max, 1)];
}

function filenameRule(lines) {
    for (const window of windowsAround(lines, /file\s*-?\s*name|name\s+(?:your|the)\s+file|save\s+(?:the\s+|your\s+)?file\s+as|naming/i)) {
        const underscore = window.match(/[A-Za-z0-9.]+(?:_[A-Za-z0-9.]+)+/);
        if (underscore) return underscore[0].replace(/\.$/, "").replace(/\.(?:pdf|docx?)$/i, "");
        // Hyphenated rules need a capital or digit, so "case-insensitive" is ignored.
        const hyphen = [...window.matchAll(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g)].map(m => m[0]).find(t => /[A-Z0-9]/.test(t));
        if (hyphen) return hyphen;
    }
    return null;
}

function writingMode(source) {
    let typed = false, handwritten = false, noTyped = false, noHandwritten = false;
    for (const sentence of sentencesOf(source)) {
        const negated = NEGATION.test(sentence);
        if (/hand-?written|by\s+hand/i.test(sentence)) negated ? (noHandwritten = true) : (handwritten = true);
        if (/\btyped\b|type-?written|word[-\s]processed|computer[-\s]typed/i.test(sentence)) negated ? (noTyped = true) : (typed = true);
    }
    if (typed && handwritten) return "either";
    if (handwritten || (noTyped && !typed)) return "handwritten";
    if (typed || (noHandwritten && !handwritten)) return "typed";
    return "either";
}

const splitList = text => text.split(/\s*(?:->|→|=>|»|›|>|;|,|\||\band\b|\bthen\b)\s*/i)
    .map(titleCase).filter(item => item && item.split(" ").length <= 5 && !/^\d+$/.test(item));

function sections(source, lines) {
    // 1. An explicit ordered list: "Introduction -> Objective -> Algorithm".
    for (const line of lines) {
        if (/->|→|=>|»|›/.test(line)) {
            const items = splitList(line.replace(/^.*?(?:order|sections?|structure|format)\s*[:\-]\s*/i, ""));
            if (items.length >= 2) return { list: items, ordered: true };
        }
    }
    // 2. A sentence or heading followed by a list: "must include the following sections: A, B and C".
    for (const window of windowsAround(lines, /\b(?:sections?|headings?|structure)\b/i)) {
        const after = window.match(/\b(?:sections?|headings?|structure)\b[^:\n]{0,60}[:\-]\s*([^\n]+)/i)?.[1] ||
            (/\b(?:sections?|headings?|structure)\b[^\n]*$/i.test(window.split("\n")[0]) ? window.split("\n")[1] : "");
        const items = after ? splitList(after) : [];
        if (items.length >= 2) return { list: items, ordered: /\b(?:order|sequence|in this order)\b/i.test(window) };
    }
    // 3. A template file whose own headings are the required sections.
    const known = new Map(KNOWN_HEADINGS.map(h => [h.toLowerCase(), h]));
    const found = [];
    for (const line of lines) {
        const key = line.toLowerCase().replace(/^\s*(?:\d+(?:\.\d+)*|[ivx]+|[a-z])[.)]\s+/, "").replace(/[\s:.\-–—]+$/, "").trim();
        if (known.has(key) && !found.includes(known.get(key))) found.push(known.get(key));
    }
    return { list: found, ordered: found.length > 1 };
}

function topics(lines) {
    for (const [index, line] of lines.entries()) {
        const match = line.match(/^(?:required\s+|key\s+|important\s+)?(?:topics?|keywords?|concepts?)(?:\s+(?:to\s+(?:be\s+)?cover(?:ed)?|required|covered))?\s*[:\-]?\s*(.*)$/i);
        if (!match) continue;
        const items = splitList(match[1] || lines[index + 1] || "");
        if (items.length) return items;
    }
    return [];
}

function coverFields(source) {
    const area = source.match(/(?:cover|title|front|first)\s*page[\s\S]{0,240}|student\s+details[\s\S]{0,200}/i)?.[0] || "";
    return COVER_CANDIDATES.filter(field => {
        const pattern = field === "Roll No" ? /\broll\s*(?:no\.?|number)\b/i : new RegExp("\\b" + field + "\\b", "i");
        return pattern.test(area) || new RegExp("^\\s*" + (field === "Roll No" ? "roll\\s*(?:no\\.?|number)" : field) + "\\s*[:_\\-]", "im").test(source);
    });
}

// Returns a rules object in the shape normalizeRequirements() accepts, plus a list
// of what was found so the page can tell the student what to double-check.
export function parseTeacherText(text, fileName = null) {
    const source = clean(text);
    const lines = source.split("\n").map(line => line.trim()).filter(Boolean);
    const [minPages, maxPages] = limits(source, "page");
    const [minWords, maxWords] = limits(source, "word");
    const sectionResult = sections(source, lines);
    const megabytes = maxFileMB(source);
    const rules = {
        allowedTypes: fileTypes(source, lines),
        maxFileBytes: megabytes ? Math.round(megabytes * 1024 * 1024) : null,
        minPages, maxPages, minWords, maxWords,
        assignmentType: writingMode(source),
        filenamePattern: filenameRule(lines),
        requiredSections: sectionResult.list.slice(0, 20),
        sectionOrderMatters: sectionResult.ordered && sectionResult.list.length > 1,
        coverFields: coverFields(source),
        requiredTopics: topics(lines).slice(0, 15),
        sourceFile: fileName
    };
    const found = [
        rules.allowedTypes.length && "file type", rules.maxFileBytes && "file size",
        (minPages || maxPages) && "page limit", (minWords || maxWords) && "word limit",
        rules.assignmentType !== "either" && "typed/handwritten", rules.filenamePattern && "filename rule",
        rules.requiredSections.length && rules.requiredSections.length + " section(s)",
        rules.requiredTopics.length && rules.requiredTopics.length + " topic(s)",
        rules.coverFields.length && "cover page details"
    ].filter(Boolean);
    return { rules, found };
}

// Human-readable one-line summaries, shared by Submit and Results.
export function describeRules(rules) {
    if (!rules) return [];
    // Under 1 MB the limit reads in KB ("500 KB"), matching the size boxes.
    const mb = bytes => bytes < 1048576 ? (bytes / 1024).toFixed(2).replace(/\.00$/, "") + " KB" :
        (bytes / 1048576).toFixed(2).replace(/\.00$/, "") + " MB";
    const range = (min, max, noun) => min && max ? (min === max ? min + " " + noun : min + "–" + max + " " + noun) :
        min ? "at least " + min + " " + noun : max ? "at most " + max + " " + noun : null;
    return [
        rules.allowedTypes?.length ? rules.allowedTypes.map(t => t.toUpperCase()).join(" or ") : null,
        rules.maxFileBytes ? "max " + mb(rules.maxFileBytes) : null,
        range(rules.minPages, rules.maxPages, "pages"),
        range(rules.minWords, rules.maxWords, "words"),
        rules.assignmentType && rules.assignmentType !== "either" ? rules.assignmentType : null,
        rules.filenamePattern ? "filename “" + rules.filenamePattern + "”" : null,
        rules.requiredSections?.length ? rules.requiredSections.length + " sections" + (rules.sectionOrderMatters ? " in order" : "") : null,
        rules.requiredTopics?.length ? rules.requiredTopics.length + " topics" : null,
        rules.coverFields?.length ? "cover: " + rules.coverFields.join(", ") : null
    ].filter(Boolean);
}

export function hasTeacherRules(rules) {
    return Boolean(rules && (rules.allowedTypes?.length || rules.minPages || rules.maxPages || rules.minWords ||
        rules.maxWords || (rules.assignmentType && rules.assignmentType !== "either") || rules.filenamePattern ||
        rules.requiredSections?.length || rules.requiredTopics?.length || rules.coverFields?.length || rules.sourceFile));
}

// Storage can be blocked (private mode, site settings), so every access is guarded.
export function loadTeacherRules(storage = globalThis.sessionStorage) {
    try {
        const raw = storage.getItem(TEACHER_STORAGE_KEY);
        if (!raw || raw.length > 20000) return null;
        const rules = JSON.parse(raw);
        return rules && typeof rules === "object" && !Array.isArray(rules) ? rules : null;
    } catch {
        return null;
    }
}

export function saveTeacherRules(rules, storage = globalThis.sessionStorage) {
    try { storage.setItem(TEACHER_STORAGE_KEY, JSON.stringify(rules)); }
    catch { throw new Error("Browser storage is blocked or full, so the teacher's rules could not be saved. Allow site storage and try again."); }
}

export function clearTeacherRules(storage = globalThis.sessionStorage) {
    try { storage.removeItem(TEACHER_STORAGE_KEY); } catch { /* nothing saved */ }
}
