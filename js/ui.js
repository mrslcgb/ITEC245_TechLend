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

// Draws the equipment table safely using textContent so typed values can't inject HTML.
function renderEquipment(equipment) {
    const body = document.getElementById("equipment-rows");
    body.textContent = "";                  // clear old rows

    equipment.forEach((item) => {
        const row = document.createElement("tr");
        [item.assetTag, item.name, item.category, item.replacementValue, item.condition, item.status, item.completedLoans].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;       // safe for typed text
            row.appendChild(cell);
        });
        body.appendChild(row);
    });
}

// Draws the borrower table and keeps a Delete button tied to each ID.
function renderBorrowers(borrowers) {
    const body = document.getElementById("borrower-rows");
    body.textContent = "";                  // clear old rows

    borrowers.forEach((borrower) => {
        const row = document.createElement("tr");
        [borrower.borrowerId, borrower.fullName, borrower.borrowerType, borrower.email, borrower.mobile, borrower.unpaidBalance].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;       // safe for typed text
            row.appendChild(cell);
        });

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Delete";
        button.className = "delete-btn";
        button.dataset.id = borrower.borrowerId;        // remembers which row

        const actionCell = document.createElement("td");
        actionCell.appendChild(button);
        row.appendChild(actionCell);
        body.appendChild(row);
    });
}

const borrowerForm = document.getElementById("borrower-form");

// Validates the borrower form in JS first so bad inputs stay blocked with field messages.
borrowerForm.addEventListener("submit", (event) => {
    event.preventDefault();                  // stops the page reloading

    const nameInput = document.getElementById("borrower-name");
    const nameError = document.getElementById("borrower-name-error");
    nameError.textContent = "";              // clear the old message

    if (!isFilled(nameInput.value)) {
        nameError.textContent = "Enter the borrower's name.";
    }

    const idInput = document.getElementById("borrower-ID");
    const idError = document.getElementById("borrower-ID-error");
    const type = document.getElementById("borrower-type").value;
    idError.textContent = "";

    const formatOk = type === "Student"
        ? isValidStudent(idInput.value)     // if Student
        : isValidStaff(idInput.value);    // otherwise

    if (!formatOk) {
        idError.textContent = "ID format is wrong for this type of borrower.";
    } else if (isDuplicateBorrowerId(idInput.value, data.borrowers)) {
        idError.textContent = "That ID already exists.";
    }

    const contactInput = document.getElementById("borrower-email");
    const contactError = document.getElementById("borrower-email-error");
    contactError.textContent = "";

    if (!isFilled(contactInput.value) || !contactInput.checkValidity()) {
        contactError.textContent = "Enter a valid email. Eg: name@example.com.";
    }

    const mobileInput = document.getElementById("borrower-mobile");
    const mobileError = document.getElementById("borrower-mobile-error");
    mobileError.textContent = "";              // clear the old message

    if (!isValidMobile(mobileInput.value)) {
        mobileError.textContent = "Enter the borrower's mobile number. Eg: 868-555-4231.";
    }

    const message = document.getElementById("borrower-message");
    message.textContent = "";

    // stop if any error message is showing
    if (idError.textContent || nameError.textContent || contactError.textContent || mobileError.textContent) {
        return;
    }

    const borrower = new Borrower(idInput.value.trim(), nameInput.value.trim(), type, contactInput.value.trim(), mobileInput.value.trim());
    data.borrowers.push(borrower);                              // add to the list
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (item) => item);     // save it
    renderBorrowers(data.borrowers);                            // redraw the table
    borrowerForm.reset();                                  // empty the form
    message.textContent = "Borrower added.";
});

// Uses event delegation on the tbody so Delete works for rows added after load.
document.getElementById("borrower-rows").addEventListener("click", (event) => {
    if (!event.target.classList.contains("delete-btn")) {
        return;                              // clicked something else
    }
    const id = event.target.dataset.id;

    if (data.loans.some((v) => v.borrowerId === id && v.status !== "Returned")) {
        alert("This borrower has an open loan.");
        return;
    }

    data.borrowers = data.borrowers.filter((p) => p.borrowerId !== id);   // keep the others
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (item) => item);
    renderBorrowers(data.borrowers);
});

