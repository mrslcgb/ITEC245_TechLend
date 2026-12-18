//A callback is needed because a saveList doesn't need to know what kind of list it has;
//because the caller passes in "how to convert one item".
//A try...catch however, is for when something may fail such as
//when localStorage is full or disabled.
function saveList(key, list, toPlain) {
    try {
        const plainList = list.map(toPlain);
        const text = JSON.stringify(plainList);
        localStorage.setItem(key, text);
        return true;
    } catch (error) {
        console.error("Could not save data:", error);
        return false;
    }
}

