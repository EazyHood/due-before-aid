# Due Before Aid

**Can you finish move-in week with $960 and still miss rent?**

On August 25 you have $980. The deposit takes $300. By September 1 you owe $900 in rent. The books cost another $80 two days later. Groceries take $140 on September 12. The $1,400 university refund might reach your bank on August 31, or as late as September 8.

**1.2.0** · [Planner](https://eazyhood.github.io/due-before-aid/) · [Test the installment offer](https://eazyhood.github.io/due-before-aid/?exercise=offer) · [Class exercise](https://eazyhood.github.io/due-before-aid/workshop.html) · [Guía en español](guide/guia.md) · [Checking an installment offer](guide/offer.md)

For offline use, extract [the kit](https://github.com/EazyHood/due-before-aid/releases/tag/v1.2.0) and open `index.html` or `workshop.html`. The same pages are under `docs/` in the source tree.

![Move-in week in the browser, with the latest arrival selected](guide/calendar.jpg)

## Before showing the answer

[Open the three-question class exercise](https://eazyhood.github.io/due-before-aid/workshop.html) or open `workshop.html` in the extracted kit. Predict the shortfall, choose a rent split and test a smaller refund. Check the reasoning in English or Spanish. Print a fresh worksheet before selecting answers. The sheet uses only fictional data and keeps responses in the page.

## A one-minute experiment

1. Drag the refund date back to **August 31**. The bills are covered. Move it to **September 1**. There is a $220 gap. The calendar assumes that bills hit before deposits become spendable on a given day.
2. Select **September 8**. Counting the books, the gap grows to $300. Open **See a possible split**. Under the fictional terms, ask whether $600 of rent can be paid on September 1 and $300 on September 9. Paying everything still leaves $960 after groceries.
3. Choose **Try a counteroffer**. Defer just $299.99 and September 3 falls short by one cent. Bring the proposed $300 payment forward by one day and a deposit that afternoon cannot cover it that morning.
4. Compare both schedules. Open **Draft a request** to review text for that bill alone. Nothing gets sent. Keep the original deadline unless the payee agrees in writing.

Now try **Examples → Two due dates**. The two requests depend on each other. Decline either one, then both. For **Still short**, even the most generous allowed timing leaves $190 missing.

## A charge that changes book day

In **Move-in week**, choose **Compare installments**. The fictional offer divides $900 into $580, $160 and $160 and adds $25 on September 1. On September 3 there is $75 left for $80 books. The student ends with $935 and still misses a payment.

Open **Where is the gap?**, then test a $20 fee. Restore the original terms and try collecting $25 on September 9. Both hypothetical changes cover the bills. The first saves $5. The second keeps the cost unchanged. Preview a question for the payee before printing. Only the terms are on that sheet. Closing the dialog returns printing to the private plan.

The comparison replaces one bill, even a fixed one, under a separate offer. It accepts two to six installments and one fixed fee within the plan’s 366-day window. No offer is approved automatically. Drafts stay in memory for the current plan. See [the worked calculation, privacy notes and proof](guide/offer.md).

## How much has to clear, and by when?

Suppose the payee turns down your fee-free request. Compare the full **$900 on September 1** with the three installments and the $25 fee. In **What if the refund changes?**, select **Original** and then **Offer**. Each button tests the minimum refund on the last day that works.

* **$440 on August 31.** The original calendar works. The installments leave a $25 gap at the last payment.
* **$465 on September 2.** The installments work. The original calendar was already $220 short when rent came due.
* Change $465 to **$464.99**. The last installment misses by a cent. Now try $1,400 on September 3. Even that larger amount comes too late for the books.

Open **Compare daily lows** in the refund test. With $465 on September 2, the installments end at $0. **Installment lows** above the test still traces the original assumption of $1,400 on September 8. The dates next to each heading identify the two cases.

The fee buys two days compared with paying all $900 at once. If the payee accepts **$600 on September 1 and $300 on September 9 with no fee**, the same four bills are covered with just $440 clearing on September 8. Confirm which terms are available before choosing.

Test other amounts and dates without changing the plan. [Check the exact calculation](guide/offer.md#how-amount-and-date-interact) against an independent event walk across 704,232 synthetic scenarios.

## From a year of aid to a day of rent

**College costs** lets a class trace a fixed, fictional [GradBuddy](https://uat.gradbuddy.io/developers) example through an annual estimate and a separate, invented calendar. The saved version works offline. Inspect the request before choosing **Refresh from GradBuddy**. The app can recompute the lesson from a live result without sending any personal plan entries.

Try the two boundary cases through October 1. Usable funds of $1,340 let a timing change work. With $1,339.99 even perfect timing cannot make the final total balance. The API supplies an annual estimate. Only the school and bank can confirm the actual charges, restrictions, recipient, amount and availability of a refund.

## Use it privately

Open `docs/index.html` directly, or extract the kit and open `index.html` in a current desktop browser. The calculation, fonts, examples, reports and artwork are included. The optional sponsor refresh and external links require a connection. A local file may have additional browser restrictions on clipboard or network access.

* Enter one currency per plan, a starting balance and an optional reserve. Use whole units for COP, CLP and JPY in this tool. Enter other amounts with up to two decimals. There is no currency conversion.
* Include all known payments and spendable income. For a fixed bill, leave **I could ask about paying part or all later** unchecked. To test a change, select it, enter 1–60 extra days and specify the minimum due on the original date.
* Save the original plan as JSON before reloading. The selected date, proposed changes and draft are temporary. Download the visible dates as CSV or use the print views for a paper conversation. Local files, copied text and printouts can expose your information. Keep them private.
* Undo can bring back the previous plan even after opening an example. Save what you need and reload before handing over a shared device. Each fee-free proposal keeps a separate counteroffer in memory. Changing the plan, opening a different plan or reloading clears the drafts.
* No sign-in, tracking scripts or automatic plan storage. The host sees normal page requests. The only optional service request uses the same fixed fictional profile every time. See [data flow and limits](guide/method.md#privacy).

This is a teaching and planning tool. It uses calendar days and only the entered events. The split search assumes no charges. The separate installment comparison accepts one flat fee. It cannot determine aid eligibility, authorize payments or provide individual financial or legal advice.

## Build and reproduce

Use Node.js 22.12 or newer with npm. The release was checked with Node.js 24.16.0 and npm 11.13.0.

```sh
npm ci --ignore-scripts
npm run verify
npm run compare
npm start
```

Open [127.0.0.1:4879](http://127.0.0.1:4879/). To use another port run `npm start -- 4890`. The development server only serves the two built pages. There is no backend to configure. The tests and comparison run without credentials or network calls.

* `verify` runs the unit and integration tests, rebuilds both pages, checks each content policy against its embedded code and styles, and reopens the three sample files.
* `compare` exhausts all permitted dates and amounts for up to two requests **in each of 100,000 small generated calendars**. The reference recalculates events independently. Its counts measure test coverage, never student outcomes.
* [Method, worked example and proof](guide/method.md) · [Rehearsal and manual checks](guide/guia.md) · [Credits and disclosure](CREDITS.md)
* [Calendar](src/calendar.js) → [search](src/split.js) → [counteroffers](src/reply.js) → [reports](src/reports.js). [Sponsor boundary](src/gradbuddy.js) and [practice cases](src/examples.js) are separate from the solver.

Built for Cosmo Hacks 2026, College/University (College+). AI-assisted development and production are described in the credits. Original code is under the [MIT license](LICENSE).
