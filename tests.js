// The 8 given tests. Do not change them. Add your own at the bottom.
function shop() { const k = createKhata(); accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 5000 }), "Add customer"); return k; }

test("T1 (R3) Udhaar of 1,500 makes the balance 1,500", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1500, "2026-12-01")); equal(k.getBalance("0300-1"), 1500, "Balance");
});
test("T2 (R3) Payment of 500 makes the balance 1,000", () => {
  const k = shop(); k.addUdhaar("0300-1", 1500, "2026-12-01"); accepted(k.addPayment("0300-1", 500, "2026-12-02")); equal(k.getBalance("0300-1"), 1000, "Balance");
});
test("T3 (R1) The same phone number twice is refused", () => {
  const k = shop(); refused(k.addCustomer({ name: "Sara", phone: "0300-1", limit: 3000 }), "Second customer");
});
test("T4 (R2) Amounts of 0 and -100 are refused", () => {
  const k = shop(); refused(k.addUdhaar("0300-1", 0, "2026-12-01"), "Amount 0"); refused(k.addUdhaar("0300-1", -100, "2026-12-01"), "Amount -100"); equal(k.getBalance("0300-1"), 0, "Balance");
});
test("T5 (R4) Udhaar exactly up to the limit is accepted", () => {
  const k = shop(); k.addUdhaar("0300-1", 4000, "2026-12-01"); accepted(k.addUdhaar("0300-1", 1000, "2026-12-02")); equal(k.getBalance("0300-1"), 5000, "Balance");
});
test("T6 (R4, R6) Rs 1 above the limit is refused and the balance stays the same", () => {
  const k = shop(); k.addUdhaar("0300-1", 5000, "2026-12-01"); refused(k.addUdhaar("0300-1", 1, "2026-12-02")); equal(k.getBalance("0300-1"), 5000, "Balance");
});
test("T7 (R5) A payment bigger than the balance is refused", () => {
  const k = shop(); k.addUdhaar("0300-1", 1000, "2026-12-01"); refused(k.addPayment("0300-1", 1001, "2026-12-02")); equal(k.getBalance("0300-1"), 1000, "Balance");
});
test("T8 (R3) Two customers have separate balances", () => {
  const k = shop(); accepted(k.addCustomer({ name: "Sara", phone: "0300-2", limit: 3000 })); k.addUdhaar("0300-1", 700, "2026-12-01"); k.addUdhaar("0300-2", 200, "2026-12-01");
  equal(k.getBalance("0300-1"), 700, "Ahmed"); equal(k.getBalance("0300-2"), 200, "Sara");
});

// MY TESTS (write these after the client change)
// test("T9 (R8) ...", () => { ... });

// Task 1 (R1, R6): createKhata shell and addCustomer
test("T9 (R1) An empty name is refused", () => {
  const k = createKhata(); refused(k.addCustomer({ name: "", phone: "0300-9", limit: 1000 }), "Empty name");
});
test("T10 (R1) A spaces-only name is refused and adds no customer", () => {
  const k = createKhata(); refused(k.addCustomer({ name: "   ", phone: "0300-9", limit: 1000 }), "Spaces name");
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-9", limit: 1000 }), "The phone is still free");
});
test("T11 (R1) An empty phone is refused and adds no customer", () => {
  const k = createKhata(); refused(k.addCustomer({ name: "Sara", phone: "   ", limit: 1000 }), "Empty phone");
  accepted(k.addCustomer({ name: "Sara", phone: "0300-8", limit: 1000 }), "Adding a real phone still works");
});
test("T12 (R1) Limits of 0 and 2.5 are refused and add no customer", () => {
  const k = createKhata(); refused(k.addCustomer({ name: "Sara", phone: "0300-7", limit: 0 }), "Limit 0");
  refused(k.addCustomer({ name: "Sara", phone: "0300-7", limit: 2.5 }), "Limit 2.5");
  accepted(k.addCustomer({ name: "Sara", phone: "0300-7", limit: 1000 }), "The phone is still free");
});
test("T13 (R1, R6) A refused customer leaves nothing behind", () => {
  const k = createKhata(); refused(k.addCustomer({ name: "Ahmed", phone: "0300-6" }), "No limit given");
  refused(k.addCustomer({ name: "Ahmed", phone: "0300-6" }), "Still refused, still nothing added");
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-6", limit: 5000 }), "First real customer is accepted");
});

