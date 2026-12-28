// Formats a local YYYY-MM-DD date so UTC-4 evenings never shift to tomorrow.
function todayString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
}

// Function expression with a default parameter so money formatting stays consistent.
const formatMoney = function (amount, currency = "TTD") {
    return Number(amount).toFixed(2) + " " + currency;
};

// Sets or clears invalid styling, aria-invalid, and optional focus on a field.
function setFieldValidity(input, errorEl, message, shouldFocus) {
    const isBad = Boolean(message);
    errorEl.textContent = message;
    input.setAttribute("aria-invalid", isBad ? "true" : "false");
    input.classList.toggle("invalid", isBad);
    if (isBad && shouldFocus) {
        input.focus();
    }
}

// Hides every section except the selected one and updates the active nav button and aria-current.
function showSection(sectionId) {
    const sections = document.querySelectorAll(".view");
    sections.forEach((view) => {
        view.hidden = view.id !== sectionId;
    });

    // Clear the previous active tab first so multiple buttons aren't left marked after a few clicks.
    const oldTab = document.querySelector(".menu-btn.active");
    if (oldTab !== null) {
        oldTab.classList.remove("active");
        oldTab.removeAttribute("aria-current");
    }

    const newTab = document.querySelector('.menu-btn[data-section="' + sectionId + '"]');
    if (newTab !== null) {
        newTab.classList.add("active");
        newTab.setAttribute("aria-current", "page");
    }
}

// Draws the equipment table safely using textContent and delegated action buttons.
function renderEquipment(equipment) {
    const body = document.getElementById("equipment-rows");
    body.textContent = "";

    if (equipment.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "No equipment matches the current search or filters.";
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }

    equipment.forEach((item) => {
        const row = document.createElement("tr");
        const values = [
            item.assetTag,
            item.name,
            item.category,
            formatMoney(item.replacementValue, ""),
            item.condition,
            item.status,
            item.completedLoans
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = String(value).trim();
            if (index === 5) {
                const badge = document.createElement("span");
                badge.textContent = item.status;
                badge.className = "status-badge " + (
                    item.status === "Available"
                        ? "status-available"
                        : item.status === "Retired" || item.status === "Under Maintenance"
                            ? "status-danger"
                            : "status-warn"
                );
                cell.textContent = "";
                cell.appendChild(badge);
            }
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        if (item.status === "Service Due" || item.status === "Under Maintenance") {
            const serviceBtn = document.createElement("button");
            serviceBtn.type = "button";
            serviceBtn.textContent = "Mark Serviced";
            serviceBtn.className = "service-btn secondary-btn";
            serviceBtn.dataset.tag = item.assetTag;
            actionCell.appendChild(serviceBtn);
        }
        if (item.status !== "Retired" && item.status !== "On Loan") {
            const retireBtn = document.createElement("button");
            retireBtn.type = "button";
            retireBtn.textContent = "Retire";
            retireBtn.className = "retire-btn secondary-btn";
            retireBtn.dataset.tag = item.assetTag;
            actionCell.appendChild(retireBtn);
        }
        if (!actionCell.hasChildNodes()) {
            actionCell.textContent = "—";
        }
        row.appendChild(actionCell);
        body.appendChild(row);
    });
}


// Validates and adds a new equipment item with asset-tag and duplicate checks.
const equipmentForm = document.getElementById("equipment-form");
equipmentForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const tagInput = document.getElementById("equip-tag");
    const nameInput = document.getElementById("equip-name");
    const categoryInput = document.getElementById("equip-category");
    const valueInput = document.getElementById("equip-value");
    const msg = document.getElementById("equipment-message");

    const tag = tagInput.value.trim();
    const name = nameInput.value.trim();
    const category = categoryInput.value;
    const value = Number(valueInput.value);

    let tagErr = "";
    if (!isValidAssetTag(tag, category)) {
        tagErr = "Tag must match category (LAP-, CAM-, or PRJ- + 4 digits).";
    } else if (isDuplicateAssetTag(tag, data.equipment)) {
        tagErr = "That asset tag already exists.";
    }

    const nameErr = isFilled(name) ? "" : "Enter the equipment name.";
    const valueErr = Number.isFinite(value) && value > 0 ? "" : "Enter a replacement value above 0.";

    setFieldValidity(tagInput, document.getElementById("equip-tag-error"), tagErr, false);
    setFieldValidity(nameInput, document.getElementById("equip-name-error"), nameErr, false);
    setFieldValidity(valueInput, document.getElementById("equip-value-error"), valueErr, false);

    const firstInvalid = [tagInput, nameInput, valueInput].find((el) => el.getAttribute("aria-invalid") === "true");
    if (firstInvalid) {
        firstInvalid.focus();
        return;
    }

    let created = null;
    if (category === "Laptop") {
        created = new Laptop(tag, name, value);
    } else if (category === "Camera") {
        created = new Camera(tag, name, value);
    } else {
        created = new Projector(tag, name, value);
    }

    data.equipment.push(created);
    saveList(STORAGE_KEY_EQUIPMENT, data.equipment, (item) => item.toData());
    refreshEquipmentView();
    populateLoanOptions(data.borrowers, data.equipment);
    renderDashboardAndReports();
    equipmentForm.reset();
    msg.textContent = "Equipment added: " + tag;
});

