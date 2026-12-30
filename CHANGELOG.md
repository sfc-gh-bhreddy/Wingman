# Changelog

## 2026-12-30
- **What:** ASE Coverage now includes open opportunities as rows in the main table, next to each account's other rows: open Negotiation / Deal Imminent / Deal Review opportunities in Comm East and Comm West expected to close within 30 days (overdue included), New Business by default with checkboxes to hide them or include renewals and other types. The Quarter column shows "Open opp · stage", Cap1 ACV shows "Open opportunity", TTM consumption is blank. AE/SE drill-downs use the same status dropdown (No ASE / Not a fit / PS / SI) on these rows, and they follow the same district / SEM / SE / AE drill-downs.
- **Why:** AEs and SEs asked to see near-close opportunities and open a TMR before the deal closes. Kept as a separate feed so closed-won Cap1 totals, attach rates, rollups and exports are unchanged.
- **Data:** new live view ACCOUNT_ENGINEERING.PIPELINE.V_WINGMAN_OPEN_OPPORTUNITIES (no data copy), built on the certified DD_SALESFORCE_OPPORTUNITY table plus the Salesforce close date. Lead SE is the opportunity-level field, which matched the SE-confirmed list. See data_sources.sql section 15.
- **Commits:** a918b8b (feed and section), b082b9e (rows in the main table), d9be1ea (README)
- **Image:** wingman:consolidated-20261230

## 2026-12-18
- **What:** Overview "Top 3 districts" and "Top 3 SEMs" now rank by ASE coverage % (same basis as the rollup pages) and link to the ASE Coverage list for that district or SEM. Also committed what was already live from the usage build: usage tracking (page views, exports, filters, saves) into WINGMAN_USAGE_EVENTS, the Lead SE column in ASE Coverage drill-downs, and removal of the coverage-formula sentence from the red-triangle note. Service now also sets WINGMAN_VERSION to the image tag.
- **Why:** Overview and rollups disagreed on who is "top" because they ranked by different measures; git did not match what was live.
- **Commits:** cb80e80 (Overview ranking), 4d23f37 (usage tracking), d667d3b (Lead SE column, note change)
- **Image:** wingman:consolidated-20261218

## 2026-11-10
- **What:** Team capacity moved to a quiet "Estimated team capacity" banner at the bottom of Overview, with a "submit a TMR regardless" nudge. Top 3 district/SEM links now open a new page listing the accounts added this quarter. Labels renamed everywhere: Lead SE -> SE, SE Manager -> SEM, Owner (AE) -> AE, (No SE manager) -> (No SEM). AE/SE/SEM drill-downs drop the Quarter column and show the other two roles.
- **Why:** Bhargavi's review: capacity was too prominent, leaderboard drills should show what was added, shorter role labels, cleaner person drill-downs.
- **Commit:** ce42da4
- **Image:** wingman:consolidated-20261110

## 2026-11-09 (b)
- **What:** Shortened the "Accounts with potential involvement" note on the drill-down page to one line.
- **Why:** Old copy was too wordy for AE/SE/SEM/DM readers.
- **Commit:** 517715e
- **Image:** wingman:consolidated-20261109b

## 2026-11-09
- **What:** Merged `wingman_with_district_mandate` into `main`; `main` is now the live branch. Removed the "ASE coverage (excluding SI)" footnote from Overview.
- **Why:** One branch for live code; footnote not needed on the live page.
- **Commits:** d53ed7c (merge), b41f4fe (footnote), 52856b2 (README/package name aligned)
- **Image:** wingman:consolidated-20261109 deployed 2026-11-09 (built from 5a19a95, includes b41f4fe)
