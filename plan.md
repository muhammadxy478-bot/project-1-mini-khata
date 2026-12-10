# plan.md: HOW we will build it

## Files
(What does each file do?)

| File | Job | Notes |
|---|---|---|
| `index.html` | The page: title, warning banner slot, message slot, "Add customer" form, "Add udhaar"/"Add payment" form, customer table. | CSS in a `<style>` block here, no extra CSS file. Plain `<script src="logic.js">` then `<script src="ui.js">`, no `type="module"`. |
| `logic.js` | The rules only (R1–R7). Knows nothing about the page, the DOM or `localStorage`. | Pure: same inputs give same result. Bad input returns `{ ok: false, error }`, never throws. |
| `ui.js` | Buttons, reading form values, showing messages and the warning banner, drawing the table, and all `localStorage` work (save, load, second-tab check). | Only file that touches the page or storage. Loads saved data, calls `createKhata(savedData)`, saves with `getData()`. |
| `tests.html` | Given test page, runs `tests.js` with `test-tool.js`. | Do not change. |
| `test-tool.js` | Given helpers `test`, `accepted`, `refused`, `equal`, `showResults`. | Do not change. |
| `tests.js` | T1–T8 given and locked. My extra tests are appended **below** the `// MY TESTS` line only. | Never edit or delete T1–T8. |
| `spec.md`, `plan.md`, `tasks.md` | The plan documents. Update before code when a rule changes. | — |

## Data
(What do we save, and what does it look like?)

- Storage key: `miniKhata.v1` (namespaced, so it cannot clash with another page sharing the same origin).
- Saved value: one JSON string, read with `localStorage.getItem`, written with `localStorage.setItem`.
- Shape returned by `getData()` and accepted by `createKhata(savedData)`:

```
{
  version: 1,
  customers: [
    {
      name: "Ahmed",
      phone: "0300-1",
      limit: 5000,
      entries: [
        { type: "udhaar",  amount: 1500, date: "2026-12-01" },
        { type: "payment", amount: 500,  date: "2026-12-02" }
      ]
    }
  ]
}
```

- No balance is saved. It is always worked out from `entries` (R3), so a saved number can never disagree with the entries.
- `savedData` is optional. `createKhata()` with no argument starts empty, which is what T1–T8 rely on.
- Loading rules for `savedData`:
  - Not an object, or `customers` is not an array → start empty and let `ui.js` show a message. Do not throw.
  - A customer record that is not an object, or has no usable `phone`/`name`/`limit` → skip that record only.
  - An entry with a `type` other than `"udhaar"`/`"payment"`, or an `amount` that is not a positive whole number → skip that entry only. A bad record must never reach a balance, because a `NaN` balance would pass the R4 check by accident.
  - Any extra unknown fields → ignored.
- `getData()` returns a deep copy, so nothing outside `logic.js` can change the internal arrays by accident.
- `ui.js` keeps the exact string it loaded in a variable, then compares it with a fresh `getItem` before every save (second-tab check). Different → refuse to save, show "Another window changed the data. Refresh before adding anything."

## Functions
(Which function follows which rule?)

All of these are inside the object returned by `createKhata(savedData)`.

| Function | Rules | Must do |
|---|---|---|
| `createKhata(savedData)` | R3, R7 support | Build the store. Validate saved data as described in **Data**. Never throws, even with junk input. |
| `addCustomer({ name, phone, limit })` | R1, R6 | Trim name and phone. Refuse empty name, empty phone, limit that is not a whole number above 0, and a phone that already exists (after trimming). On success push the customer and return `{ ok: true }`. |
| `addUdhaar(phone, amount, date)` | R1, R2, R4, R6, R8 | Trim phone, find customer (unknown → refuse), check amount is a positive whole number, check the entry is not more than Rs 2,000 (R8), check `balance + amount <= limit` (equal is allowed, R4), check date is a non-empty string. All checks before writing. On success append the entry and return `{ ok: true }`. |
| `addPayment(phone, amount, date)` | R1, R2, R5, R6 | Same checks, but the amount must not exceed the current balance. Payment equal to the balance is allowed and leaves 0. On success append and return `{ ok: true }`. |
| `getBalance(phone)` | R3, R1 (unknown phone) | Trim phone, sum `udhaar` entries minus `payment` entries for that customer. Unknown phone → `0`. Always a number, never `NaN`. |
| `getData()` | R7 support | Return a deep copy of `{ version, customers }` for `ui.js` to save. |