// Handles Mark Serviced and Retire via one delegated listener on equipment-rows.
document.getElementById("equipment-rows").addEventListener("click", (event) => {
    const tag = event.target.dataset.tag;
    if (!tag) {
        return;
    }
    const item = data.equipment.find((entry) => entry.assetTag === tag);
    const msg = document.getElementById("equipment-message");
    if (!item) {
        return;
    }

    if (event.target.classList.contains("service-btn")) {
        item.condition = "Good";
        item.status = "Available";
        msg.textContent = item.assetTag + " marked serviced and Available.";
    } else if (event.target.classList.contains("retire-btn")) {
        item.status = "Retired";
        msg.textContent = item.assetTag + " retired.";
    } else {
        return;
    }

    saveList(STORAGE_KEY_EQUIPMENT, data.equipment, (entry) => entry.toData());
    refreshEquipmentView();
    populateLoanOptions(data.borrowers, data.equipment);
    renderDashboardAndReports();
});


let equipSortField = "assetTag";
let equipSortAsc = true;

function getFilteredEquipment() {
    const query = (document.getElementById("equipment-search")?.value || "").trim().toLowerCase();
    const category = document.getElementById("equipment-category-filter")?.value || "All";
    const status = document.getElementById("equipment-status-filter")?.value || "All";

    return data.equipment
        .filter((item) => {
            const matchText = !query || item.assetTag.toLowerCase().includes(query) || item.name.toLowerCase().includes(query);
            const matchCat = category === "All" || item.category === category;
            const matchStatus = status === "All" || item.status === status;
            return matchText && matchCat && matchStatus;
        })
        .slice()
        .sort((a, b) => {
            const av = a[equipSortField];
            const bv = b[equipSortField];
            if (av < bv) {
                return equipSortAsc ? -1 : 1;
            }
            if (av > bv) {
                return equipSortAsc ? 1 : -1;
            }
            return 0;
        });
}

function refreshEquipmentView() {
    renderEquipment(getFilteredEquipment());
}

document.getElementById("equipment-search")?.addEventListener("input", refreshEquipmentView);
document.getElementById("equipment-category-filter")?.addEventListener("change", refreshEquipmentView);
document.getElementById("equipment-status-filter")?.addEventListener("change", refreshEquipmentView);

document.getElementById("sort-asset-btn")?.addEventListener("click", () => {
    equipSortAsc = equipSortField === "assetTag" ? !equipSortAsc : true;
    equipSortField = "assetTag";
    refreshEquipmentView();
});

document.getElementById("sort-value-btn")?.addEventListener("click", () => {
    equipSortAsc = equipSortField === "replacementValue" ? !equipSortAsc : true;
    equipSortField = "replacementValue";
    refreshEquipmentView();
});

function saveActiveSection(sectionId) {
    try {
        sessionStorage.setItem("techlend_section", sectionId);
    } catch (error) {
        console.error("Could not save session tab:", error);
    }
}

function getThemeCookie() {
    const match = document.cookie.match(/(?:^|;\s*)techlend_theme=(light|dark)/);
    return match ? match[1] : "light";
}

function setThemeCookie(theme) {
    if (location.protocol === "file:") {
        return;
    }
    document.cookie = "techlend_theme=" + theme + "; max-age=604800; path=/";
}

function applyTheme(theme) {
    const isDark = theme === "dark";
    document.body.classList.toggle("theme-dark", isDark);
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
        btn.textContent = isDark ? "Theme: Dark" : "Theme: Light";
    }
}

document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("theme-dark") ? "light" : "dark";
    applyTheme(nextTheme);
    setThemeCookie(nextTheme);
});

