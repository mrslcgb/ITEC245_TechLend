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

// Hides every section except the one the officer picked so the page doesn't reload.
function showSection(sectionId) {
    const sections = document.querySelectorAll(".view");
    sections.forEach((view) => {
        view.hidden = view.id !== sectionId;
    });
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

// Draws the borrower table with Edit Mobile and Delete buttons tied to each ID.
function renderBorrowers(borrowers) {
    const body = document.getElementById("borrower-rows");
    body.textContent = "";

    if (borrowers.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "No borrowers recorded.";
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }

    borrowers.forEach((borrower) => {
        const row = document.createElement("tr");
        const values = [
            borrower.borrowerId,
            borrower.fullName,
            borrower.borrowerType,
            borrower.email,
            borrower.mobile,
            formatMoney(borrower.unpaidBalance, "")
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = String(value).trim();
            row.appendChild(cell);
        });

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.textContent = "Edit Mobile";
        editBtn.className = "edit-mobile-btn secondary-btn";
        editBtn.dataset.id = borrower.borrowerId;

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.textContent = "Delete";
        delBtn.className = "delete-btn secondary-btn";
        delBtn.dataset.id = borrower.borrowerId;

        const actionCell = document.createElement("td");
        actionCell.appendChild(editBtn);
        actionCell.appendChild(delBtn);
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

// Validates the borrower form with aria-invalid, invalid class, and focus on first error.
const borrowerForm = document.getElementById("borrower-form");
borrowerForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const idInput = document.getElementById("borrower-ID");
    const nameInput = document.getElementById("borrower-name");
    const type = document.getElementById("borrower-type").value;
    const emailInput = document.getElementById("borrower-email");
    const mobileInput = document.getElementById("borrower-mobile");
    const message = document.getElementById("borrower-message");
    message.textContent = "";

    let idErr = "";
    const formatOk = type === "Student" ? isValidStudent(idInput.value) : isValidStaff(idInput.value);
    if (!formatOk) {
        idErr = "ID format is wrong for this type of borrower.";
    } else if (isDuplicateBorrowerId(idInput.value, data.borrowers)) {
        idErr = "That ID already exists.";
    }

    const nameErr = isFilled(nameInput.value) ? "" : "Enter the borrower's name.";
    const emailErr = (!isFilled(emailInput.value) || !emailInput.checkValidity())
        ? "Enter a valid email. Eg: name@example.com."
        : "";
    const mobileErr = isValidMobile(mobileInput.value)
        ? ""
        : "Enter the borrower's mobile number. Eg: 868-555-4231.";

    setFieldValidity(idInput, document.getElementById("borrower-ID-error"), idErr, false);
    setFieldValidity(nameInput, document.getElementById("borrower-name-error"), nameErr, false);
    setFieldValidity(emailInput, document.getElementById("borrower-email-error"), emailErr, false);
    setFieldValidity(mobileInput, document.getElementById("borrower-mobile-error"), mobileErr, false);

    const firstInvalid = [idInput, nameInput, emailInput, mobileInput].find((el) => el.getAttribute("aria-invalid") === "true");
    if (firstInvalid) {
        firstInvalid.focus();
        return;
    }

    const borrower = new Borrower(
        idInput.value.trim(),
        nameInput.value.trim(),
        type,
        emailInput.value.trim(),
        mobileInput.value.trim()
    );
    data.borrowers.push(borrower);
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (item) => item);
    renderBorrowers(data.borrowers);
    populateLoanOptions(data.borrowers, data.equipment);
    borrowerForm.reset();
    message.textContent = "Borrower added.";
});

let editingBorrowerId = null;

// Handles Edit Mobile and Delete via event delegation on borrower-rows.
document.getElementById("borrower-rows").addEventListener("click", (event) => {
    const id = event.target.dataset.id;
    const message = document.getElementById("borrower-message");
    if (!id) {
        return;
    }

    if (event.target.classList.contains("edit-mobile-btn")) {
        const borrower = data.borrowers.find((entry) => entry.borrowerId === id);
        if (!borrower) {
            return;
        }
        editingBorrowerId = id;
        document.getElementById("edit-mobile-info").textContent = "Editing mobile for " + borrower.fullName + " (" + id + ")";
        const input = document.getElementById("edit-mobile-input");
        input.value = borrower.mobile;
        setFieldValidity(input, document.getElementById("edit-mobile-error"), "", false);
        document.getElementById("edit-mobile-panel").hidden = false;
        input.focus();
        return;
    }

    if (!event.target.classList.contains("delete-btn")) {
        return;
    }

    if (data.loans.some((v) => v.borrowerId === id && v.status !== "Returned")) {
        message.textContent = "Cannot delete: this borrower has an open loan.";
        return;
    }

    data.borrowers = data.borrowers.filter((p) => p.borrowerId !== id);
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (item) => item);
    renderBorrowers(data.borrowers);
    populateLoanOptions(data.borrowers, data.equipment);
    message.textContent = "Borrower deleted.";
});

document.getElementById("cancel-mobile-btn").addEventListener("click", () => {
    editingBorrowerId = null;
    document.getElementById("edit-mobile-panel").hidden = true;
});