// Task 2 (R3): entries, addUdhaar and a computed balance
test("T14 (R3) An unknown phone has a balance of 0", () => {
  const k = shop(); equal(k.getBalance("0000"), 0, "Unknown phone");
});
test("T15 (R3) Several udhaar entries add up", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1500, "2026-12-01"), "First udhaar");
  accepted(k.addUdhaar("0300-1", 500, "2026-12-02"), "Second udhaar");
  equal(k.getBalance("0300-1"), 2000, "Balance after two entries");
});
test("T16 (R3) Two customers with the same name but different phones keep separate balances", () => {
  const k = createKhata();
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 5000 }), "Ahmed 1");
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-2", limit: 5000 }), "Ahmed 2");
  accepted(k.addUdhaar("0300-1", 700, "2026-12-01"), "Udhaar for the first Ahmed");
  accepted(k.addUdhaar("0300-2", 250, "2026-12-01"), "Udhaar for the second Ahmed");
  equal(k.getBalance("0300-1"), 700, "First Ahmed"); equal(k.getBalance("0300-2"), 250, "Second Ahmed");
});
test("T17 (R1, R6) Udhaar for an unknown phone is refused and changes nothing", () => {
  const k = shop(); refused(k.addUdhaar("0000", 1500, "2026-12-01"), "Unknown phone");
  equal(k.getBalance("0300-1"), 0, "Real customer untouched"); equal(k.getBalance("0000"), 0, "Unknown phone untouched");
});

// Task 3 (R2, R6): amounts must be whole rupees above 0, and the date is required
test("T18 (R2) Decimals and text amounts are refused and change nothing", () => {
  const k = shop(); refused(k.addUdhaar("0300-1", 100.5, "2026-12-01"), "Decimal 100.5");
  refused(k.addUdhaar("0300-1", "500", "2026-12-01"), "Text \"500\"");
  equal(k.getBalance("0300-1"), 0, "Balance after two refusals");
});
test("T19 (R2) NaN, Infinity, 0 and -100 are refused on udhaar", () => {
  const k = shop();
  refused(k.addUdhaar("0300-1", NaN, "2026-12-01"), "NaN");
  refused(k.addUdhaar("0300-1", Infinity, "2026-12-01"), "Infinity");
  refused(k.addUdhaar("0300-1", 0, "2026-12-01"), "0");
  refused(k.addUdhaar("0300-1", -100, "2026-12-01"), "-100");
  equal(k.getBalance("0300-1"), 0, "Balance after four refusals");
});
test("T20 (R2, R6) The same bad amounts are refused on a payment and change nothing", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1000, "2026-12-01"), "Opening udhaar");
  refused(k.addPayment("0300-1", 100.5, "2026-12-02"), "Decimal 100.5");
  refused(k.addPayment("0300-1", "500", "2026-12-02"), "Text \"500\"");
  refused(k.addPayment("0300-1", NaN, "2026-12-02"), "NaN");
  refused(k.addPayment("0300-1", Infinity, "2026-12-02"), "Infinity");
  refused(k.addPayment("0300-1", 0, "2026-12-02"), "0");
  equal(k.getBalance("0300-1"), 1000, "Balance unchanged by refused payments");
});
test("T21 (R2, R6) A missing or empty date is refused and changes nothing", () => {
  const k = shop();
  refused(k.addUdhaar("0300-1", 500), "No date");
  refused(k.addUdhaar("0300-1", 500, ""), "Empty date");
  refused(k.addUdhaar("0300-1", 500, "   "), "Spaces date");
  refused(k.addPayment("0300-1", 500, ""), "Empty date on a payment");
  equal(k.getBalance("0300-1"), 0, "Balance after four refusals");
});

// Task 4 (R4, R6): new udhaar cannot take the balance above the limit
test("T22 (R4, R6) One rupee over the limit is refused, the message names the limit, and the balance stays", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 3000, "2026-12-01"), "First udhaar");
  const r = k.addUdhaar("0300-1", 2001, "2026-12-02"); refused(r, "Over the limit by 1");
  if (r.error.indexOf("5000") < 0) throw new Error("Message should name the limit, got: " + r.error);
  equal(k.getBalance("0300-1"), 3000, "Balance unchanged");
});
test("T23 (R4) Filling the remaining headroom exactly is accepted, and not one rupee more", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 3000, "2026-12-01"), "First udhaar");
  accepted(k.addUdhaar("0300-1", 2000, "2026-12-02"), "Exactly to the limit");
  equal(k.getBalance("0300-1"), 5000, "Balance at the limit");
  refused(k.addUdhaar("0300-1", 1, "2026-12-03"), "One more rupee");
  equal(k.getBalance("0300-1"), 5000, "Still at the limit");
});
test("T24 (R4, R6) A payment frees headroom for new udhaar", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 5000, "2026-12-01"), "Fill the limit");
  refused(k.addUdhaar("0300-1", 500, "2026-12-02"), "No headroom left");
  accepted(k.addPayment("0300-1", 2000, "2026-12-03"), "Payment of 2000");
  accepted(k.addUdhaar("0300-1", 500, "2026-12-04"), "Headroom after the payment");
  equal(k.getBalance("0300-1"), 3500, "5000 - 2000 + 500");
});

