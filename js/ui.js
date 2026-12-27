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