---
target: sales dashboard
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/home/daniel/vibe-mobile/app/(sales)/index.tsx"
target_fingerprint: "sha256:d880f1e4d10e64d41ea4ec84df47fcabbd80084ba67f07a6d71ed17d938e973b"
target_path: /home/daniel/vibe-mobile/app/(sales)/index.tsx
timestamp: 2026-12-15T14-31-57Z
slug: app-sales-index-tsx
---
Method: dual-agent (A: 39e034ad-635f-4107-ac98-f40ff54d193d · B: c513cc07-c32d-41e3-879f-38926165170f)

# Sales dashboard

**28/40 · Good.** The screen already answers the salesperson’s question: New Rise paid Niku 6,000 ETB, the signup cut is 3,000 ETB and is Paid, the renewal cut is 0. Two labels are cut off on a phone-width screen, and the earned amounts are painted in the empty-state color.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of system status | 2 | “Due soon · 3 days” is sliced to “Due soc”, and the month line dies at “3,000 ETB from signups · 0 …”. |
| 2 | Match system / real world | 3 | Signup cut, renewal cut, Paid to Niku, and the 50/10 sentence match the job. “10% of 0 ETB” and “Ends 09-03-27” do not. |
| 3 | User control and freedom | 3 | Filters, search, pull-to-refresh, and the three tabs are all here. The clipped chips are a visibility problem. |
| 4 | Consistency and standards | 3 | Tiles, chips, and the Paid pill match the rest of the phone app. Every caption is success green, including the zero. |
| 5 | Error prevention | 3 | The pill is read-only. A salesperson cannot mark a payout from this screen. |
| 6 | Recognition rather than recall | 2 | Expired is off-screen with no scroll hint, so the filter set has to be remembered. |
| 7 | Flexibility and efficiency | 3 | Search, five filters, and a tap through to payment history cover the job for this book of gyms. |
| 8 | Aesthetic and minimalist design | 3 | The 2×2 grid and the stacked gym card are calm. The broken chip and the ellipsis are the mess. |
| 9 | Error recovery | 3 | A failed load can be retried. An empty filter says “No gyms in this group.” A search miss says “No gyms match your search.” |
| 10 | Help and documentation | 3 | The opening sentence states the 50% then 10% deal. It does not say the green pill is the payout. |
| **Total** | | **28/40** | **Good** |

## Design specificity

The words and the gym card are written for this job. “You earn 50% the first time a gym pays, then 10% each time it pays again,” then Signup cut, Renewal cut, Paid to Niku, and a Paid pill only on the 3,000 that was actually paid. That is the product. The tile chrome, the chip row, and the search field are the same parts the gym app already uses, which is the right call for one phone product. The missed character is hierarchy: Gyms “1” is the loud teal number, and the money the screen exists to show is quieter.

Deterministic scan: `impeccable detect` exited 0 and returned no findings on `app/(sales)/index.tsx`, `SalesGymCard.tsx`, `MetricStatCard.tsx`, and `FilterChip.tsx`. No false positives to drop.

Visual overlays: none. The screen under review is a physical Android photo. There is no page to inject into.

## Overall impression

This is a finished one-gym home screen with two width bugs in the middle of it. The gym card is the best part: phone on its own line, owner and city on the next, then three full-width money rows, with the green Paid pill only on the signup cut. The single biggest opportunity is to stop clipping the filter row and the This month caption.

## What’s working

- The subtitle states the real rates, and “50% of 6,000 ETB” lets the salesperson check the signup math on that tile.
- The gym card reads in one pass. Renewal cut 0 has no fake status. Signup cut 3,000 has a green Paid pill.
- The tab bar is Dashboard, Register gym, Revenue, in the thumb zone, with labels.

## Priority issues

**[P1] The filter row is cut off mid-word.**
The chip label is “Due soon · 3 days”. On this phone it renders as “Due soc”. Expired is off the right edge. The row hides its scrollbar, so the edge looks like a broken word.
Why it matters: Due soon is the list a salesperson opens the app to work. With the current book that count is 0, and the word is still sliced. Amharic “በቅርብ የሚያልቅ · 3 ቀን” is longer and will cut the same way.
Fix: Drop the horizontal scroller. Wrap five short chips (All, Trial, Active, Due, Expired) and keep the counts. Put “within 3 days” on one line under the row only while Due is selected.
Suggested command: /impeccable layout

**[P2] This month hides the split the caption was added to show.**
The tile says 3,000 ETB, then “3,000 ETB from signups · 0 …”. The caption is one line inside a half-width card, and the string is “3,000 ETB from signups · 0 ETB from renewals”.
Why it matters: Signup cut and This month are both 3,000 ETB. The caption is what tells them apart, and it is the part that gets cut.
Fix: Two short lines, “3,000 signups” and “0 renewals”, in the muted text color. Keep green for the Paid pill.
Suggested command: /impeccable clarify

**[P2] The earned amounts are styled as empty.**
`MetricStatCard` does `Number(value) || 0`. `Number("3,000 ETB")` is not a number, so Signup cut, Renewal cut, and This month all take the zero color. Gyms “1” stays teal because it is a real number. On the photo the 3,000 and the 0 are the same gray, and the gym count is the loudest figure.
Why it matters: The number they opened the app to check looks like a placeholder.
Fix: Decide the quiet style from the raw amount. A positive cut uses the primary text color. Only a real 0 uses the dim color.
Suggested command: /impeccable colorize

**[P3] “10% of 0 ETB” states a base that does not exist.**
The renewal tile is already 0 ETB. The green caption repeats the rate against nothing.
Why it matters: It reads as a formula error. The 10% belongs in the subtitle, which already says it.
Fix: When the later-payment base is 0, the caption is “No renewal yet”. Show “10% of …” only once a later payment exists.
Suggested command: /impeccable quieter

## Persona red flags

**Salesperson on the phone, checking one gym between visits.** The answer is on the screen: 3,000 paid, renewal still 0. The thumb is on the tab bar while Due soon is sliced at the right edge, so they will not discover the rest of the row. The two 3,000s are easy to treat as one number once the month line ellipsizes.

**Jordan, first time opening the app.** The first sentence explains the deal, which is the right help. The green word Paid sits on Signup cut, and “Paid to Niku” is a different row, so a first read can merge “the gym paid” and “I was paid”. “Ends 09-03-27” asks them to decode day, month, and year.

**Sam, TalkBack and a longer language.** The gym control’s accessible name is the gym name alone, so the cut is easy to skip. Chip labels do not shrink, so Amharic is cut mid-word. The money is dim gray on a dark card, which is the lowest-contrast text on the figures that matter.

## Minor observations

- The license line is “Quarterly · Active · Ends 09-03-27”. A written month would be easier to scan.
- Search matches gym, city, and owner, which is what the placeholder says. The phone number on the card is not part of that search.
- If any gym is due within 3 days, the screen selects that chip on its own. On this photo the count is 0, so All stays selected. Selecting a chip that is still off-screen would hide the list with no selected chip in view.
- Stat icons are the same teal on every tile, including the zero.

## Questions to consider

- If Due soon is the work queue, should it be a line under the tiles (“2 gyms end within 3 days”) instead of a fifth chip?
- Should This month be the large number, with Gyms as the quiet count beside it?
- When renewal is 0, is the useful caption “No renewal yet” or the rate they will earn next time?
