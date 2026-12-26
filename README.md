# Due Before Aid

**Can you finish move-in week with $960 and still miss rent?**

On August 25 you have $980. The deposit takes $300. By September 1 you owe $900 in rent. The books cost another $80 two days later. Groceries take $140 on September 12. The $1,400 university refund might reach your bank on August 31, or as late as September 8.

[Try the calendar](https://eazyhood.github.io/due-before-aid/) · [Usar en español](https://eazyhood.github.io/due-before-aid/?lang=es) · [Offline kit](https://github.com/EazyHood/due-before-aid/releases/download/v1.0.0/due-before-aid-kit.zip) · [Guía en español](guide/guia.md)

![Move-in week in the browser, with the latest arrival selected](guide/calendar.jpg)

## Before showing the answer

[Open the three-question class exercise](https://eazyhood.github.io/due-before-aid/workshop.html) or open `workshop.html` in the extracted kit. Predict the shortfall, choose a rent split and test a smaller refund. Check the reasoning in English or Spanish. Print a fresh worksheet before selecting answers. The sheet uses only fictional data and keeps responses in the page.

## A one-minute experiment

1. Drag the refund date back to **August 31**. The bills are covered. Move it to **September 1**. There is a $220 gap. The calendar assumes that bills hit before deposits become spendable on a given day.
2. Select **September 8**. Counting the books, the gap grows to $300. Open **See a possible split**. Under the fictional terms, ask whether $600 of rent can be paid on September 1 and $300 on September 9. Paying everything still leaves $960 after groceries.
3. Choose **Try a counteroffer**. Defer just $299.99 and September 3 falls short by one cent. Bring the proposed $300 payment forward by one day and a deposit that afternoon cannot cover it that morning.
4. Compare both schedules. Open **Draft a request** to review text for that bill alone. Nothing gets sent. Keep the original deadline unless the payee agrees in writing.

Now try **Examples → Two due dates**. The two requests depend on each other. Decline either one, then both. For **Still short**, even the most generous allowed timing leaves $190 missing.

## From a year of aid to a day of rent

**College costs** lets a class trace a fixed, fictional [GradBuddy](https://uat.gradbuddy.io/developers) example through an annual estimate and a separate, invented calendar. The saved version works offline. Inspect the request before choosing **Refresh from GradBuddy**. The app can recompute the lesson from a live result without sending any personal plan entries.

Try the two boundary cases through October 1. Usable funds of $1,340 let a timing change work. With $1,339.99 even perfect timing cannot make the final total balance. The API supplies an annual estimate. Only the school and bank can confirm the actual charges, restrictions, recipient, amount and availability of a refund.

## Use it privately

Open `docs/index.html` directly, or extract the kit and open `index.html` in a current desktop browser. The calculation, fonts, examples, reports and artwork are included. The optional sponsor refresh and external links require a connection. A local file may have additional browser restrictions on clipboard or network access.

* Enter one currency per plan, a starting balance and an optional reserve. Use whole units for COP, CLP and JPY in this tool. Enter other amounts with up to two decimals. There is no currency conversion.
* Include all known payments and spendable income. For a fixed bill, leave **I could ask about paying part or all later** unchecked. To test a change, select it, enter 1–60 extra days and specify the minimum due on the original date.
* Save the original plan as JSON before reloading. The selected date, proposed changes and draft are temporary. Download the visible dates as CSV or use the print views for a paper conversation. Local files, copied text and printouts can expose your information. Keep them private.
* No sign-in, tracking scripts or automatic plan storage. The host sees normal page requests. The only optional service request uses the same fixed fictional profile every time. See [data flow and limits](guide/method.md#privacy).

This is a teaching and planning tool. It assumes fee-free changes, calendar days and only the events entered. It cannot determine aid eligibility, authorize payments or provide individual financial or legal advice.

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