function renderDashboardAndReports() {
    const today = todayString();
    const availableCount = data.equipment.filter((i) => i.status === "Available").length;
    const onLoanCount = data.equipment.filter((i) => i.status === "On Loan").length;
    const maintCount = data.equipment.filter((i) => i.status === "Under Maintenance").length;
    const serviceDueCount = data.equipment.filter((i) => i.status === "Service Due").length;
    const retiredCount = data.equipment.filter((i) => i.status === "Retired").length;

    const activeLoans = data.loans.filter((l) => l.status !== "Returned");
    const overdueLoans = activeLoans.filter((l) => l.daysOverdue(today) > 0);
    const totalFees = data.loans
        .filter((l) => l.status === "Returned" && l.charges > 0)
        .reduce((sum, l) => sum + l.charges, 0);
    const totalBalances = data.borrowers.reduce((sum, b) => sum + b.unpaidBalance, 0);

    document.getElementById("dash-available").textContent = "Available: " + availableCount;
    document.getElementById("dash-on-loan").textContent = "On Loan: " + onLoanCount;
    document.getElementById("dash-maintenance").textContent = "Under Maintenance: " + maintCount;
    document.getElementById("dash-service-due").textContent = "Service Due: " + serviceDueCount;
    document.getElementById("dash-retired").textContent = "Retired: " + retiredCount;
    document.getElementById("dash-active-loans").textContent = "Active Loans: " + activeLoans.length;
    document.getElementById("dash-overdue-loans").textContent = "Overdue Loans: " + overdueLoans.length;
    document.getElementById("dash-fees").textContent = "Total Fees Collected (TTD): " + formatMoney(totalFees, "");
    document.getElementById("dash-balances").textContent = "Total Unpaid Balances (TTD): " + formatMoney(totalBalances, "");

    const lines = [
        "TechLend Summary (" + today + ")",
        "Available: " + availableCount + " | On Loan: " + onLoanCount + " | Retired: " + retiredCount,
        "Maintenance: " + maintCount + " | Service Due: " + serviceDueCount,
        "Active Loans: " + activeLoans.length + " | Overdue: " + overdueLoans.length,
        "Fees Collected: " + formatMoney(totalFees),
        "Unpaid Balances: " + formatMoney(totalBalances)
    ];
    if (corruptedStorageKeys.length > 0) {
        lines.push("Warning: Damaged localStorage detected for " + corruptedStorageKeys.join(", ") + " (sample data loaded in memory).");
    }

    const reportEl = document.getElementById("report-summary");
    if (reportEl) {
        reportEl.textContent = lines.join("\n");
    }
}

const menuButtons = document.querySelectorAll(".menu-btn");
menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const target = button.dataset.section;
        showSection(target);
        saveActiveSection(target);
        renderDashboardAndReports();
    });
});

document.getElementById("copy-report-btn")?.addEventListener("click", async () => {
    const msg = document.getElementById("report-message");
    const text = document.getElementById("report-summary")?.textContent || "";
    try {
        await navigator.clipboard.writeText(text);
        msg.textContent = "Report summary copied.";
    } catch (error) {
        console.error("Clipboard copy failed:", error);
        msg.textContent = "Could not copy automatically. Select the text above.";
    }
});

document.getElementById("reset-demo-btn")?.addEventListener("click", () => {
    if (!confirm("Reset equipment, borrowers, and loans back to sample data?")) {
        return;
    }
    localStorage.removeItem(STORAGE_KEY_EQUIPMENT);
    localStorage.removeItem(STORAGE_KEY_BORROWERS);
    localStorage.removeItem(STORAGE_KEY_LOANS);
    location.reload();
});

const overdueChecker = {
    lastChecked: "",
    run: function () {
        this.lastChecked = todayString();
        renderDashboardAndReports();
        renderLoans(data.loans);
    }
};

let overdueTimerId = null;

function initReportsAndDashboardUI(state) {
    const initialTheme = getThemeCookie();
    applyTheme(initialTheme);
    setThemeCookie(initialTheme);

    const savedTab = sessionStorage.getItem("techlend_section") || "dashboard";
    showSection(savedTab);
    renderDashboardAndReports();

    if (overdueTimerId !== null) {
        clearInterval(overdueTimerId);
    }
    overdueChecker.lastChecked = todayString();
    overdueTimerId = setInterval(overdueChecker.run.bind(overdueChecker), 60000);
}