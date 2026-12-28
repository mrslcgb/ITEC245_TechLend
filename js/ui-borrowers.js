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
