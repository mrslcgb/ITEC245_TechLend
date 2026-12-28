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

    const borrowerInput = document.getElementById("loan-borrower");
    const assetInput = document.getElementById("loan-asset");
    const loanDateInput = document.getElementById("loan-date");
    const dueDateInput = document.getElementById("loan-due");

    const borrowerId = borrowerInput.value;
    const assetTag = assetInput.value;
    const loanDate = loanDateInput.value;
    const dueDate = dueDateInput.value;

    const borrowerErr = document.getElementById("loan-borrower-error");
    const assetErr = document.getElementById("loan-asset-error");
    const dateErr = document.getElementById("loan-date-error");
    const dueErr = document.getElementById("loan-due-error");
    const msg = document.getElementById("loan-message");

    // Clear old error states before validating.
    setFieldValidity(borrowerInput, borrowerErr, "", false);
    setFieldValidity(assetInput, assetErr, "", false);
    setFieldValidity(loanDateInput, dateErr, "", false);
    setFieldValidity(dueDateInput, dueErr, "", false);
    msg.textContent = "";

    const borrower = data.borrowers.find((b) => b.borrowerId === borrowerId);
    const item = data.equipment.find((e) => e.assetTag === assetTag);

    // 1. Borrower & asset presence checks
    if (!borrower) {
        setFieldValidity(borrowerInput, borrowerErr, "Pick a valid borrower.", true);
        return;
    }
    if (!item) {
        setFieldValidity(assetInput, assetErr, "Pick a valid equipment item.", true);
        return;
    }

    // 2. Date checks
    if (!loanDate || !dueDate) {
        setFieldValidity(loanDateInput, dateErr, "Enter both loan date and due date.", true);
        return;
    }

    const startMs = new Date(loanDate).getTime();
    const dueMs = new Date(dueDate).getTime();
    if (dueMs <= startMs) {
        setFieldValidity(dueDateInput, dueErr, "Due date must be after the loan date.", true);
        return;
    }

    const dayDiff = Math.ceil((dueMs - startMs) / MS_PER_DAY);
    if (dayDiff > borrower.maxLoanDays()) {
        setFieldValidity(dueDateInput, dueErr, "Loan length is over the limit (" + borrower.maxLoanDays() + " days).", true);
        return;
    }

    // 3. Active loans & eligibility checks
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
        setFieldValidity(borrowerInput, borrowerErr, "Borrower reached the active loan limit.", true);
        return;
    }
    if (borrower.isBlocked(hasOverdue)) {
        setFieldValidity(borrowerInput, borrowerErr, "Borrower is blocked due to balance over 100 TTD or an overdue loan.", true);
        return;
    }
    if (!borrower.canBorrowCategory(item.category)) {
        setFieldValidity(assetInput, assetErr, "Students cannot borrow projectors.", true);
        return;
    }
    if (item.status !== "Available") {
        setFieldValidity(assetInput, assetErr, "Item is not available (" + item.status + ").", true);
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
    const earnedFees = usageFee + lateFee + damageCharge;
    loan.charges = earnedFees;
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