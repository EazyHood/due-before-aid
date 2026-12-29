# Can a change of date solve it?

Start with a question you can check on paper. In the **Move-in week** example, the student has $980 and a $1,400 refund. All four bills cost $1,420. The $960 left at the end tells you nothing about the order in which the money is available.

## Ledger

Assume a zero reserve for this example and a refund usable on September 8. For each day subtract **all** payments before adding that day's spendable credits. This is a conservative convention for uncertain posting order. Confirm cutoffs, weekends, processing times and restrictions separately.

| Date in 2027 | Event | Original daily low | Low after a hypothetical split | Close after split |
|---|---|---:|---:|---:|
| Aug 25 | Start | $980 | $980 | $980 |
| Aug 28 | $300 deposit | $680 | $680 | $680 |
| Sep 1 | $900 rent, or $600 if approved | −$220 | $80 | $80 |
| Sep 3 | $80 books | −$300 | $0 | $0 |
| Sep 8 | $1,400 arrives after bills | −$300 | $0 | $1,400 |
| Sep 9 | $300 deferred portion if approved | $1,100 | $1,100 | $1,100 |
| Sep 12 | $140 groceries | $960 | $960 | $960 |

The split needs approval and assumes no fees. Under the practice limits of at least $450 now and up to ten extra days, paying $600 on September 1 and $300 on September 9 works. Pay $600.01 on September 1 and there is a one-cent shortfall when the books are due. Move the deferred $300 to September 8 and it comes due before that day's refund.

## Dates and money

[model.js](../src/model.js) uses UTC midnight for calendar arithmetic. All inputs are integer plan units. COP, CLP and JPY use whole units for this exercise. USD, CAD, EUR, GBP, MXN, INR, AUD, BRL and PEN use hundredths. The entry form accepts a decimal point or comma where applicable and rejects grouping, excess precision and negative amounts. Select income or bill to set the sign.

A plan starts in 2000–2099. Up to 32 entries and one uncertain refund fit within 366 consecutive dates, including the first day. A new due date may extend up to 60 days beyond a bill. The forecast runs to the last relevant event, including any moved payment. Each input amount is at most 100,000,000,000 units. The largest possible balance magnitude and the two amount × day products combined stay within JavaScript's safe integer range.

For a day `t` with bills `B` and usable credits `C`, [calendar.js](../src/calendar.js) computes

```text
low[t]   = opening[t] − B[t]
close[t] = low[t] + C[t]
need[t]  = max(0, reserve − low[t])
```

The next day opens at this close. The biggest need, including any opening shortfall, is the peak gap. A reserve is a floor to protect, never another expense. A negative projected balance measures an uncovered obligation. The tool does not assume the bank will let a transaction through.

## One uncertain transfer

For a fixed amount `R` and date `d`, moving the deposit earlier can only help. On date `d` itself, bills still come first. The minimum for that scenario is the lesser of the following values.

* The lowest no-refund balance up to **and including** `d`, including the opening balance.
* The lowest no-refund daily low **after** `d`, plus `R` if there are later days.

`arrivalCurve` uses prefix and suffix minima to compute the whole range in linear time after the ledger has been built. It assumes no distribution over dates. The slider changes the displayed forecast. A proposal always checks the latest arrival in the window. If that calendar works, every earlier arrival of the same full amount also works under the same assumptions.

A separate check removes the refund. If there is a shortfall even with it available in advance, the amount or opening cash is insufficient. Otherwise the transfer needs to clear by the **day before** the first uncovered payment without it. That deadline can precede the selected window.

## Finding a request

[split.js](../src/split.js) considers changes to **at most two distinct bills**. Each may move one positive portion once, must leave the required minimum on its due date, and must respect its allowed extra days. Leaving the delay option unchecked fixes the bill. The saved ledger represents a fixed bill with zero extra days. A zero minimum can allow moving the entire bill. All changes assume consent and no additional cost.

The search prefers, in order, fewer bills, a smaller sum postponed, a smaller sum of amount × days postponed, and fewer total days. Remaining ties are resolved by ascending numeric row ID, then delay and amount in that order for each row. This is a reproducible preference for small requests. It does not estimate which payee is likely to agree.

### Why the search is exact within those limits

1. Moving `x` from day `i` to day `j` raises the daily low by `x` on `[i, j)` and leaves it unchanged everywhere else. This follows by subtracting `x` less at `i` and subtracting the missing `x` before credits at `j`. The final balance cannot change. A shortfall at opening or after all events cannot be solved this way.
2. Let `L` be the last day with a deficit in the unmodified calendar. At least one interval must contain `L`. No optimal interval needs to end after `L + 1`. Shortening it to that date leaves every originally deficient day equally protected and reduces the delay. A move beginning after `L` would be unnecessary.
3. For one bill, it must cover the whole span of deficient days and have capacity at least the peak gap. The least portion equals that gap. The earliest feasible repayment date is `L + 1`. The solver checks every eligible row.
4. If one bill cannot suffice, choose each possible first bill covering `L`, with repayment on `L + 1`. For each other bill, enumerate every allowed repayment date up to that same endpoint. This covers both orderings. Discard a pair if any deficient day is outside both intervals.
5. For these fixed intervals let `a` and `b` be the largest needs covered exclusively by each bill, each floored at one unit for a positive move. Let `G` be the original peak gap. For moved amounts `x` and `y`, all coverage conditions reduce to `x ≥ a`, `y ≥ b` and `x + y ≥ G`. A peak in just one interval is already covered by its exclusive bound. Every overlapping day sees the sum.
6. The smallest possible sum is `T = max(G, a + b)`. With capacities `A` and `B` the feasible amounts for the first bill must satisfy `max(a, T − B) ≤ x ≤ min(A, T − b)`. An empty interval means an individual bound exceeds its capacity or even both capacities together are too small. Increasing the sum cannot fix either. Otherwise choose the endpoint giving the smaller amount × days cost, with the documented tie break. That cost is linear because `y = T − x`.
7. Compare the best options. Replay the winner in a fresh forecast. For each moved portion, [describe](../src/split.js) also tests one unit less and one day sooner with the other terms held fixed. These two examples help explain the result. The enumeration above establishes optimality.

