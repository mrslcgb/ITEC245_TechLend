//This class is for storing information about the Equipment
class Equipment {
    #completedLoans = 0; //is private so its value isn't easily changed.
    // If it were public, any code could set it to a wrong number and skip or
    // trigger a service by accident; now it can only change through completeLoan().

    constructor(assetTag, name, category, replacementValue) {
        this.assetTag = assetTag;
        this.name = name;
        this.category = category;
        this.replacementValue = replacementValue;
        this.condition = "Good";
        this.status = "Available";
    }

    usageFeePerDay() {
        return 0; // This is the general answer: no usage fee per day
    }

    depositRequired() {
        return 0;                      // the general answer: no deposit is required
    }

    get completedLoans() {
        return this.#completedLoans;
    }

    completeLoan() {
        this.#completedLoans = this.#completedLoans + 1;
        if (this.#completedLoans % SERVICE_INTERVAL === 0) {
            this.status = "Service Due";
        }
    }

    //The method saves the private count, which JSON.stringify
    //can't see on its own. A # field can only be read by code
    // written inside the class that declares it.
    // #completedLoans is declared in Equipment,
    // so only code inside Equipment can touch it. Hence, why toData is written here.
    toData() {
        return {
            assetTag: this.assetTag,
            name: this.name,
            category: this.category,
            replacementValue: this.replacementValue,
            condition: this.condition,
            status: this.status,
            completedLoans: this.#completedLoans    // reading a private field is allowed inside the class
        };
    }

    //Here will be rebuilding the item whether it is a Laptop, Camera, or Projector
    // instead of giving us back loose pieces and this time nothing is forgotten.
    //The method is static because no item exists yet while loading.
    // It sits inside Equipment since only code in there may set a # field.
    static fromData(data) {
        let equipment;                                   // an empty box to fill

        switch (data.category) {
            case "Laptop":
                equipment = new Laptop(data.assetTag, data.name, data.replacementValue);              // build the right kind
                break;
            case "Camera":
                equipment = new Camera(data.assetTag, data.name, data.replacementValue);
                break;
            case "Projector":
                equipment = new Projector(data.assetTag, data.name, data.replacementValue);
                break;
            default:
                return null;                           // unknown kind: give nothing back
        }

        equipment.condition = data.condition;                      // put the saved values back
        equipment.status = data.status;
        equipment.#completedLoans = data.completedLoans;             // allowed: we are inside Equipment
        return equipment;                                // hand back the finished equipment
    }

}

// Laptop inherits the shared fields from Equipment; the category is fixed
// here so the officer can never create a laptop with the wrong category.
class Laptop extends Equipment {
    constructor(assetTag, name, replacementValue) {
        super(assetTag, name, "Laptop", replacementValue);
    }

    usageFeePerDay() {
        return 0;
    }

}

// Camera inherits the shared fields from Equipment; the category is fixed
// here so the officer can never create a camera with the wrong category.
class Camera extends Equipment {
    constructor(assetTag, name, replacementValue) {
        super(assetTag, name, "Camera", replacementValue);
    }

// Cameras are charged per day; the rate comes from config.js so it can
// be changed in one place.
    usageFeePerDay() {
        return CAMERA_FEE_PER_DAY;
    }

    depositRequired() {
        return this.replacementValue * DEPOSIT_RATE;
    }

}

// Projector inherits the shared fields from Equipment; the category is fixed
// here so the officer can never create a projector with the wrong category.
class Projector extends Equipment {
    constructor(assetTag, name, replacementValue) {
        super(assetTag, name, "Projector", replacementValue);
    }

// Projectors are charged per day; the rate comes from config.js
// so it can be changed in one place.
    usageFeePerDay() {
        return PROJECTOR_FEE_PER_DAY;
    }

    depositRequired() {
        return this.replacementValue * DEPOSIT_RATE;
    }
}

//The Loan class keeps track of when an item is lent and what comes after that such as if they
//have the item past its return date
class Loan {
    constructor(loanRef, assetTag, borrowerId, loanDate, dueDate, depositHeld) {
        this.loanRef = loanRef;
        this.assetTag = assetTag;
        this.borrowerId = borrowerId;
        this.loanDate = loanDate;
        this.dueDate = dueDate;
        this.depositHeld = depositHeld;
        this.returnDate = null;
        this.charges = 0;
        this.status = "Active";
    }

    //This method never returns a negative number because when checking overdue days you can't get -1
    //days overdue.
    daysOverdue(returnedOn) {
        const diff = (new Date(returnedOn) - new Date(this.dueDate)) / MS_PER_DAY;
        return Math.max(0, diff);     // never below 0

    }

