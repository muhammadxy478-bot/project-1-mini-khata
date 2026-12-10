// logic.js: the rules only.
// No page, no DOM, no browser storage. Every function here is pure.
// R1-R6 are complete. Task 6 added savedData validation and getData() (R7, R3).
// Task 8 added R8: one udhaar entry cannot be more than Rs 5,000.

var MAX_UDHAAR = 5000;

function createKhata(savedData) {
  var customers = customersFrom(savedData);

  function refuse(message) {
    return { ok: false, error: message };
  }

  function trimmedText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function isWholeAboveZero(value) {
    return typeof value === "number" && isFinite(value) && value > 0 && Math.floor(value) === value;
  }

  function isUsableDate(date) {
    return typeof date === "string" && date.trim() !== "";
  }

  function phoneIsTaken(list, phone) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].phone === phone) {
        return true;
      }
    }
    return false;
  }

  // A bad record is skipped on its own. It must never turn a balance into NaN,
  // because NaN would slip past the R4 limit check.
  function entriesFrom(list) {
    var entries = [];
    if (!Array.isArray(list)) {
      return entries;
    }
    for (var i = 0; i < list.length; i++) {
      var entry = list[i];
      if (!entry || typeof entry !== "object") {
        continue;
      }
      if (entry.type !== "udhaar" && entry.type !== "payment") {
        continue;
      }
      if (!isWholeAboveZero(entry.amount) || !isUsableDate(entry.date)) {
        continue;
      }
      entries.push({ type: entry.type, amount: entry.amount, date: entry.date });
    }
    return entries;
  }

  function customersFrom(data) {
    var loaded = [];
    if (!data || typeof data !== "object" || !Array.isArray(data.customers)) {
      return loaded;
    }
    for (var i = 0; i < data.customers.length; i++) {
      var record = data.customers[i];
      if (!record || typeof record !== "object") {
        continue;
      }
      var name = trimmedText(record.name);
      var phone = trimmedText(record.phone);
      if (!name || !phone || !isWholeAboveZero(record.limit)) {
        continue;
      }
      if (phoneIsTaken(loaded, phone)) {
        continue;
      }
      loaded.push({ name: name, phone: phone, limit: record.limit, entries: entriesFrom(record.entries) });
    }
    return loaded;
  }

  function findCustomer(phone) {
    for (var i = 0; i < customers.length; i++) {
      if (customers[i].phone === phone) {
        return customers[i];
      }
    }
    return null;
  }

  function balanceOf(customer) {
    var balance = 0;
    for (var i = 0; i < customer.entries.length; i++) {
      if (customer.entries[i].type === "udhaar") {
        balance += customer.entries[i].amount;
      } else if (customer.entries[i].type === "payment") {
        balance -= customer.entries[i].amount;
      }
    }
    return balance;
  }

  function amountProblem(amount) {
    if (!isWholeAboveZero(amount)) {
      return refuse("The amount must be a whole number of rupees above 0.");
    }
    return null;
  }

  // R1: name, phone and limit are all required; the phone must be new.
  function addCustomer(details) {
    var input = details || {};
    var name = trimmedText(input.name);
    var phone = trimmedText(input.phone);
    var limit = input.limit;

    if (!name) {
      return refuse("Please enter the customer's name.");
    }
    if (!phone) {
      return refuse("Please enter the customer's phone number.");
    }
    if (!isWholeAboveZero(limit)) {
      return refuse("The udhaar limit must be a whole number of rupees above 0.");
    }
    if (findCustomer(phone) !== null) {
      return refuse("A customer with the phone number " + phone + " already exists.");
    }

    customers.push({ name: name, phone: phone, limit: limit, entries: [] });
    return { ok: true };
  }

  // R1 unknown phone, R2 amount, R4 limit, R6 nothing changes on refusal.
  function addUdhaar(phone, amount, date) {
    var customer = findCustomer(trimmedText(phone));
    if (customer === null) {
      return refuse("No customer with that phone number.");
    }

    var badAmount = amountProblem(amount);
    if (badAmount !== null) {
      return badAmount;
    }

    // R8: one entry only. Exactly MAX_UDHAAR is allowed, one rupee more is not.
    if (amount > MAX_UDHAAR) {
      return refuse("A single udhaar cannot be more than Rs " + MAX_UDHAAR + ".");
    }

    // R4: exactly at the limit is allowed, one rupee over is not.
    var balance = balanceOf(customer);
    if (balance + amount > customer.limit) {
      return refuse("That udhaar would go over the limit of Rs " + customer.limit + " (balance Rs " + balance + ").");
    }

    if (!isUsableDate(date)) {
      return refuse("Please enter a date for this udhaar.");
    }

    customer.entries.push({ type: "udhaar", amount: amount, date: date });
    return { ok: true };
  }

  // R1 unknown phone, R2 amount, R5 payment cap, R6 nothing changes on refusal.
  function addPayment(phone, amount, date) {
    var customer = findCustomer(trimmedText(phone));
    if (customer === null) {
      return refuse("No customer with that phone number.");
    }

    var badAmount = amountProblem(amount);
    if (badAmount !== null) {
      return badAmount;
    }

    // R5: a payment may equal the balance but never exceed it.
    var balance = balanceOf(customer);
    if (amount > balance) {
      return refuse("That payment is more than the balance of Rs " + balance + ".");
    }

    if (!isUsableDate(date)) {
      return refuse("Please enter a date for this payment.");
    }

    customer.entries.push({ type: "payment", amount: amount, date: date });
    return { ok: true };
  }

  // R3: all udhaar minus all payments, worked out fresh every time. Never stored.
  function getBalance(phone) {
    var customer = findCustomer(trimmedText(phone));
    if (customer === null) {
      return 0;
    }
    return balanceOf(customer);
  }

  // R7: a deep copy, so nothing outside this file can change the real data.
  function getData() {
    var copies = [];
    for (var i = 0; i < customers.length; i++) {
      var customer = customers[i];
      var entries = [];
      for (var j = 0; j < customer.entries.length; j++) {
        var entry = customer.entries[j];
        entries.push({ type: entry.type, amount: entry.amount, date: entry.date });
      }
      copies.push({ name: customer.name, phone: customer.phone, limit: customer.limit, entries: entries });
    }
    return { version: 1, customers: copies };
  }

  return {
    addCustomer: addCustomer,
    addUdhaar: addUdhaar,
    addPayment: addPayment,
    getBalance: getBalance,
    getData: getData
  };
}
