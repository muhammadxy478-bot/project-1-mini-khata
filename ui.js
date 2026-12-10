// ui.js: the page only. Buttons, messages, drawing the table, and localStorage.
// All rules live in logic.js; this file never decides what is allowed.

var STORAGE_KEY = "miniKhata.v1";
var khata = null;
var loadedSnapshot = null;
var memoryOnly = false;
var lastHandled = {};
var DOUBLE_CLICK_MS = 400;

function element(id) {
  return document.getElementById(id);
}

function numberFrom(text) {
  var trimmed = String(text).trim();
  return trimmed === "" ? NaN : Number(trimmed);
}

function formatRupees(amount) {
  var value = Math.round(amount);
  var minus = value < 0 ? "-" : "";
  var digits = String(Math.abs(value));
  var grouped = "";
  while (digits.length > 3) {
    grouped = "," + digits.slice(-3) + grouped;
    digits = digits.slice(0, -3);
  }
  return "Rs " + minus + digits + grouped;
}

function showMessage(text, isError) {
  var message = element("message");
  message.textContent = text;
  message.className = text === "" ? "message" : (isError ? "message error" : "message ok");
}

// R7 exception: if the browser cannot store anything, keep working and say so, for good.
function markMemoryOnly() {
  memoryOnly = true;
  var warning = element("warning");
  warning.hidden = false;
  warning.textContent = "This browser cannot save data, so your entries will be lost when you refresh or close this page.";
}

function readSavedData() {
  var raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    markMemoryOnly();
    return { data: null, corrupt: false };
  }
  if (raw === null) {
    loadedSnapshot = null;
    return { data: null, corrupt: false };
  }
  loadedSnapshot = raw;
  try {
    return { data: JSON.parse(raw), corrupt: false };
  } catch (error) {
    return { data: null, corrupt: true };
  }
}

// The other tab did not merge anything: if the stored text moved, we refuse to write.
function storageMovedOn() {
  if (memoryOnly) {
    return false;
  }
  var raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    markMemoryOnly();
    return false;
  }
  return raw !== loadedSnapshot;
}

function saveKhata() {
  if (memoryOnly) {
    return "memory";
  }
  var payload = JSON.stringify(khata.getData());
  try {
    localStorage.setItem(STORAGE_KEY, payload);
    loadedSnapshot = payload;
    return "saved";
  } catch (error) {
    markMemoryOnly();
    return "failed";
  }
}

function addCell(row, text, extraClass) {
  var cell = document.createElement("td");
  cell.textContent = text;
  if (extraClass) {
    cell.className = extraClass;
  }
  row.appendChild(cell);
}

function render() {
  var data = khata.getData();
  var body = element("customers-body");
  body.textContent = "";

  for (var i = 0; i < data.customers.length; i++) {
    var customer = data.customers[i];
    var balance = khata.getBalance(customer.phone);
    var row = document.createElement("tr");
    addCell(row, customer.name);
    addCell(row, customer.phone);
    addCell(row, formatRupees(balance), "num");
    addCell(row, formatRupees(customer.limit), "num");
    addCell(row, formatRupees(customer.limit - balance), "num");
    body.appendChild(row);
  }

  element("empty").hidden = data.customers.length > 0;
}

// Handling is synchronous, so a disabled button would be re-enabled before the
// second click of a double-click is processed. This short guard is the real fix.
function beginAction(key) {
  var now = Date.now();
  if (lastHandled[key] && now - lastHandled[key] < DOUBLE_CLICK_MS) {
    return false;
  }
  lastHandled[key] = now;

  if (storageMovedOn()) {
    showMessage("Another window changed the data. Refresh before adding anything.", true);
    render();
    return false;
  }

  showMessage("");
  return true;
}

function finish(result, successText) {
  if (!result.ok) {
    showMessage(result.error, true);
    return;
  }
  var outcome = saveKhata();
  render();
  if (outcome === "saved") {
    showMessage(successText, false);
  } else {
    showMessage(successText + " It could not be saved, so it will be lost on refresh.", true);
  }
}

function onAddCustomer(event) {
  event.preventDefault();
  if (!beginAction("customer")) {
    return;
  }
  var result = khata.addCustomer({
    name: element("customer-name").value,
    phone: element("customer-phone").value,
    limit: numberFrom(element("customer-limit").value)
  });
  if (result.ok) {
    element("customer-form").reset();
  }
  finish(result, "Customer added.");
}

function onAddUdhaar() {
  if (!beginAction("udhaar")) {
    return;
  }
  var result = khata.addUdhaar(
    element("entry-phone").value,
    numberFrom(element("entry-amount").value),
    element("entry-date").value
  );
  if (result.ok) {
    element("entry-amount").value = "";
  }
  finish(result, "Udhaar added.");
}

function onAddPayment() {
  if (!beginAction("payment")) {
    return;
  }
  var result = khata.addPayment(
    element("entry-phone").value,
    numberFrom(element("entry-amount").value),
    element("entry-date").value
  );
  if (result.ok) {
    element("entry-amount").value = "";
  }
  finish(result, "Payment received.");
}

function start() {
  var saved = readSavedData();
  khata = createKhata(saved.data);

  if (saved.corrupt) {
    showMessage("The saved data could not be read, so the khata starts empty.", true);
  }

  element("customer-form").addEventListener("submit", onAddCustomer);
  element("entry-form").addEventListener("submit", function (event) {
    event.preventDefault();
    onAddUdhaar();
  });
  element("add-udhaar").addEventListener("click", onAddUdhaar);
  element("add-payment").addEventListener("click", onAddPayment);

  render();
}

start();
