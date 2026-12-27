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


//This returns the list of equipment but doesn't save it, because saving it every time would overwrite the real records that are already stored
function getSampleEquipment() {
  const equipment = [
    new Laptop("LAP-0001", "Lenovo", 4177),
    new Laptop("LAP-0002", "HP", 2099),
    new Laptop("LAP-0003", "Dell", 6199),
    new Laptop("LAP-0004", "Apple", 10500),
    new Camera("CAM-0001", "Canon EOS", 5799),
    new Camera("CAM-0002", "Nikon D3100", 4500),
    new Camera("CAM-0003", "Sony a6000", 3000),
    new Camera("CAM-0004", "GoPro HERO10", 2500),
    new Projector("PRJ-0001", "Epson PowerLite E24", 4495),
    new Projector("PRJ-0002", "ViewSonic LS510", 4000),
    new Projector("PRJ-0003", "Samsung LSP3B", 2500),
    new Projector("PRJ-0004", "Soundcore Nebula X1 Pro", 14999)
  ];
   //The second laptop, LAP-0002 is set to "Under Maintenance" on purpose, so the demo can show
  //the rule (BR5) that equipment that is under maintenance can't be lent out
  equipment[1].status = "Under Maintenance";
  return equipment;
}

//This returns the list of borrowers but doesn't save it, because saving it every time would overwrite the real records that are already stored
function getSampleBorrowers() {
  const borrowers = [
    new Borrower("STF-0414", "Devon Baptiste", "Staff", "devon.baptiste@example.com", "868-555-0142"),
    new Borrower("STF-0413", "Tariq Mohammed", "Staff", "tariq.mohammed@example.com", "868-555-0117"),
    new Borrower("STF-0412", "Andre Ramlogan", "Staff", "andre.ramlogan@example.com", "868-555-0193"),
    new Borrower("00088890", "Shantel Pierre", "Student", "shantel.pierre@example.com", "868-555-0128"),
    new Borrower("00088889", "Nadia Joseph", "Student", "nadia.joseph@example.com", "868-555-0164"),
    new Borrower("00088888", "Krystal Maharaj", "Student", "krystal.maharaj@example.com", "868-555-0189")
  ];
  //The borrower Tariq Mohammed has the balance of 120 on purpose, so the demo can show
  //the rule(BR6) that borrowers with an unpaid balance over 100 can't borrow until the balance is cleared
  borrowers[1].unpaidBalance = 120;
    return borrowers;
}

// returns empty loans on first run so loadAllData has a matching helper.
function getSampleLoans() {
    return [];
}