// Task 5 (R5, R6): a payment cannot be more than the balance
test("T25 (R5) A payment equal to the balance is accepted and leaves exactly 0", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1200, "2026-12-01"), "Opening udhaar");
  accepted(k.addPayment("0300-1", 1200, "2026-12-02"), "Paying it all off");
  equal(k.getBalance("0300-1"), 0, "Balance after paying in full");
});
test("T26 (R5, R6) Any payment on a 0 balance is refused", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1200, "2026-12-01"), "Opening udhaar");
  accepted(k.addPayment("0300-1", 1200, "2026-12-02"), "Paying it all off");
  const r = k.addPayment("0300-1", 1, "2026-12-03"); refused(r, "One rupee on a 0 balance");
  refused(k.addPayment("0300-1", 500, "2026-12-03"), "500 on a 0 balance");
  if (r.error.indexOf("0") < 0) throw new Error("Message should name the balance, got: " + r.error);
  equal(k.getBalance("0300-1"), 0, "Balance never goes negative");
});
test("T27 (R5, R6) One rupee more than the balance is refused and changes nothing", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 1000, "2026-12-01"), "Opening udhaar");
  refused(k.addPayment("0300-1", 1001, "2026-12-02"), "1001 against 1000");
  accepted(k.addPayment("0300-1", 999, "2026-12-03"), "999 is fine");
  equal(k.getBalance("0300-1"), 1, "1000 - 999");
  refused(k.addPayment("0300-1", 2, "2026-12-04"), "2 against a balance of 1");
  equal(k.getBalance("0300-1"), 1, "Still 1, never negative");
});

// Task 6 (R7, R3, R6): saved data, loading it back, and a deep copy
test("T28 (R7, R3) Saved data loads back with the same balances", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 700, "2026-12-01"), "Udhaar");
  accepted(k.addPayment("0300-1", 200, "2026-12-02"), "Payment");
  const reloaded = createKhata(k.getData());
  equal(reloaded.getBalance("0300-1"), 500, "Balance after a reload");
});
test("T29 (R3, R6) Junk saved data loads without throwing and gives an empty khata", () => {
  const junk = ["oops", null, undefined, 42, [], { customers: 5 }, { customers: "x" }, {}];
  for (let i = 0; i < junk.length; i++) {
    const k = createKhata(junk[i]);
    equal(k.getBalance("0300-1"), 0, "Balance from junk " + i);
    accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 5000 }), "Still usable after junk " + i);
  }
});
test("T30 (R3, R6) Bad saved records are skipped and never make a NaN balance", () => {
  const k = createKhata({ version: 1, customers: [
    { name: "Ahmed", phone: "0300-1", limit: 5000, entries: [
      { type: "udhaar", amount: 1500, date: "2026-12-01" },
      { type: "udhaar", amount: "x", date: "2026-12-01" },
      { type: "payment", amount: 200, date: "2026-12-02" },
      { type: "refund", amount: 100, date: "2026-12-02" }
    ] },
    { name: "No limit", phone: "0300-2" },
    { name: "No date", phone: "0300-3", limit: 1000, entries: [{ type: "udhaar", amount: 500 }] },
    { name: "Duplicate", phone: "0300-1", limit: 1000, entries: [] }
  ] });
  equal(k.getBalance("0300-1"), 1300, "Only the two good entries count");
  equal(k.getBalance("0300-2"), 0, "Customer without a limit skipped");
  equal(k.getBalance("0300-3"), 0, "Entry without a date skipped");
  equal(k.getBalance("0300-1") === k.getBalance("0300-1"), true, "Balance is not NaN");
});
test("T31 (R3) Changing the object from getData() does not change the real khata", () => {
  const k = shop(); accepted(k.addUdhaar("0300-1", 700, "2026-12-01"), "Udhaar");
  const copy = k.getData();
  copy.customers[0].entries[0].amount = 999999;
  copy.customers[0].name = "Changed";
  copy.customers.push({ name: "Fake", phone: "0999", limit: 1, entries: [] });
  equal(k.getBalance("0300-1"), 700, "Real balance untouched");
  equal(k.getData().customers.length, 1, "No fake customer inside");
  equal(k.getData().customers[0].name, "Ahmed", "Real name untouched");
});

// Task 8 (R8): one udhaar entry cannot be more than Rs 5,000
test("T32 (R8) A single udhaar of exactly Rs 5,000 is accepted", () => {
  const k = createKhata();
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 20000 }), "Customer with headroom");
  accepted(k.addUdhaar("0300-1", 5000, "2026-12-01"), "Exactly Rs 5,000 in one entry");
  equal(k.getBalance("0300-1"), 5000, "Balance after the big entry");
});
test("T33 (R8, R6) Rs 5,001 in one entry is refused and the balance stays, even with limit headroom", () => {
  const k = createKhata();
  accepted(k.addCustomer({ name: "Ahmed", phone: "0300-1", limit: 20000 }), "Customer with headroom");
  accepted(k.addUdhaar("0300-1", 1000, "2026-12-01"), "Opening udhaar");
  const r = k.addUdhaar("0300-1", 5001, "2026-12-02"); refused(r, "Rs 5,001 in one entry");
  if (!/5,?000/.test(r.error)) throw new Error("Message should name the cap, got: " + r.error);
  equal(k.getBalance("0300-1"), 1000, "Balance unchanged");
});