// Keeps a private loan counter so each new loan gets LN-0001, LN-0002, etc.
function createRefGenerator(startCount) {
    let count = startCount;
    return function nextRef() {
        count += 1;
        return "LN-" + String(count).padStart(4, "0");
    };
}

let nextLoanRef = createRefGenerator(0);

// Fills the loan dropdowns from current borrowers and equipment so selection stays synced.
function populateLoanOptions(borrowers, equipment) {
    const borrowerSelect = document.getElementById("loan-borrower");
    const assetSelect = document.getElementById("loan-asset");
    if (!borrowerSelect || !assetSelect) {
        return;
    }

    borrowerSelect.textContent = "";
    borrowers.forEach((borrower) => {
        const option = document.createElement("option");
        option.value = borrower.borrowerId;
        option.textContent = borrower.borrowerId + " - " + borrower.fullName;
        borrowerSelect.appendChild(option);
    });

    assetSelect.textContent = "";
    equipment.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.assetTag;
        option.textContent = item.assetTag + " - " + item.name + " (" + item.status + ")";
        assetSelect.appendChild(option);
    });
}

// Draws the loans table with a Return button on active or overdue rows.
function renderLoans(loans) {
    const body = document.getElementById("loan-rows");
    if (!body) {
        return;
    }
    body.textContent = "";

    if (loans.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "No loans recorded yet.";
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }

    loans.forEach((loan) => {
        const row = document.createElement("tr");
        [loan.loanRef, loan.assetTag, loan.borrowerId, loan.loanDate, loan.dueDate, loan.depositHeld, loan.status].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        if (loan.status !== "Returned") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = "Return";
            btn.className = "return-btn";
            btn.dataset.ref = loan.loanRef;
            actionCell.appendChild(btn);
        } else {
            actionCell.textContent = "Settled";
        }
        row.appendChild(actionCell);
        body.appendChild(row);
    });
}

// Wires the loan counter and initial loans view once app.js creates data.
function initLoansUI(state) {
    nextLoanRef = createRefGenerator(state.loans.length);
    populateLoanOptions(state.borrowers, state.equipment);
    renderLoans(state.loans);
}

// Checks BR2-BR6 and BR8 before creating a loan so invalid counter requests get blocked.
const loanForm = document.getElementById("loan-form");
loanForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const borrowerId = document.getElementById("loan-borrower").value;
    const assetTag = document.getElementById("loan-asset").value;
    const loanDate = document.getElementById("loan-date").value;
    const dueDate = document.getElementById("loan-due").value;

    const borrowerErr = document.getElementById("loan-borrower-error");
    const assetErr = document.getElementById("loan-asset-error");
    const dateErr = document.getElementById("loan-date-error");
    const dueErr = document.getElementById("loan-due-error");
    const msg = document.getElementById("loan-message");

    borrowerErr.textContent = "";
    assetErr.textContent = "";
    dateErr.textContent = "";
    dueErr.textContent = "";
    msg.textContent = "";

    const borrower = data.borrowers.find((b) => b.borrowerId === borrowerId);
    const item = data.equipment.find((e) => e.assetTag === assetTag);

    if (!borrower) {
        borrowerErr.textContent = "Pick a valid borrower.";
        return;
    }
    if (!item) {
        assetErr.textContent = "Pick a valid equipment item.";
        return;
    }
    if (!loanDate || !dueDate) {
        dateErr.textContent = "Enter both loan date and due date.";
        return;
    }

    const startMs = new Date(loanDate).getTime();
    const dueMs = new Date(dueDate).getTime();
    if (dueMs <= startMs) {
        dueErr.textContent = "Due date must be after the loan date.";
        return;
    }

    const dayDiff = Math.ceil((dueMs - startMs) / MS_PER_DAY);
    if (dayDiff > borrower.maxLoanDays()) {
        dueErr.textContent = "Loan length is over the limit (" + borrower.maxLoanDays() + " days).";
        return;
    }

    const activeLoans = data.loans.filter((l) => l.borrowerId === borrower.borrowerId && l.status !== "Returned");
    if (activeLoans.length >= borrower.maxActiveLoans()) {
        borrowerErr.textContent = "Borrower reached the active loan limit.";
        return;
    }

    const hasOverdue = activeLoans.some((l) => l.daysOverdue(new Date().toISOString().slice(0, 10)) > 0);
    if (borrower.isBlocked(hasOverdue)) {
        borrowerErr.textContent = "Borrower is blocked due to balance over 100 TTD or an overdue loan.";
        return;
    }

    if (!borrower.canBorrowCategory(item.category)) {
        assetErr.textContent = "Students cannot borrow projectors.";
        return;
    }

    if (item.status !== "Available") {
        assetErr.textContent = "Item is not available (" + item.status + ").";
        return;
    }

    const deposit = item.depositRequired();
    const loan = new Loan(nextLoanRef(), item.assetTag, borrower.borrowerId, loanDate, dueDate, deposit);
    item.status = "On Loan";

    data.loans.push(loan);
    saveList(STORAGE_KEY_LOANS, data.loans, (entry) => entry);
    saveList(STORAGE_KEY_EQUIPMENT, data.equipment, (entry) => entry.toData());

    populateLoanOptions(data.borrowers, data.equipment);
    renderEquipment(data.equipment);
    renderLoans(data.loans);
    loanForm.reset();
    msg.textContent = "Loan issued: " + loan.loanRef;
});

