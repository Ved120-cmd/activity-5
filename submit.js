import { analyzeDocument, normalizeRequirements, formatBytes, MIB } from "./document-checker.js";
import { inspectContent } from "./content-inspector.js";
import { loadAssessment, saveAssessment, revisionRequirements } from "./comparison.js";
import { loadTeacherRules, clearTeacherRules, describeRules, hasTeacherRules } from "./teacher-rules.js";

const button = document.getElementById("checkBtn");
const result = document.getElementById("result");
const assignment = document.getElementById("assignment");
const documentInfo = document.getElementById("documentInfo");
const maxFileSizeInput = document.getElementById("maxFileSize");
const maxFileUnit = document.getElementById("maxFileUnit");
const notice = document.getElementById("workflowNotice");
const teacherBox = document.getElementById("teacherRules");
const isRevision = new URLSearchParams(window.location.search).get("mode") === "revision";
let isChecking = false;
let revisionReady = true;
let teacherRules = null;

// The size limit can be typed in KB or MB (1 MB = 1024 KB, as Windows shows sizes).
const UNIT_BYTES = { KB: 1024, MB: MIB };
function enteredBytes() {
    return Number(maxFileSizeInput.value) * (UNIT_BYTES[maxFileUnit.value] || MIB);
}

// A fixed limit (teacher rules or the original's snapshot) is shown read-only,
// in KB when it is under 1 MB so small limits stay readable.
function showFixedLimit(bytes) {
    const unit = bytes < MIB ? "KB" : "MB";
    maxFileUnit.value = unit;
    maxFileSizeInput.value = String(+(bytes / UNIT_BYTES[unit]).toFixed(4));
    maxFileSizeInput.readOnly = true;
    maxFileUnit.disabled = true;
}

function element(tag, text = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

// Show the teacher's rules as text only. In revision mode the original's frozen
// snapshot is shown, because a revision must be checked with the same rules.
function showTeacherRules(rules, editable) {
    teacherBox.replaceChildren();
    if (!hasTeacherRules(rules)) {
        if (editable) {
            const hint = element("p", "Have your teacher's format or instructions? ", "teacher-rules-hint");
            const link = element("a", "Add it first");
            link.href = "teacher-requirements.html";
            hint.append(link, document.createTextNode(" and we will check your file against it."));
            teacherBox.append(hint);
        }
        return;
    }
    const card = element("div", "", "teacher-rules-card");
    const heading = element("p");
    heading.append(element("strong", "Teacher format rules"),
        document.createTextNode(rules.sourceFile ? " from " + rules.sourceFile : " (entered by you)"));
    const list = element("ul", "", "teacher-rules-list");
    for (const rule of describeRules(rules)) list.append(element("li", rule));
    card.append(heading, list);
    if (editable) {
        const actions = element("div", "", "teacher-rules-actions");
        const edit = element("a", "Edit rules");
        edit.href = "teacher-requirements.html";
        const remove = element("button", "Don't use these rules");
        remove.type = "button";
        remove.addEventListener("click", () => {
            clearTeacherRules();
            teacherRules = null;
            maxFileSizeInput.readOnly = false;
            maxFileSizeInput.value = "";
            maxFileUnit.disabled = false;
            maxFileUnit.value = "MB";
            showTeacherRules(null, true);
        });
        actions.append(edit, remove);
        card.append(actions);
    } else {
        card.append(element("p", "These rules come from your original upload and stay fixed for revisions."));
    }
    teacherBox.append(card);
}

function showWorkflow() {
    if (!isRevision) {
        notice.textContent = "Start with your original assignment. It becomes the fixed original for later revisions. A new original replaces the previous comparison only after its results save successfully.";
        teacherRules = loadTeacherRules();
        if (teacherRules?.maxFileBytes) {
            // The teacher's size limit is used as given; the student cannot change it here.
            showFixedLimit(teacherRules.maxFileBytes);
        }
        showTeacherRules(teacherRules, true);
        return;
    }
    try {
        const state = loadAssessment().state;
        const requirements = revisionRequirements(state);
        showFixedLimit(requirements.maxFileBytes);
        button.textContent = "Check revised assignment";
        notice.textContent = "Comparing with " + state.baseline.file.name + ". The original requirements stay fixed: maximum " +
            formatBytes(requirements.maxFileBytes) + ". The first original is kept across further revisions.";
        showTeacherRules(requirements, false);
    } catch (error) {
        revisionReady = false;
        button.disabled = true;
        notice.textContent = error.message + " Use Submit Assessment in the navigation to begin again.";
    }
}
showWorkflow();

button.addEventListener("click", async function() {
    if (isChecking || !revisionReady) return;
    if (!assignment.files.length) {
        result.textContent = "Please upload an assignment first.";
        result.className = "alert theme-warning mt-3";
        assignment.focus();
        return;
    }
    const maximumBytes = enteredBytes();
    if (!isRevision && (!Number.isFinite(maximumBytes) || maximumBytes < 1)) {
        result.textContent = "Please enter a valid maximum file size greater than zero.";
        result.className = "alert theme-danger mt-3";
        maxFileSizeInput.focus();
        return;
    }
    isChecking = true;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    const originalText = button.textContent;
    button.textContent = "Checking...";
    documentInfo.textContent = "";
    result.className = "alert theme-warning mt-3";
    try {
        // Read the saved snapshot even if the read-only input was altered in developer tools.
        // Teacher rules are merged here; their size limit wins over the typed one.
        const requirements = isRevision ? revisionRequirements(loadAssessment().state) :
            normalizeRequirements({ ...(teacherRules || {}), maxFileBytes: teacherRules?.maxFileBytes || maximumBytes });
        const assessment = await analyzeDocument(assignment.files[0], requirements, message => { result.textContent = message; });
        result.textContent = "Checking supported content patterns...";
        assessment.report.inspection = inspectContent(assessment.segments, assessment.report);
        // Full text and file bytes never enter sessionStorage.
        assessment.segments.length = 0;
        saveAssessment(assessment.report, { revision: isRevision });
        window.location.assign("results.html");
    } catch (error) {
        result.textContent = error.message || "This assessment could not be completed. Please try again.";
        result.className = "alert theme-danger mt-3";
        documentInfo.textContent = "Your previous saved original has not been replaced unless the new report was saved successfully.";
    } finally {
        isChecking = false;
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.textContent = originalText;
    }
});
