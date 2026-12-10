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

