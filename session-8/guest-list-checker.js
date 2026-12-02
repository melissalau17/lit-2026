let guestList = ["Angela", "Jack", "Pam", "Lara"];

let rsvpStatus = {
    Angela: "pending",
    Jack: "pending",
    Pam: "pending",
    Lara: "pending"
};

let guestName = prompt("What is your name?");

if (guestList.includes(guestName)) {
    alert("Welcome!");

    let attending = confirm("Will you be attending?");

    if (attending) {
        rsvpStatus[guestName] = "confirmed";
    } else {
        rsvpStatus[guestName] = "declined";
    }
} else {
    alert("Sorry, maybe next time.");
}

console.log(rsvpStatus);