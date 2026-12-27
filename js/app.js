// Loads saved records on start and falls back to sample data only when nothing is stored.
function loadAllData() {
    let equipment = loadList(STORAGE_KEY_EQUIPMENT, Equipment.fromData);
    if (equipment === null) {
        equipment = getSampleEquipment();
    }

    let borrowers = loadList(STORAGE_KEY_BORROWERS, Borrower.fromData);
    if (borrowers === null) {
        borrowers = getSampleBorrowers();
    }

    let loans = loadList(STORAGE_KEY_LOANS, Loan.fromData);
    if (loans === null) {
        loans = getSampleLoans();
    }

    return { equipment: equipment, borrowers: borrowers, loans: loans };
}

// Holds the active app state so forms, tables, and storage stay in sync.
const data = loadAllData();

// Draws the initial tables once the page data is ready.
renderBorrowers(data.borrowers);
renderEquipment(data.equipment);
initLoansUI(data);
// Starts dashboard totals, saved tab state, and the 1-minute overdue check.
initReportsAndDashboardUI(data);