// Checks student ID format using the pattern in config.js.
function isValidStudent(text) {
    return STUDENT_ID_PATTERN.test(text.trim());
}

// Checks staff ID format so it matches STF- plus 4 digits.
function isValidStaff(text) {
    return STAFF_ID_PATTERN.test(text.trim());
}

// Checks local mobile format so it matches 868-XXX-XXXX.
function isValidMobile(text) {
    return MOBILE_PATTERN.test(text.trim());
}

// Matches the asset tag prefix to the chosen category so wrong tags get rejected.
function isValidAssetTag(tag, category) {
    switch (category) {
        case "Laptop":
            return LAPTOP_PATTERN.test(tag.trim());
        case "Camera":
            return CAMERA_PATTERN.test(tag.trim());
        case "Projector":
            return PROJECTOR_PATTERN.test(tag.trim());
        default:
            return false;   // unknown category
    }
}

// Trims spaces first so blank or spaces-only inputs fail.
function isFilled(text) {
    return text.trim().length >= 1;
}

// Stops duplicate borrower IDs before saving.
function isDuplicateBorrowerId(id, borrowers) {
    return borrowers.some((borrower) => borrower.borrowerId === id.trim());
}

// Stops duplicate asset tags before saving.
function isDuplicateAssetTag(tag, equipmentList) {
    return equipmentList.some((item) => item.assetTag === tag.trim());
}