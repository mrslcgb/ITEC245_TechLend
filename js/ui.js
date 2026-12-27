// Hides every section except the one the officer picked so the page doesn't reload.
function showSection(sectionId) {
    const sections = document.querySelectorAll(".view");
    sections.forEach((view) => {
        view.hidden = view.id !== sectionId;
    });
}

// Hooks up each top button to its matching section using data-section.
const menuButtons = document.querySelectorAll(".menu-btn");
menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
        showSection(button.dataset.section);
    });
});

// Starts on the dashboard view.
showSection("dashboard");