Internal helpers, not part of the tested contract: `findCustomer(phone)`, `isWholeAboveZero(value)`, `balanceOf(customer)`, `isSavedDataUsable(data)`.

The Rs 2,000 cap lives in one named constant, `MAX_UDHAAR = 2000`, next to the rules, so the number appears once and the messages can quote it. It is a per-entry cap only: `getBalance` and the customer total are untouched by R8.

Order of checks inside the three `add` functions: phone → amount is a whole rupee above 0 → per-entry cap (R8, udhaar only) → rule limit (R4/R5) → date. First failure returns its message and nothing else runs, which is how R6 holds (nothing changes).

`ui.js` responsibilities, laid out in the same order:

1. On load: read `localStorage` inside `try/catch`. Unavailable or throwing → in-memory mode plus permanent warning banner. Corrupt → start empty plus a short message.
2. Build one khata with `createKhata(savedData)`.
3. Form handlers: read inputs, call the matching function, disable the button while handling, then show either `error` or a short success line, then re-render the table from `getBalance`.
4. Render with `textContent` only, never `innerHTML`, so a name like `<b>x` cannot break the page.
5. Save after every `{ ok: true }`: only if not in memory mode, and only after the second-tab comparison.

## How we will test

1. **The given 8 tests**: open `tests.html` in the browser, T1–T8 must all show pass. These are never edited, so they are the fixed baseline (R1, R2, R3, R4, R5, R6).
   - **Conflict with R8, unresolved:** T5 adds a single udhaar of 4,000 and T6 a single udhaar of 5,000. With the cap at Rs 2,000 both entries are refused, so T5 and T6 would fail. Either R8's number changes to 5,000 or more, or the owner allows T5/T6 to be rewritten as part of this client change. Task 8 does not start until this is decided.
2. **My tests appended below `// MY TESTS`**, one per gap the given tests leave:
   - Save and reload: `createKhata(k.getData())` gives the same balances (R7, R3).
   - Unknown phone: `getBalance("0000")` returns `0`; `addUdhaar("0000", 100, "2026-12-01")` is refused (R1, R6).
   - Bad amounts: `100.5`, `"500"`, `NaN`, `Infinity`, `0`, `-1` are all refused on both udhaar and payment (R2).
   - Bad customer: empty name, spaces-only name, empty phone, limit `0`, limit `2.5` are all refused (R1).
   - Payment equal to the balance is accepted and leaves `0`; a payment on a `0` balance is refused (R5, R6).
   - A single udhaar of 2,000 is accepted, 2,001 is refused, and the balance is unchanged after the refusal (R8, R6). Two entries of 2,000 each in a row are both accepted, so the cap is per entry and not per customer (R8, R3).
   - A single udhaar of 2,001 is refused even when the customer has plenty of limit headroom, proving R8 is checked separately from R4.
   - Corrupt `savedData` (`"oops"`, `{ customers: 5 }`, an entry with `amount: "x"`) loads without throwing and gives no `NaN` balance (R3, R6).
   - `getData()` copy: changing the returned object does not change the real data (R3).
3. **Manual page checks**, because the rules above cannot see the DOM:
   - Add a customer, refresh, the customer is still there (R7).
   - Refused udhaar shows a message and the balance on screen does not move (R6).
   - A second tab open, add in tab A, then add in tab B → tab B refuses to save and says refresh.
   - Block `localStorage` (private window or devtools) → warning banner appears, page still works.
   - Double-click the add button → only one entry appears.
4. **Purity check**: search `logic.js` for `document`, `window`, `localStorage` and `alert`; there must be zero hits.
5. Each task in `tasks.md` names the rule numbers it covers and the check that proves it, and I stop after each one for your review.
