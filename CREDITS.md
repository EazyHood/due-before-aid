# Sources, licenses and assistance

Due Before Aid is a new individual project for [Cosmo Hacks 2026](https://cosmohacks.devpost.com/), College/University (College+), by [EazyHood](https://github.com/EazyHood).

## What was made for this entry

The project includes the date-by-date balance model, one- and two-bill interval search, proposal checks, editable requests, offline import and export, bilingual interface, teaching examples, the small-case comparison program and the procedural move-in scene. The sample students, payments, windows and terms are fictional. There are no claims of adoption or results in the field.

OpenAI Codex agents were used extensively for research, design, implementation, bilingual writing, debugging, independent review and production, including the Blender scene script, motion graphics and tests. The film uses original instrumental audio generated with OpenAI Sound. The planning calculations use deterministic JavaScript. They do not call a language model. The only optional data service in the app is the public GradBuddy practice example.

The original software and its documentation are provided under [MIT](LICENSE). Third-party fonts and services retain their own licenses or terms. The presentation soundtrack is separate from the software distribution.

Version 1.2.0 adds the installment comparison, the fee and refund tests, the classroom extension and the printable question for the payee, with the same Codex assistance. The original demonstration covers the main calendar, fee-free requests and GradBuddy practice case. The new examples use fictional amounts and dates.

## Data and context

* [University of Minnesota, payment plan](https://onestop.umn.edu/finances/billing-and-payment/payment-plan) and [CFPB, Tuition Payment Plans in Higher Education](https://www.consumerfinance.gov/data-research/research-reports/tuition-payment-plans-in-higher-education/) motivated checking charges and written terms. The $25 fee and the installment dates are invented for the example.

* [GradBuddy developer guide](https://uat.gradbuddy.io/developers) and [Plan API specification](https://plan.gradbuddy.io/openapi.yaml) supply the educational annual-cost example. [The integration](src/gradbuddy.js) includes the exact fictional request and the numeric snapshot. The separate timing exercise, alternate amounts and dates were authored for this project.
* [University of Minnesota, financial aid timeline](https://onestop.umn.edu/calendar/financial-aid-timeline) distinguishes aid applied to a student account from the delivery of a credit balance. Compare the school's [cost of attendance](https://onestop.umn.edu/finances/costs/cost-attendance) with the sponsor estimate.
* [Winthrop University, Money Matters](https://www.winthrop.edu/off-campus-transition/money-matters.aspx) discusses rent due before aid is received and asking about a delay.
* [Northeastern University, Student Refund Requests](https://studentfinance.northeastern.edu/policies-procedures/student-refund-requests/) describes conditions that affect refunds. A student's own institution and agreements govern their actual case.

## Art and tools

The box, books, brass key, paper tag, lamp and plant are modeled procedurally with [Blender](https://www.blender.org/) in [studio.py](tools/studio.py). No external models or texture packs are needed. The static WebP is included with the source. Rendering the scene is optional. For example, with Blender 5.x on your path, run `blender --background --factory-startup --python tools/studio.py -- out.png 1424 112 26 24 still`. This command renders a PNG for inspection. It does not modify the packaged artwork.

The build uses [esbuild](https://esbuild.github.io/) (MIT) and the font packages pinned in [package-lock.json](package-lock.json). Node.js provides the test runner and local server. The built page contains the following Latin web fonts and their full SIL Open Font License texts.

* [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), © 2022 The Bricolage Grotesque Project Authors.
* [Public Sans](https://github.com/uswds/public-sans), © 2015 The Public Sans Project Authors.
* [IBM Plex Mono](https://github.com/IBM/plex), © 2017 IBM Corp. with Reserved Font Name “Plex”.

The live example needs internet access and may change or become unavailable. No endorsement by a school, GradBuddy or any organizer is implied.
