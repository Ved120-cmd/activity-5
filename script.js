const navButtons = document.querySelectorAll("nav button");

const panels = document.querySelectorAll(".panel");

// Function to show the selected page
function showPage(pageId) {

    // Hide all sections
    panels.forEach(function(panel) {
        panel.classList.add("hidden");
    });

    // Show the selected section
    document.getElementById(pageId).classList.remove("hidden");
}

// Add click event to navigation buttons
navButtons[0].addEventListener("click", function() {
    showPage("home");
});

navButtons[1].addEventListener("click", function() {
    showPage("register");
});

navButtons[2].addEventListener("click", function() {
    showPage("login");
});

navButtons[3].addEventListener("click", function() {
    showPage("complaint");
});

navButtons[4].addEventListener("click", function() {
    showPage("track");
});

navButtons[5].addEventListener("click", function() {
    showPage("admin");
});
