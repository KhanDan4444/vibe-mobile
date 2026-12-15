---
target: sales phone UI
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/home/daniel/vibe-mobile/app/(sales)/_layout.tsx"
target_fingerprint: "sha256:6c8b9e023a57414a10d3f61e19268e41c081d71b3f9bf9a3d573c884ec310216"
target_path: /home/daniel/vibe-mobile/app/(sales)/_layout.tsx
timestamp: 2026-12-15T15-56-12Z
slug: app-sales-layout-tsx
---
Method: dual-agent (A: 2c810d8b-dafa-4e29-93d1-8b060f449a75 · B: e8ef0967-bbac-4826-85bd-2a04b759173d)

# Sales phone

**29/40 · Good.** Dashboard, Register gym, and Revenue now share one system: a lead panel, wrapping chips, and the member stepper. The remaining confusion is scope. This month is the large number, and the two tiles under it are the lifetime cuts, with no word that says so.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of system status | 3 | The stepper, the selected chip, the Paid pill, and retry are clear. The large number is only labeled with the period. |
| 2 | Match system / real world | 3 | Signup cut, renewal cut, Paid to Niku, and the 50/10 sentence match the job. |
| 3 | User control and freedom | 3 | Back and Continue, period chips, search, and pull-to-refresh are all here. |
| 4 | Consistency and standards | 3 | Dashboard and Revenue use the same panel, the same gym card, and the same chips. The panel corner is a gym count on Dashboard and Paid to Niku on Revenue. |
| 5 | Error prevention | 3 | Each register step checks before it continues. A salesperson still cannot mark a payout. |
| 6 | Recognition rather than recall | 2 | The dashboard panel is this month. The Signup cut and Renewal cut tiles under it are lifetime, and the tiles do not say that. |
| 7 | Flexibility and efficiency | 3 | Search, filters, a custom date range, and a tap through to payment history cover this job. |
| 8 | Aesthetic and minimalist design | 3 | The panel replaced the clipped row and the stretched third tile. The dashboard then repeats those same two cuts in the tiles. |
| 9 | Error recovery | 3 | A failed register returns to the step that failed. Empty filters and search misses use different copy. |
| 10 | Help and documentation | 3 | The opening sentence states the 50% then 10% deal. Trial and unpaid copy say when the signup cut starts. |
| **Total** | | **29/40** | **Good** |

## Design specificity

The three tabs are written for this job. The dashboard opens with the real rates. The gym card keeps the phone on its own line, shows what the gym paid Niku, and puts the Paid pill only on a cut above 0. Register gym uses the same three steps as admin, with the member enroll stepper. Revenue leads with the cut for the period and keeps Next renewal off that number except on All time, where the caption says it is not money already earned. The tile chrome is the gym app’s. That reuse is right. The gap is that two time scopes sit on one dashboard without names.

Deterministic scan: `impeccable detect` exited 0 and returned no findings on the dashboard, revenue, register, the gym card, or the stepper.

Visual overlays: none. These are React Native screens. There is no page to inject into. The photos on the phone are the previous build.

## Overall impression

This is a coherent sales home. The large number is finally the cut, the chips stay on the screen, and register moves one step at a time. The single biggest opportunity is to name the scope of each number, so This month and the lifetime tiles cannot be read as the same fact.

## What’s working

- The dashboard panel states This month in the primary text color, with the signup and renewal lines under it. A real 0 stays dim and says “No renewal yet.”
- The gym card reads in one pass: name, phone, owner and city, plan and end date, then the money rows. The green pill is only on a cut that was paid.
- Register gym is Gym & owner, Plan, then Payment, with Back and Continue. Free Trial is a plan choice. Skipping payment says the signup cut starts when the gym pays Niku.

## Priority issues

**[P1] This month and the lifetime cuts sit on one screen without names.**
The panel uses this month’s cut. The Signup cut and Renewal cut tiles use the lifetime totals. Their captions say “50% of 6,000 ETB,” which is the base, not the words “All time.” With one payment this month, both numbers are 3,000 ETB. After the gym pays again, they will diverge and look like a mistake.
Why it matters: the salesperson will treat the two 3,000s as one number, or distrust the screen when they stop matching.
Fix: put “All time” on the two tiles. Keep “This month” on the panel.
Suggested command: /impeccable clarify

**[P2] The large number is not named as the cut.**
The panel label is the period: “This month.” The lines under it say where that money came from. On Revenue, Paid to Niku sits in the corner, so a first glance can assign the large 3,000 to the gym’s payment and the corner 6,000 to the cut.
Why it matters: the screen exists to answer “what did I earn?” The label answers “when?”
Fix: the panel label is “Your cut,” and the period stays as the line above it.
Suggested command: /impeccable clarify

**[P2] Amharic is set in widths chosen for short English.**
The stepper labels are 11px across three columns. “ጂም እና ባለቤት” is the first one. Money-row labels are one line beside the amount and the pill. “ለንቁ የተከፈለ” and “የምዝገባ ድርሻ” are the rows that get cut.
Why it matters: the words that distinguish the three amounts are the ones that disappear.
Fix: one current-step title above the form, and money labels that wrap onto a second line.
Suggested command: /impeccable adapt

**[P3] The phone number on the card is not part of search.**
The placeholder says gym, city, or owner, and the filter matches those. The number is the second line of the card.
Why it matters: a salesperson who has the number from a call cannot find the gym by typing it.
Fix: include the phone in the search string, and say so in the placeholder.
Suggested command: /impeccable clarify

## Persona red flags

**Salesperson on the phone, between visits.** They can see the month’s cut, the Paid pill, and the gym’s phone. The two tiles under the panel repeat 3,000 ETB with a percent caption, so the lifetime total and this month look like duplicates until a second payment exists.

**Someone reading Amharic.** The rate sentence and the step copy are translated. The stepper’s three short labels and the one-line money labels are the places the longer words get cut. The username rule is shown, and it still requires Latin letters.

## Minor observations

- Revenue’s quick chips are This month, All time, Today, This week, then More. All time sits in the middle of the calendar chips and is also the switch that shows Next renewal.
- A filter with no gyms says “No gyms in this group.” There is no button that returns to All.
- Plan options in the register picker print the price as digits plus ETB, while the rest of the app uses the shared money format.
- The phone photos from 5:22 are the previous build. This score is the project as it stands now.

## Questions to consider

- Should the two dashboard tiles say “All time,” or should they switch to the same month as the panel?
- Is the large number “Your cut,” with Paid to Niku kept in the corner?
- Should the stepper show only the current step’s name, so Amharic is not squeezed into three columns?
