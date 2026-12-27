const corruptedStorageKeys = [];

// Loads saved records on start and falls back to sample data only when nothing is stored.
function loadAllData() {
    let equipment = loadList(STORAGE_KEY_EQUIPMENT, Equipment.fromData);
    if (equipment === null) {
        if (localStorage.getItem(STORAGE_KEY_EQUIPMENT) !== null) {
            corruptedStorageKeys.push(STORAGE_KEY_EQUIPMENT);
        }
        equipment = getSampleEquipment();
    }

    let borrowers = loadList(STORAGE_KEY_BORROWERS, Borrower.fromData);
    if (borrowers === null) {
        if (localStorage.getItem(STORAGE_KEY_BORROWERS) !== null) {
            corruptedStorageKeys.push(STORAGE_KEY_BORROWERS);
        }
        borrowers = getSampleBorrowers();
    }

    let loans = loadList(STORAGE_KEY_LOANS, Loan.fromData);
    if (loans === null) {
        if (localStorage.getItem(STORAGE_KEY_LOANS) !== null) {
            corruptedStorageKeys.push(STORAGE_KEY_LOANS);
        }
        loans = getSampleLoans();
    }

    return { equipment: equipment, borrowers: borrowers, loans: loans };
}

// Holds the active app state so forms, tables, and storage stay in sync.
const data = loadAllData();

// Draws the initial tables and wires loans, dashboard, and overdue checks once data is ready.
renderBorrowers(data.borrowers);
renderEquipment(data.equipment);
initLoansUI(data);
initReportsAndDashboardUI(data);