A sparse table supplies constant-time maxima over date ranges. For `D` days, `N` bills and a maximum delay `W`, preprocessing takes `O(D log D)` and at most `O(N²W)` interval combinations are considered, independent of the amounts. Sorting at most one candidate per pair adds `O(N² log N)`. A previous proposal never becomes the starting ledger for this search.

### When there is no solution

For each choice of up to two bills, postponing the maximum allowed amount for the longest allowed time weakly improves every low. `remainder` evaluates those options and the unchanged plan to find the smallest possible residual peak gap. The final balance and opening reserve impose lower bounds even when postponing a payment extends beyond the original horizon. Beyond that horizon the balance can never drop below the original final balance because only postponed payments remain.

A single day can sometimes prove the residual, such as a bill due before either allowed extension starts. In other cases different dates require incompatible pairs. The app only identifies a decisive date when there is such a witness. This check is `O(N²D)`. A partial fix is never presented as sufficient.

## When the payee quotes installments or an extra charge

Use the independent [installment comparison](offer.md) for this case. It replaces one original bill with the full quoted schedule, using a single flat fee. It cannot be combined with the free split above. The main comparison uses the latest refund date. The [separate deposit test](offer.md#how-amount-and-date-interact) can vary the amount and date for both schedules. A one-page printout from this dialog contains only the terms and a written question. Printing the main calendar exposes the private plan.

## Practice data and GradBuddy

The saved fictional [request](../src/gradbuddy.js) uses an off-campus Economics student in Minnesota. The observed annual example on 2026-12-26 used version 2026.11.09. Tuition and fees ($18,975), housing and food ($17,284), plus other costs ($3,693) sum to $39,952. Subtract estimated grants ($26,280) and a family contribution ($2,500) to get $11,172 before financing. The school's [published budget](https://onestop.umn.edu/finances/costs/cost-attendance) can differ.

For one **invented exercise**, suppose two equal terms, unrestricted grants and no additional charges before a refund. Half the positive excess of grants over tuition and fees, rounded down to a cent, is $3,652.50 here. The dates and cash flows come from [examples.js](../src/examples.js). These assumptions are never applied to a personal plan automatically. The live example can change with the service.

Through October 1, adding a second $900 rent payment makes the bills $2,320. Starting cash of $980 already includes any family assistance available at move-in. The minimum usable funding for the total is $1,340. That threshold is independent of the annual estimate. A timing change can cover the late-date $1,340 scenario. With $1,339.99, there will always be at least one cent missing.

## Privacy

The planner works in the tab's memory. Undo holds the previous plan in memory even after opening an example. Save what you need and reload to clear the application state before sharing this device. Each fee-free proposal remembers a separate reply across language changes and reopening. Editing or replacing the plan, undoing a plan change or reloading clears the drafts. JSON stores the original ledger and, for an unedited exercise, its case identifier and any necessary annual example figures. The app validates file size (64 KiB), exact fields, real dates, integer tokens, duplicate keys and example consistency. Imported sponsor figures remain labeled unverified. CSV exports the selected table. Drafts are editable and separate. Inspect labels, longer reports and downloaded files before sharing. Neither JSON nor plain text is encrypted.

The optional refresh uses a fixed body and only accepts a cancellation signal from the caller. It omits credentials and referrer and rejects redirects. The service receives normal network metadata such as an IP address. Its temporary planner link and explanation are kept out of saved plans. The site host and any links you choose to open have their own policies. Exact details are in [gradbuddy.js](../src/gradbuddy.js), [archive.js](../src/archive.js) and [build.mjs](../tools/build.mjs).

## Checks you can rerun

Use `npm run verify` after `npm ci --ignore-scripts`. Then use `npm run compare` for a slower deterministic test. [reference.mjs](../tests/reference.mjs) builds a separate event list, sorts by day and sign and tries every allowed amount and date for zero, one or two requests on small synthetic calendars. It uses no interval maxima or pruning. It checks optimum terms for a selected arrival, the best residual, every arrival point, unchanged totals and the one-unit and one-day tests.

With seed 112909 the run covers 100,000 calendars, 10,411,791 candidate schedules, 415,288 arrival dates and 24,004 boundary checks. Each generated plan has 2–5 entries, amounts of 1–6 units per entry and extensions up to 5 days. The counts are reproducible checks of this bounded model. They do not measure student impact or real-world approval rates. For a manual exercise, [open the practice guide](guia.md).