    //Borrowers are only supposed to pay at most 50% on a late item's replacement value.
    // Paying more would defeat the purpose of borrowing. If they keep it past the due date for months
    //without the cap, then the item would be way more expensive than its worth
    lateFee(returnedOn, replacementValue) {
        const grossFee = this.daysOverdue(returnedOn) * LATE_FEE_PER_DAY;
        const maxFee = replacementValue * LATE_FEE_CAP_RATE;      // the cap
        return Math.min(grossFee, maxFee);   // whichever is smaller
    }

    //We are now checking how many days the borrower has the item even if it hasn't been a full
    //day, it is still counted as 1 day that have had it in use since it is rounded up to the
    //highest whole number
    daysOfUse(returnedOn) {
        const diff = (new Date(returnedOn) - new Date(this.loanDate)) / MS_PER_DAY;
        return Math.max(1, Math.ceil(diff));
    }

    //The condition of the item will determine if the borrower will incur a fee or not for
    // the condition of the item such as if the item is damaged, they would need to pay for that
    //as opposed to if the item is good or in fair condition which doesn't incur a fee
    damageCharge(condition, replacementValue) {
        switch (condition) {
            case "Good":
                return 0;
            case "Fair":
                return 0;
            case "Damaged":
                return replacementValue * DAMAGE_RATE;
            default:
                return 0;
        }
    }

    // settlement receives the item as a parameter and doesn't store it because storing the whole item would lead to copying data that could go out of date
    settlement(returnedOn, condition, item, borrowerType) {
        const usageFee = borrowerType === "Staff" ? 0 : this.daysOfUse(returnedOn) * item.usageFeePerDay();   // staff is exempted from paying the usage fee for equipment
        const lateCharge = this.lateFee(returnedOn, item.replacementValue);
        const damagesCharge = this.damageCharge(condition, item.replacementValue);
        return usageFee + lateCharge + damagesCharge - this.depositHeld;
    }

    //Here will be rebuilding the loan,
    // instead of giving us back loose pieces and this time nothing is forgotten.
    //The method is static because no loan exists yet while loading.
    static fromData(data) {
        let loan = new Loan(data.loanRef, data.assetTag,
            data.borrowerId, data.loanDate, data.dueDate, data.depositHeld);

        loan.returnDate = data.returnDate;
        loan.charges = data.charges;
        loan.status = data.status;
        return loan;
    }

}

//This class will be checking the type of borrower the person is which affects their max loan days,
//their max active loans allowed at once,
// and decides what they can borrow and whether they are blocked
class Borrower {
    constructor(borrowerId, fullName, borrowerType, email, mobile) {
        this.borrowerId = borrowerId;
        this.fullName = fullName;
        this.borrowerType = borrowerType;
        this.email = email;
        this.mobile = mobile;
        this.unpaidBalance = 0;
    }

    //this method checks the type of borrower and says what they max loan days are
    maxLoanDays() {
        if (this.borrowerType === "Student") {
            return STUDENT_MAX_LOAN_DAYS;
        } else {
            return STAFF_MAX_LOAN_DAYS;
        }
    }

    //This method checks their max active loan allowed at once and returns it
    maxActiveLoans() {
        if (this.borrowerType === "Student") {
            return STUDENT_MAX_ACTIVE_LOANS;
        } else {
            return STAFF_MAX_ACTIVE_LOANS;
        }
    }

    //Students aren't allowed to borrow projectors so the methods makes sure to
    //return false if a student does try to borrow a projector
    canBorrowCategory(category) {
        if (category === "Projector" && this.borrowerType === "Student") {
            return false;
        }
        return true;
    }

    //can't borrow if their unpaid balance is more than the blocked balance limit
    //so it uses > and not >= since BR5 blocks only a balance above 100,
    // so exactly 100 is still allowed.
    // An overdue loan blocks the borrower as well.
    isBlocked(hasOverdueLoan) {
        return this.unpaidBalance > BLOCK_BALANCE_LIMIT || hasOverdueLoan === true;
    }


    //Here will be rebuilding the borrower whether they are a Student or Staff,
    // instead of giving us back loose pieces and this time nothing is forgotten.
    //The method is static because no borrower exists yet while loading.
    static fromData(data) {
        let borrower = new Borrower(data.borrowerId, data.fullName,
            data.borrowerType, data.email, data.mobile);
        borrower.unpaidBalance = data.unpaidBalance;
        return borrower;
    }
}



