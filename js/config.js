/*
Name: Leiah Charles
  Student ID: 00075845
  P1 = 7, P2 = 30.00, P3 = 4, P4 = 25.00
 */

// ---- Personalised parameters ----
const STUDENT_MAX_LOAN_DAYS = 7;
const LATE_FEE_PER_DAY = 30;
const SERVICE_INTERVAL = 4;
const CAMERA_FEE_PER_DAY = 25;


// ---- Loan rules ----
const STAFF_MAX_LOAN_DAYS = 14;
const STUDENT_MAX_ACTIVE_LOANS = 2;
const STAFF_MAX_ACTIVE_LOANS = 4;

// ---- Money rules ----
const BLOCK_BALANCE_LIMIT = 100;
const PROJECTOR_FEE_PER_DAY = 40;
const DEPOSIT_RATE = 0.10;
const DAMAGE_RATE = 0.20;
const LATE_FEE_CAP_RATE = 0.50;

// ---- Time ----
const MS_PER_DAY = 1000 * 60 * 60 * 24;

// ---- Storage keys ----
const STORAGE_KEY_EQUIPMENT = "techlend_equipment";
const STORAGE_KEY_BORROWERS = "techlend_borrowers";
const STORAGE_KEY_LOANS = "techlend_loans";

//---- Validation Patterns ----
const STUDENT_ID_PATTERN = /^\d{8}$/;
const STAFF_ID_PATTERN = /^STF-\d{4}$/;
const MOBILE_PATTERN = /^868-\d{3}-\d{4}$/;
const LAPTOP_PATTERN = /^LAP-\d{4}$/;
const CAMERA_PATTERN = /^CAM-\d{4}$/;
const PROJECTOR_PATTERN = /^PRJ-\d{4}$/;