// Teacher Format page: read the teacher's file, let the student confirm the rules,
// save them for this tab, then continue to Submit.
import { readReferenceText, normalizeRequirements, MIB } from "./document-checker.js";
import { parseTeacherText, loadTeacherRules, saveTeacherRules, clearTeacherRules, describeRules, hasTeacherRules } from "./teacher-rules.js";

const $ = id => document.getElementById(id);
const fileInput = $("teacherFile");
const extractButton = $("extractBtn");
let selectedFile = null;
let sourceFile = null;

function status(id, message, isError = false) {
    $(id).textContent = message;
    $(id).classList.toggle("is-error", isError);
}

// The size limit can be entered in KB or MB (1 MB = 1024 KB).
const UNIT_BYTES = { KB: 1024, MB: MIB };
const lines = value => value.split(/\n/).map(item => item.trim()).filter(Boolean);
const setValue = (id, value) => { $(id).value = value == null ? "" : String(value); };

function fillForm(rules) {
    const types = rules.allowedTypes || [];
    setValue("allowedTypes", types.length > 1 ? "both" : types[0] || "");
    // Limits under 1 MB are shown in KB, so "500 KB" stays 500 KB instead of a rounded MB value.
    const unit = rules.maxFileBytes && rules.maxFileBytes < MIB ? "KB" : "MB";
    setValue("maxFileUnit", unit);
    setValue("maxFileMB", rules.maxFileBytes ? +(rules.maxFileBytes / UNIT_BYTES[unit]).toFixed(2) : "");
    setValue("assignmentType", rules.assignmentType || "either");
    setValue("filenamePattern", rules.filenamePattern);
    for (const id of ["minPages", "maxPages", "minWords", "maxWords"]) setValue(id, rules[id]);
    setValue("requiredSections", (rules.requiredSections || []).join("\n"));
    setValue("requiredTopics", (rules.requiredTopics || []).join("\n"));
    setValue("coverFields", (rules.coverFields || []).join("\n"));
    $("sectionOrderMatters").checked = Boolean(rules.sectionOrderMatters);
    sourceFile = rules.sourceFile || sourceFile;
}

// Validate with the same function the checker uses, so a saved rule set can
// never be rejected later on Submit. A placeholder size is used when blank.
function collectRules() {
    const number = id => $(id).value.trim() === "" ? null : Number($(id).value);
    const size = number("maxFileMB");
    const bytes = size === null ? null : size * (UNIT_BYTES[$("maxFileUnit").value] || MIB);
    if (bytes !== null && (!Number.isFinite(bytes) || bytes < 1 || bytes > 100 * MIB)) {
        throw new Error("Enter a maximum file size above zero and up to 100 MB, or leave it blank.");
    }
    const type = $("allowedTypes").value;
    const rules = {
        allowedTypes: type === "both" ? ["docx", "pdf"] : type ? [type] : [],
        maxFileBytes: bytes === null ? null : Math.floor(bytes),
        minPages: number("minPages"), maxPages: number("maxPages"),
        minWords: number("minWords"), maxWords: number("maxWords"),
        assignmentType: $("assignmentType").value,
        filenamePattern: $("filenamePattern").value.trim() || null,
        requiredSections: lines($("requiredSections").value),
        sectionOrderMatters: $("sectionOrderMatters").checked,
        requiredTopics: lines($("requiredTopics").value),
        coverFields: lines($("coverFields").value),
        sourceFile
    };
    normalizeRequirements({ ...rules, maxFileBytes: rules.maxFileBytes || MIB });
    return rules;
}

fileInput.addEventListener("change", () => {
    selectedFile = fileInput.files?.[0] || null;
    extractButton.disabled = !selectedFile;
    status("extractStatus", "");
    $("fileMeta").textContent = selectedFile ? selectedFile.name + " · " + (selectedFile.size / MIB).toFixed(2) + " MB" : "No file selected.";
});

extractButton.addEventListener("click", async () => {
    if (!selectedFile) return;
    extractButton.disabled = true;
    extractButton.textContent = "Reading...";
    status("extractStatus", "Reading the file in your browser...");
    try {
        const { text, truncated } = await readReferenceText(selectedFile);
        if (!text.trim()) {
            throw new Error("No selectable text was found. This may be a scan or photo, so please type the rules below yourself.");
        }
        const { rules, found } = parseTeacherText(text, selectedFile.name.split(/[\\/]/).pop().slice(0, 200));
        fillForm(rules);
        status("extractStatus", found.length ?
            "Found: " + found.join(", ") + ". Check every field below against your teacher's instructions." + (truncated ? " Only the first part of a very long file was read." : "") :
            "The text was read, but no rules were recognised. Please fill in the fields below yourself.");
        $("rulesHeading").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
        status("extractStatus", error.message || "This file could not be read.", true);
    } finally {
        extractButton.disabled = !selectedFile;
        extractButton.textContent = "Read rules from file";
    }
});

$("clearForm").addEventListener("click", () => {
    $("teacherRequirementsForm").reset();
    clearTeacherRules();
    selectedFile = null;
    sourceFile = null;
    fileInput.value = "";
    extractButton.disabled = true;
    $("fileMeta").textContent = "No file selected.";
    $("savedNotice").hidden = true;
    status("extractStatus", "");
    status("saveStatus", "Rules cleared. Submit will use only the size limit you enter there.");
});

$("teacherRequirementsForm").addEventListener("submit", event => {
    event.preventDefault();
    try {
        const rules = collectRules();
        if (!hasTeacherRules(rules) && !rules.maxFileBytes) {
            throw new Error("No rules were entered. Fill in at least one field, or choose “Skip” if your teacher gave no format.");
        }
        saveTeacherRules(rules);
        status("saveStatus", "Rules saved. Opening Submit...");
        window.location.assign("submit.html");
    } catch (error) {
        status("saveStatus", error.message || "Please check the values entered.", true);
    }
});

// Editing: show rules saved earlier in this tab.
const saved = loadTeacherRules();
if (saved) {
    fillForm(saved);
    $("savedNotice").hidden = false;
    $("savedNotice").textContent = "Rules already saved" + (saved.sourceFile ? " from " + saved.sourceFile : "") + ": " +
        (describeRules(saved).join(" · ") || "no limits") + ". Edit them below or clear them.";
}
