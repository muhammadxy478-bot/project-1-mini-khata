# spec.md: WHAT we are building

## Goal
A small shop in Karachi writes udhaar in a paper khata and makes mistakes. This app replaces that paper khata with one simple page that always shows who owes how much, per customer, and that refuses any entry which would make the numbers wrong.

The person using it is the shopkeeper, on one device and one browser. They are not technical, so every refusal must explain itself in plain words, and the saved data must survive a refresh without any action from them.

## Features
- Add a customer with a name, a phone number and an udhaar limit.
- Add udhaar (money owed) to a customer, one entry at a time, up to Rs 2,000 per entry (R8).
- Receive a payment from a customer.
- Show every customer with their current balance.
- Keep all data after a page refresh (see R7 and its stated exception).
- Show a clear message whenever an action is refused, and a clear warning whenever data cannot be saved.

## Rules
(Use the same numbers as client-brief.md.)

- R1: A customer needs a name, a phone number and an udhaar limit (whole rupees, above 0). Two customers cannot have the same phone number.
  - Name must not be empty or only spaces. Phone must not be empty. Limit must be a whole number greater than 0.
  - Phone numbers are compared after trimming spaces, and an exact match counts as the same customer.
- R2: Udhaar and payment amounts are whole rupees, more than 0.
  - Decimals, zero, negative numbers, text, `NaN` and `Infinity` are all refused, whatever the page sent.
- R3: Balance = all udhaar minus all payments. Each customer has a separate balance.
  - The balance is worked out from the customer's entries, not stored as a separate number, so it can never drift out of step with the entries.
  - Customers are identified by phone number, so two customers with different phones always have separate balances, even with the same name.
- R4: New udhaar cannot take the balance above the limit. Exactly at the limit is allowed.
- R5: A payment cannot be more than the balance.
  - Overpayment and advance balance are not supported: the balance never goes below 0.
- R6: If something is refused, nothing changes and the page shows a clear message.
  - The check happens before anything is written, so a refused entry never has to be undone.
  - The message is one short plain-English sentence naming the reason and, where useful, the relevant amount or limit.
- R7: The data is still there after refreshing the page.
  - Stated exception: if the browser blocks or fills `localStorage`, the app keeps working in memory and shows a permanent warning that entries will be lost on refresh. This is the only case where R7 does not hold.
- R8: A single udhaar entry cannot be more than Rs 2,000. Exactly Rs 2,000 is allowed; Rs 2,001 or more is refused and nothing changes.
  - This caps one entry, not the customer's total. Several entries can still add up past Rs 2,000, as long as each one is within the cap.
  - R8 applies on top of R4: a new udhaar must pass both the per-entry cap and the customer's limit.

## Edge cases
(What can go wrong? What should the app do then?)

- Empty or spaces-only name, empty phone, or a limit that is not a whole rupee above 0 → refused with a clear message; nothing changes (R1).
- A second customer with the same phone number, including one that differs only by leading or trailing spaces → refused (R1).
- Amount is 0, negative, decimal, text, `NaN` or `Infinity` → refused (R2). Amounts are not rounded and not silently converted.
- Udhaar that lands exactly on the limit → accepted. One rupee over the limit → refused and the balance stays the same (R4, R6).
- A single udhaar of exactly Rs 2,000 → accepted when the limit also allows it. Rs 2,001 or more in one entry → refused and nothing changes, even if the customer still has limit headroom (R8, R6).
- Payment exactly equal to the balance → accepted, and the balance becomes 0. One rupee more, or any payment on a balance of 0 → refused; the balance never goes negative (R5, R6).
- Date is empty or missing → refused. Any other non-empty date string is accepted and stored as given; no format or future-date check (dates are kept for the record only).
- An unknown phone number:
  - to `addUdhaar` or `addPayment` → refused with "No customer with that phone number".
  - to `getBalance` → returns `0`.
- A customer with a balance of 0 is still listed, because they are still a customer.
- Saved data is missing, is not valid JSON, or has the wrong shape (for example `customers` is not a list) → the app starts empty, shows a short message, and never crashes on load.
- Saved data contains a broken record (for example an entry with a bad amount) → that record is ignored rather than allowed to turn a balance into `NaN`. A `NaN` balance would pass the R4 check by accident, so bad values must never reach a balance.
- `localStorage` is blocked (private browsing, security settings) or full → the app continues in memory and shows a permanent warning banner: entries will be lost on refresh or close.
- Another tab or window changed the saved data → before saving, the page re-reads storage and compares it with what it loaded. If they differ, it refuses to overwrite and shows "Another window changed the data. Refresh before adding anything." No automatic merge.
- Any logic function is given something unexpected → it returns `{ ok: false, error: "..." }` and never throws, so the test page shows a clean failure instead of a crash.
- A form is submitted twice quickly (for example a double-click) → the button is disabled while handling, so one action records one entry.

## Not included
(What are we NOT building?)

- Login, online payment, SMS.
- Editing or deleting a customer or an entry: a wrong amount cannot be corrected in v1.
- Overpayment or advance balance: a payment above the balance is always refused (R5).
- Backup, export or import of data.
- Seeing the same data from more than one device, or from more than one browser.
- A history or statement view per customer, beyond the current balance.
- Splitting one phone number between two customers (R1 forbids a shared phone).
- Any build step, framework, or installed dependency.

## Change log
- Version 1: first version
- Version 1.1: spec filled in from client-brief.md, with the v1 decisions agreed with the owner: no edit or delete, R5 enforced strictly, date accepted as any non-empty string, unknown phone returns 0 for `getBalance`, in-memory fallback with a warning banner, and a re-read-without-merge check for a second tab.
- Version 1.2: client change. New rule R8: a single udhaar entry cannot be more than Rs 2,000 (exactly Rs 2,000 allowed, Rs 2,001 or more refused with nothing changed). R8 sits on top of R4 as a per-entry cap and does not change the customer total.