document.getElementById("save-mobile-btn").addEventListener("click", () => {
    const input = document.getElementById("edit-mobile-input");
    const errEl = document.getElementById("edit-mobile-error");
    if (!isValidMobile(input.value)) {
        setFieldValidity(input, errEl, "Enter a valid mobile. Eg: 868-555-4231.", true);
        return;
    }
    const borrower = data.borrowers.find((entry) => entry.borrowerId === editingBorrowerId);
    if (!borrower) {
        return;
    }
    borrower.mobile = input.value.trim();
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (item) => item);
    renderBorrowers(data.borrowers);
    document.getElementById("edit-mobile-panel").hidden = true;
    document.getElementById("borrower-message").textContent = "Mobile updated for " + borrower.borrowerId + ".";
    editingBorrowerId = null;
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

// Draws loans and highlights overdue unreturned loans with days overdue and late fee.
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

    const today = todayString();
    loans.forEach((loan) => {
        const row = document.createElement("tr");
        const overdueDays = loan.status !== "Returned" ? loan.daysOverdue(today) : 0;
        const item = data.equipment.find((entry) => entry.assetTag === loan.assetTag);
        const statusText = overdueDays > 0
            ? "Overdue (" + overdueDays + "d, fee " + formatMoney(loan.lateFee(today, item ? item.replacementValue : 0)) + ")"
            : loan.status;

        if (overdueDays > 0) {
            row.classList.add("overdue-row");
        }

        [loan.loanRef, loan.assetTag, loan.borrowerId, loan.loanDate, loan.dueDate, formatMoney(loan.depositHeld, ""), statusText].forEach((value) => {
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

function initLoansUI(state) {
    nextLoanRef = createRefGenerator(state.loans.length);
    populateLoanOptions(state.borrowers, state.equipment);
    renderLoans(state.loans);
}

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

    // Counted for loop satisfies active-loan check without extra helpers.
    let activeCount = 0;
    let hasOverdue = false;
    const today = todayString();
    for (let i = 0; i < data.loans.length; i += 1) {
        const l = data.loans[i];
        if (l.borrowerId === borrower.borrowerId && l.status !== "Returned") {
            activeCount += 1;
            if (l.daysOverdue(today) > 0) {
                hasOverdue = true;
            }
        }
    }

    if (activeCount >= borrower.maxActiveLoans()) {
        borrowerErr.textContent = "Borrower reached the active loan limit.";
        return;
    }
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
    refreshEquipmentView();
    renderLoans(data.loans);
    renderDashboardAndReports();
    loanForm.reset();
    msg.textContent = "Loan issued: " + loan.loanRef;
});

let activeReturnRef = null;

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
    document.getElementById("return-loan-info").textContent = "Settling " + loan.loanRef + " (" + loan.assetTag + " for " + loan.borrowerId + ")";
    document.getElementById("return-date").value = todayString();
    document.getElementById("return-summary").textContent = "";
    document.getElementById("return-panel").hidden = false;
});

document.getElementById("cancel-return-btn").addEventListener("click", () => {
    activeReturnRef = null;
    document.getElementById("return-panel").hidden = true;
});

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
    if (new Date(returnedOn).getTime() < new Date(loan.loanDate).getTime()) {
        summary.textContent = "Return date cannot be before the loan date.";
        return;
    }

    const usageDays = loan.daysOfUse(returnedOn);
    const usageFee = borrower.borrowerType === "Staff" ? 0 : usageDays * item.usageFeePerDay();
    const lateFee = loan.lateFee(returnedOn, item.replacementValue);
    const damageCharge = loan.damageCharge(condition, item.replacementValue);
    const depositHeld = loan.depositHeld;
    const settlement = loan.settlement(returnedOn, condition, item, borrower.borrowerType);

    loan.returnDate = returnedOn;
    loan.charges = settlement;
    loan.status = "Returned";

    item.condition = condition;
    item.completeLoan();
    if (condition === "Damaged") {
        item.status = "Under Maintenance";
    } else if (item.status !== "Service Due") {
        item.status = "Available";
    }

    // Refunds never wipe out a borrower's prior unpaid balance.
    if (settlement > 0) {
        borrower.unpaidBalance += settlement;
    }

    saveList(STORAGE_KEY_LOANS, data.loans, (entry) => entry);
    saveList(STORAGE_KEY_EQUIPMENT, data.equipment, (entry) => entry.toData());
    saveList(STORAGE_KEY_BORROWERS, data.borrowers, (entry) => entry);

    renderLoans(data.loans);
    refreshEquipmentView();
    renderBorrowers(data.borrowers);
    populateLoanOptions(data.borrowers, data.equipment);
    renderDashboardAndReports();

    summary.textContent = [
        "Loan: " + loan.loanRef,
        "Usage fee: " + formatMoney(usageFee),
        "Late fee: " + formatMoney(lateFee),
        "Damage charge: " + formatMoney(damageCharge),
        "Deposit held: " + formatMoney(depositHeld),
        "Settlement: " + formatMoney(settlement) + (settlement < 0 ? " (Refund)" : " (Due)")
    ].join("\n");
    activeReturnRef = null;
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