let activeReturnRef = null;

// Opens the return box for the clicked loan so the officer can enter condition and settle.
document.getElementById("loan-rows").addEventListener("click", (event) => {
    if (!event.target.classList.contains("return-btn")) {
        return;
    }
    const ref = event.target.dataset.ref;
    const loan = data.loans.find((entry) => entry.loanRef === ref);
    if (!loan) {
        return;
    }

    activeReturnRef = ref;
    const panel = document.getElementById("return-panel");
    const info = document.getElementById("return-loan-info");
    const returnDateInput = document.getElementById("return-date");
    const summary = document.getElementById("return-summary");

    info.textContent = "Settling " + loan.loanRef + " (" + loan.assetTag + " for " + loan.borrowerId + ")";
    returnDateInput.value = new Date().toISOString().slice(0, 10);
    summary.textContent = "";
    panel.hidden = false;
});

document.getElementById("cancel-return-btn").addEventListener("click", () => {
    activeReturnRef = null;
    document.getElementById("return-panel").hidden = true;
});

// Settles fees, updates borrower balance, increments completed loans, and applies BR10/BR12.
document.getElementById("confirm-return-btn").addEventListener("click", () => {
    const summary = document.getElementById("return-summary");
    const loan = data.loans.find((entry) => entry.loanRef === activeReturnRef);
    if (!loan) {
        summary.textContent = "Pick a loan to return first.";
        return;
    }

    const item = data.equipment.find((entry) => entry.assetTag === loan.assetTag);
    const borrower = data.borrowers.find((entry) => entry.borrowerId === loan.borrowerId);
    const returnedOn = document.getElementById("return-date").value;
    const condition = document.getElementById("return-condition").value;

    if (!item || !borrower || !returnedOn) {
        summary.textContent = "Missing loan details or return date.";
        return;
    }

    const amount = loan.settlement(returnedOn, condition, item, borrower.borrowerType);
    loan.returnDate = returnedOn;
    loan.charges = amount;
    loan.status = "Returned";

    item.condition = condition;
    item.completeLoan();
    if (condition === "Damaged") {
        item.status = "Under Maintenance";
    } else if (item.status !== "Service Due") {
        item.status = "Available";
    }

    borrower.unpaidBalance = Math.max(0, borrower.unpaidBalance + amount);

    saveList(STORAGE_KEY_LOANS, data.loans, (entry) => entry);
    saveList(STORAGE_KEY_EQUIPMENT, data.equipment, (entry) => entry.toData());
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (entry) => entry);

    renderLoans(data.loans);
    renderEquipment(data.equipment);
    renderBorrowers(data.borrowers);
    populateLoanOptions(data.borrowers, data.equipment);

    const label = amount < 0 ? "Refund: " + Math.abs(amount).toFixed(2) + " TTD" : "Amount due: " + amount.toFixed(2) + " TTD";
    summary.textContent = loan.loanRef + " returned. " + label;
    activeReturnRef = null;
});

