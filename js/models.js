//This class is for storing information about the Equipment
class Equipment {
    constructor(assetTag, name, category, replacementValue) {
        this.assetTag = assetTag;
        this.name = name;
        this.category = category;
        this.replacementValue = replacementValue;
        this.condition = "Good";
        this.status = "Available";
    }
}

// Laptop inherits the shared fields from Equipment; the category is fixed
// here so the officer can never create a laptop with the wrong category.
class Laptop extends Equipment {
    constructor(assetTag, name, replacementValue) {
        super(assetTag, name, "Laptop", replacementValue);
    }
}

// Camera inherits the shared fields from Equipment; the category is fixed
// here so the officer can never create a camera with the wrong category.
class Camera extends Equipment {
    constructor(assetTag, name, replacementValue) {
        super(assetTag, name, "Camera", replacementValue);
    }
}

// Projector inherits the shared fields from Equipment; the category is fixed
// here so the officer can never create a projector with the wrong category.
class Projector extends Equipment {
    constructor(assetTag, name, replacementValue) {
        super(assetTag, name, "Projector", replacementValue);
    }
}

