//A callback is needed because saveList doesn't need to know what kind of list it has;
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

//It takes a callback (fromPlain) instead of handling each class itself because
//the three kinds of data are rebuilt in different ways (Equipment.fromData, Borrower.fromData,
//Loan.fromData). So instead of writing three separate load functions, one function is written.
//A try...catch is for damaged saved text (for example if the stored text gets corrupted),
//and the if check handles the missing-key case
function loadList(key, fromPlain) {
    try {
        const text = localStorage.getItem(key);
        if (text === null) {
            return null;                          // nothing was ever saved
        }
        const plainList = JSON.parse(text);
        return plainList.map(fromPlain);        // rebuild each one
    } catch (error) {
        console.error("Could not load data:", error);
        return null;
    }
}