let equipSortField = "assetTag";
let equipSortAsc = true;

// Filters and sorts equipment rows without mutating the stored list.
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

// Saves the current tab in sessionStorage so refresh keeps it, but closing the tab clears it.
function saveActiveSection(sectionId) {
    try {
        sessionStorage.setItem("techlend_section", sectionId);
    } catch (error) {
        console.error("Could not save session tab:", error);
    }
}

// Reads a non-sensitive display setting from cookies with a default fallback.
function getRowsPerPageCookie() {
    const match = document.cookie.match(/(?:^|;\s*)techlend_rows=(\d+)/);
    return match ? Number(match[1]) : 12;
}

// Writes the rows-per-page cookie on http/https; file:// often ignores cookies.
function setRowsPerPageCookie(rows) {
    if (location.protocol === "file:") {
        return;
    }
    document.cookie = "techlend_rows=" + rows + "; max-age=604800; path=/";
}

// Computes live dashboard and report totals with array methods.
function renderDashboardAndReports() {
    const today = new Date().toISOString().slice(0, 10);
    const availableCount = data.equipment.filter((i) => i.status === "Available").length;
    const onLoanCount = data.equipment.filter((i) => i.status === "On Loan").length;
    const maintCount = data.equipment.filter((i) => i.status === "Under Maintenance").length;
    const serviceDueCount = data.equipment.filter((i) => i.status === "Service Due").length;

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
    document.getElementById("dash-active-loans").textContent = "Active Loans: " + activeLoans.length;
    document.getElementById("dash-overdue-loans").textContent = "Overdue Loans: " + overdueLoans.length;
    document.getElementById("dash-fees").textContent = "Total Fees Collected (TTD): " + totalFees.toFixed(2);
    document.getElementById("dash-balances").textContent = "Total Unpaid Balances (TTD): " + totalBalances.toFixed(2);

    const summaryText = [
        "TechLend Summary (" + today + ")",
        "Available: " + availableCount + " | On Loan: " + onLoanCount,
        "Maintenance: " + maintCount + " | Service Due: " + serviceDueCount,
        "Active Loans: " + activeLoans.length + " | Overdue: " + overdueLoans.length,
        "Fees Collected: " + totalFees.toFixed(2) + " TTD",
        "Unpaid Balances: " + totalBalances.toFixed(2) + " TTD"
    ].join("\n");

    const reportEl = document.getElementById("report-summary");
    if (reportEl) {
        reportEl.textContent = summaryText;
    }
}

// Re-binds showSection so the nav listener keeps explicit this context.
const boundShowSection = showSection.bind(null);
menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const target = button.dataset.section;
        boundShowSection(target);
        saveActiveSection(target);
        renderDashboardAndReports();
    });
});

// Copies the report summary using the Clipboard API with a plain message on failure.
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

// Resets sample records only after officer confirmation.
document.getElementById("reset-demo-btn")?.addEventListener("click", () => {
    if (!confirm("Reset equipment, borrowers, and loans back to sample data?")) {
        return;
    }
    localStorage.removeItem(STORAGE_KEY_EQUIPMENT);
    localStorage.removeItem(STORAGE_KEY_BORROWERS);
    localStorage.removeItem(STORAGE_KEY_LOANS);
    location.reload();
});

let overdueTimerId = null;

// Starts the timer and initial summary once app.js creates data.
function initReportsAndDashboardUI(state) {
    setRowsPerPageCookie(getRowsPerPageCookie());
    const savedTab = sessionStorage.getItem("techlend_section") || "dashboard";
    showSection(savedTab);
    renderDashboardAndReports();

    if (overdueTimerId !== null) {
        clearInterval(overdueTimerId);
    }
    overdueTimerId = setInterval(() => {
        renderDashboardAndReports();
        renderLoans(state.loans);
    }, 60000);
}