# Trip Planner — Tasks

> **When:** Week 5, with updates in Weeks 6–8 · **Owner:** Delivery Lead
>
> **Approved on:** 11/16/2026  · **by:** Delivery Lead KL · Architecture Lead MR · Product Owner MM

This task list follows the Trip Planner specification, build plan, and Data & API Design. Each task includes a requirement reference and a clear way to verify the result. The team will review the draft before the Week 6 build.

## 1. Task List

| ID | Task | Priority | Traces to (R# / ADR) | Depends on | Done when | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T0 | Set up the Vue app using the collection-template starter | P1 | ADR-00 | — | The starter pages open in a browser without errors in the console. | Done |
| T1 | Prepare simulated data for users, trips, destinations, days, and activities. Note: use sample user for created trips until T2. | P1 | ADR-00, R1, R3, R4, R5 | T0 | `data.js` can save and load a sample trip with its destinations and activities. | Done |
| T2 | Create the welcome page and simulated email login/account creation | P1 | ADR-01, R5, R12 | T0, T1 | Users can open `/welcome` and enter an email on `/welcome/login` to either login or be prompted to create a new account without a password. | Done |
| T3 | Create the My Account page and logout behavior | P1 | R13, R14, ADR-04 | T2 | A logged-in user can open `/myaccount` and see their email. Logging out removes the logged-in state, and the logout link is available to logged-in users. A logged-out user who directly visits `/#/myaccount` is redirected to `/welcome/login`. | Done |
| T4 | Create My Trips page | P1 | R5, R8, ADR-02 | T1, T2 | `/mytrips` shows saved trips, with the nearest upcoming trip first. | Done |
| T5 | Build the new-trip form | P1 | R1 | T1, T4 | A trip named “NYC 2027” with dates January 15–21, 2027 can be saved and appears on My Trips. | Done |
| T6 | Validate required trip details before saving | P1 | R2 | T5 | A trip with missing start, end date, or title does not save, and the missing field is highlighted. | Done |
| T7 | Create the detailed daily itinerary view | P1 | R4, ADR-03 | T1 | A user can click on a trip card to open `/mytrips/:id` and view each day of the trip in separate cards | Done |
| T8 | Create button to add destinations with start and end dates. | P1 | R3, R15, ADR-05 | T5, T6, T7 | Manhattan (January 15–17) and Buffalo (January 18–21) appear on the appropriate day cards for a trip that starts January 15 and ends January 21. | Done |
| T9 | Create button to add activities to the selected itinerary day | P1 | R4 | T7, T8 | “Empire State Building Tour” added to January 16 appears under January 16 after saving. | Done |
| T10 | Load saved trip details when users return | P1 | R5 | T4, T7, T8, T9 | Reopening a trip shows its saved name, dates, destinations, days, and activities. | Done |
| T11 | Handle save errors without losing entered information | P1 | R6 | T5, T9 | Failure to save displays an error message, preserves the entered information, and allows user to retry | Done |
| T12 | Warn users before leaving with unsaved changes | P1 | R10 | T11 | Leaving a page after making changes asks whether to save or discard them. | Done |
| T13 | Verify page loading performance | P1 | R8 | T4, T10 | Browser tests show the My Trips and trip-details pages each load in under 10 seconds. | Done |
| T14 | Conduct prototype test on 4+ users | P1 | R7 | - | At least 3 of 4 users complete the trip-planning task without assistance. | In-Progress |
| T15 | Support edits to trips and activities | P2 | R9 | T10 | Changing a trip's end date from January 21 to January 22 is still saved after reopening the trip. Deleting a destination removes it from the itinerary. Clicking and dragging activities moves them within a day card. Activities can be added or removed from each day card. | Done |
| T16 | Implement and test the undo feature for trips and activities | P2 | R11 | T15 | After deleting or making changes to a trip or activity, Undo stays available for at least 10 seconds and restores to the previous version of the edited item when clicked. | Done |

**Status note:** Statuses are provisional until the team confirms development progress. Update any task already in progress or completed before approval.

## 2. Cross-Check (Week 5)

The table traces each P1 requirement from the Specification to the Data & API Design, the Plan, and the proposed development tasks.

| Req ID | Data & API (entity / endpoint) | Plan (ADR / screen #) | Task(s) |
| --- | --- | --- | --- |
| R1 | Trip; `POST /v1/trips` | Screens 1, 5; ADR-00 | T1, T5 |
| R2 | Trip required fields; validation error (400) | Screen 5; screen 9 also handles errors | T6 |
| R3 | Destination; `POST /v1/trips/{id}/destinations` | Screens 1, 5, 6, 7 | T1, T8 |
| R4 | Day and Activity; endpoints for adding days and activities | Screens 1, 6; ADR-03; screen 7 needs R4 listed | T1, T7, T9 |
| R5 | User and Trip; `GET /v1/me`, `/v1/trips`, `/v1/trips/{id}` | Screens 1–4, 6; ADR-01, ADR-02 | T1, T2, T4, T10 |
| R6 | Save-error message and retry handled in the app | Screen 5; screen 9 is currently P2 | T11 |
| R7 | Simulated login; `POST /v1/login`; usability test | Screen 3; ADR-01 | T14 |
| R8 | Trip-list and trip-detail data; browser loading test | Screens 4, 6 | T13 |
| R10 | Unsaved-change warning | Screens 5, 6, 8, 9; ADR-06 | T12 |
| R12 | User; `POST /v1/users` | Screen 3; ADR-01 | T2 |
| R13 | User email display; My Account page | Screen 10; ADR-04 | T3 |
| R14 | Logged-out redirect from `/#/myaccount` | Screen 10; ADR-04 | T3 |
| R15 | Destination dates within the trip range | Screens 6, 7, 9; ADR-05 | T8 |

**Result:** All 13 P1 requirements (R1–R8, R10, R12–R15) have proposed task coverage.

### Cross-check findings

1. **Database choice:** The Plan leaves the database blank in ADR-00. The Data & API Design says PostgreSQL through Supabase, but also says the backend is simulated. The team should confirm whether Supabase is only the intended future database or part of the Week 6 implementation.
**Resolved 12/01/26 KL**
2. **Activity date in R4:** The Specification says an activity added to January 16 appears on January 17. The Spec owner should confirm the intended date and update the acceptance test. **Resolved 11/25/26 KL**
3. **Itinerary layout:** ADR-03 says to use daily cards, while the screen description mentions a vertical timeline. The Plan should use consistent terminology for the selected layout.
**Resolved 12/01/26 KL**
4. **Save errors:** R6 is P1, but the separate Error Screen is listed as P2 in the Plan. Save-failure handling must remain in the P1 build even if a separate error screen is deferred.
**Resolved 12/01/26 KL**
5. **Activity screen:** Screen 7 is for adding destinations *and* activities, but only lists R3. It should also reference R4 if it handles activities.
**Resolved 12/01/26 KL**
6. **Login requirement:** The Plan includes simulated email login, but the Specification doesn't list login as its own requirement. The team should clarify whether login is a supporting design decision or needs an explicit requirement.
**Resolved 12/01/26 KL**
7. **Approvals:** The Architecture Lead approval is still blank in the Plan and Data & API Design. The Tasks document also needs team approval.
**Resolved 12/01/26 KL**
8. **Usability testing:** R7 needs results from at least four testers. The task should remain open until the results are recorded.
**Resolved 12/01/26 KL**
9. **Required destination details:** R2 lists destinations as required for saving, while R1 allows users to create a trip before adding destinations. The team should clarify at which stage destination details become mandatory.
**Resolved 12/01/26 KL**
10. **Editing and Undo:** The P2 tasks must retain the specified unsaved-change warning and 10-second Undo behavior.
**Resolved 12/01/26 KL**

## 3. Gap Log (Weeks 6–7)

Complete this section during Weeks 6–7 when build or testing results identify unclear or missing instructions.

| What the agent got wrong or guessed | Which document & section caused it | Fix applied | Fixed in re-run? |
| --- | --- | --- | --- |
| Unclear implementation boundary in T1: create trip requires User ID, but login behavior associated with T2. | tasks.md Section 1: Task List | Added note to T1 to associate created trips with a sample user until T2. | Yes |
| Unspecified behavior for known email when logging in | tasks.md Section 1: Task List | Included R12 in specification.md and new API Endpoint for R12 in data-api-design.md | Yes |
| Agent displayed logged-in user email at top of page in navbar | Agent assumption not specified in documents | Created ADR-04 in plan.md | Yes |
| Failure to save triggers not specified in order to complete T11 | tasks.md Section 1: Task List | Changed "Done When" condition to be more specific | Yes |
| Destinations appeared at the top of the trip and not within the day cards | specification.md and plan.md | Created R15 and ADR-05 to clarify the role of destinations in the application | Yes | 
| When editing trip dates, agent didn't know what to do with day cards and destinations | tasks.md T15 | Added ADR-06 to clarify | Yes |


## 4. Build Notes (Week 8)

- **Live URL:**  https://klulgjur.github.io/Team3-Project/#/welcome
- **Simulated:** 
| Requirement | How it's simulated |
| --- | --- |
| R1, R3-5, R9, R11 | Backend is simulated in the browser. Data is stored locally so users an access later |
| R12-14 | User login and account creation are simulated using email and no password. This data is stored locally |
- **Not built:** N/A

## SVC Self-Check

- [x] **Simple:** Each task begins with an action and includes a verifiable completion check. The team should confirm that every task is small enough to finish within one day.
- [x] **Valuable:** Every task links to a requirement or architecture decision.
- [x] **Complete:** All 13 P1 requirements have proposed tasks. The cross-check findings are resolved and the Tasks document approval is recorded in the header.
