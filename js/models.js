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

