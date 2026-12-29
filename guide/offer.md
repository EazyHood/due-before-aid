# The five dollars missing on book day

**Move-in week, in US dollars.** A student has $980 and pays $300 up front for a deposit. Suppose a payee offers to replace the $900 rent bill with three installments. The first is $580 on September 1. Another $160 is due on September 9 and the remaining $160 on September 22. There is a single $25 charge on September 1. These are invented terms for a class exercise.

[Open the installment example](https://eazyhood.github.io/due-before-aid/?exercise=offer) or open `index.html` from the extracted kit and choose **Compare installments**. With a $1,400 refund available at the end of September 8, both the original and the new schedule finish above zero. Both run short earlier.

| Morning of the event | Amount before payments | Payments | Low | Balance after credits |
|---|---:|---:|---:|---:|
| Aug 28 | $980 | $300 deposit | $680 | $680 |
| Sep 1 | $680 | $580 and $25 | $75 | $75 |
| Sep 3 | $75 | $80 books | −$5 | −$5 |
| Sep 8 | −$5 | None | −$5 | $1,395 |
| Sep 9 | $1,395 | $160 | $1,235 | $1,235 |
| Sep 12 | $1,235 | $140 groceries | $1,095 | $1,095 |
| Sep 22 | $1,095 | $160 | $935 | $935 |

Open **Where is the gap?** to see the books. A negative projection measures an uncovered bill. A bank might decline a payment. The tool has no access to an account.

* **Try a fee of $20**. This gives exactly $80 for the books. A fee of $20.01 leaves one cent missing. The final balance with a $20 fee is $940.
* **Restore previous terms**, then **Try Sep 9, 2027**. The original $25 is charged a day after the refund. The full fee still costs $25. The timing changes and the closing balance stays $935. On September 8 itself the charge still comes before the credit.
* The original terms of the installment offer would work if the refund were already spendable by the end of September 2. This is a deadline implied by the calendar. It cannot predict the deposit date.

## Would you pay $25 for two more days?

Suppose the payee declines a fee-free split. The comparison starts with $900 due in full on September 1. If the payee instead agrees in writing to $600 on September 1 and $300 on September 9 with no fee, even $440 clearing on September 8 works. The $680 available before rent covers $600 and $80 for books. The $440 then covers $300 and $140 for groceries.

Use the original four bills, with no October rent and no reserve. Reset the example to the original $25 charge on September 1. In **What if the refund changes?**, vary the single spendable deposit from August 31 through September 8. The **Original** and **Offer** buttons jump to the two boundaries. The calendar above still uses the original $1,400 deposit on September 8.

| Usable refund and date | Original rent | Three installments and $25 |
|---|---:|---:|
| $440 on Aug 31 | Covered, ends at $0 | $25 short on Sep 22 |
| $465 on Sep 2 | $220 short on Sep 1 | Covered, ends at $0 |
| $464.99 on Sep 2 | $220 short on Sep 1 | One cent short on Sep 22 |
| $1,400 on Sep 3 | $300 short on Sep 3 | $5 short on Sep 3 |

Without a refund the original calendar first goes below zero on September 1. It ends $440 short. The offer first goes below zero on September 3 and ends $465 short. In **this example** the lowest point without the refund is the end of each calendar. An income payment later in the month can put the low much earlier.

The bars use the same dates in both rows. Solid dates cover all entered bills and keep the reserve at the tested amount. The stripes mark a gap. The moving black marker indicates the selected date. There is no probability model. With a single possible day, the app shows the two results directly.

Use the arrows next to the slider to step one day at a time. Expand **Compare daily lows** in the test to follow both schedules with the selected deposit. Each row compares the lowest balances before credits and the closing balances after credits. For $465 on September 2 the installments finish at $0. **Installment lows** above the test still uses $1,400 on September 8 and shows $935 at the end. Both tables identify the exact deposit they use.

The upper comparison, the main planner, saved plans and the printed question do not change when you test a different refund. The test stays with the bill while you work on it. Reset the test to restore the original amount and latest date. With the refund set to zero in the main plan, there is no test panel.

## Enter an actual quote

1. Enter all bills, available funds, spendable credits and the reserve to protect in the main planner. Cover the entire period through the last date under discussion. Include ongoing expenses and avoid counting the same charge twice.
2. Open **Compare installments**. Only bills with at least two minor units appear. Choose one. List two to six positive installments in date order. A same-day pair is combined in the daily low. **Fill last amount** puts any positive remainder into the final row. The installments must equal that bill exactly.
3. Enter a single flat additional charge, with its collection date. Enter zero for a waiver. A zero fee uses the first installment date to illustrate fee capacity. Enter the principal portions without the separate charge. If a quote bundles fees you cannot separate, or requires interest, contingent penalties or multiple fees, this calculation cannot reproduce it. Check your written terms first.
4. Use **See comparison**. The two columns in the main result test the full refund on the latest date in the window, even when the slider shows another date. The daily trace includes payments on each side of a year boundary. **Preview a question for the payee** shows exactly which terms the page will print. Use **Print this question** while the comparison is open. After you close it, printing the main calendar includes your private plan. Check browser print headers for file paths. There is no send action.

This independent offer replaces one bill in full, including a fixed bill. It does not combine with other trial splits or apply the limits used to search for a fee-free request. It cannot grant permission. Unless the payee agrees in writing, keep your original terms. Confirm restrictions, cutoff times, any separately billed amount, automatic collections, consequences of missed payments and possible changes in the balance. This is a planning exercise.

A draft per bill survives closing the comparison. Each bill keeps one step back from a quick fee change until you manually edit that draft. Editing or replacing the plan, undoing a plan change or reloading clears the drafts. JSON and CSV do not contain installment drafts. **Clear** resets the selected draft. **Reset example** is available for the fictional September rent in Move-in week. You can also print the question using the browser shortcut with a complete comparison open. A printout still contains dates and amounts.

## How to check the calculation

[The offer calculation](../src/offer.js) walks the original ledger once, removes exactly one debit and adds the listed principal payments and charge before each day's credits. It allows up to 32 original entries and 366 calendar dates from the start. A later final installment extends the calculation within that window. Every step uses integer minor units. The offer leaves the original ending balance lower by exactly the fee.

For day `t` let `h[t]` be the daily low **without** the fee minus the reserve. With a fee `F` on day `k` the available margin is unchanged before `k` and becomes `h[t] − F` from `k` onward.

* If any `h[t]` is negative, even a waiver leaves a shortage. The application shows the remaining gap without the fee.
* Otherwise the greatest fee the calendar can absorb on `k` is the smallest `h[t]` from `k` through the end. The form still limits each input to 100,000,000,000 minor units.
* If the proposed fee does not fit, keep its amount and look for the last date with `h[t] < F`. The first day after that date is the earliest later collection that works, provided it is inside the 366-day window and the final balance protects the reserve. A credit on the last event day can make the following morning work. This assumes no extra events through that new date.
* Remove the refund from the lows after it posts. If the resulting calendar already covers the reserve on every day, all refund dates work. Otherwise a sufficient refund must clear strictly before the first uncovered day. If even having the entire refund ahead of time cannot cover the deepest deficit, no date in the window suffices.

[The independent checks](../tests/offer.test.mjs) replace the bill by sorting individual signed transactions. They check each fee from 0 through 39 minor units in 4,000 small calendars, covering more than the maximum possible available money in those cases. They enumerate all allowed refund dates and fee delays through the day after the last possible event. They also test the last day of the window, leap days, multiple currencies, six payments, private print content and the one-cent boundary. These are synthetic tests.

### How amount and date interact

The [refund test](../src/refund-test.js) removes the original deposit from the rows **after** it clears. Let `N` be the largest nonnegative gap to the reserve on that calendar with no refund and `B(d)` the largest such gap through the morning of date `d`. A payment of `A` available after that morning leaves the following gap.

```text
max(B(d), N − A)
```

All earlier lows are unchanged. All later lows improve by exactly `A`. If the largest gap is already in the first group, the first term wins. On a tie the earlier date wins. This explains both the gap and the day to check. When there is a positive need, coverage requires **both** at least `N` and a deposit strictly before the first short day without a refund. These tests use the original and quoted schedules independently. No date or amount outside the entered window and the tool's amount limit is offered as a preset.

[An independent test](../tests/refund-test.test.mjs) reorders signed events and walks each candidate calendar from the start. On 2,048 seeded small calendars the test checks all 36 amounts from 0 through 35 minor units on every permitted date in both schedules. That is 704,232 simulated cases, including comparisons of the date of the deepest gap and ending balances. Additional fixtures cover a full 366 days, same-day income, a leap day and a one-cent difference.

## Why ask for the fee?

The [University of Minnesota](https://onestop.umn.edu/finances/billing-and-payment/payment-plan) describes a separate enrollment cost and circumstances in which installments can change. The [Consumer Financial Protection Bureau](https://www.consumerfinance.gov/data-research/research-reports/tuition-payment-plans-in-higher-education/) describes potential risks in tuition payment plans. The two sources motivated the question. All amounts in the example are fictional. The calendar does not reproduce any institution’s policy.
