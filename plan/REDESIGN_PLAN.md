# Matchline: frontend redesign plan

Status: plan complete (2026-11-28). Every decision below is made by the project owner. Nothing is final until it appears in the decision log. Items marked pending are settled with the owner during implementation.

## 1. Current state (facts from inspection, 2026-11-27)
- Stack: Vite 6, React 18, React Router 7, Tailwind v4, shadcn/Radix primitives, lucide icons.
- Routes: `src/app/routes.tsx`. Public: `/`, `/student|company|admin/login`, `/register/company`. Portals: `/student/*`, `/company/*`, `/admin/*`, all rendered through `src/app/layouts/DashboardLayout.tsx` (1,761 lines).
- Colors: `src/styles/theme.css` (slate neutrals, blue-600 primary, light and dark).
- Fonts: `src/styles/fonts.css` is empty, so the system font is used everywhere.
- `design/DIRECTION.md` and `guidelines/Guidelines.md` are still templates.
- Unrouted code that is not live: `components/student|company|admin/*`, `LandingPage.tsx`, `AuthPages.tsx`, `shared/*Layout.tsx`, `shared/ui.tsx`, `pages/company/Pipeline.tsx`.
- Audit baseline (`scripts/ui-audit.sh src/app`): 2,793 raw palette colors, 29 hex, 48 inline styles, 17 blue-to-purple gradients, 188 arbitrary values, 14 radius utilities, 14 files over 800 lines.
- Portals open without signing in (verified in the running app).

## 2. Identity
- Name: **Matchline** (replaces "InternMatch AI" and "InternMatch"). Every place in the UI that shows the old name changes to Matchline during implementation.
- Name check (web search, 2026-11-28): no active company, app or live trademark named Matchline found in internships or recruiting. Two old US MATCHLINE filings (1994, 1997) show as dead on third-party aggregators. Not checked: domain availability, the Jordan trademark register, and USPTO directly. The owner confirms these before public launch.
- Remove "AI" from the name and any wording that suggests the product uses AI: planned, scope and timing to be decided. The current logo icon (`BrainCircuit`) is replaced by the new mark.

### Logo (option L4c)
- Mark: a filled dot (student) at the lower left and an open ring (opportunity) at the upper right, joined by a short rising line in the signal colour.
  - Light: dots `#18181B`, line `#0B6B6E`. Dark: dots `#F4F4F5`, line `#A9C8E0`.
- Wordmark: "Matchline" in Instrument Sans 700, capital M, slight negative tracking, set to the right of the mark.
- Mark alone is used at the top of the dock, as the favicon and anywhere space is tight.
- These are concept drawings; final proportions (stroke weights, spacing between mark and word) are refined during implementation.

## 3. Official colors
Dark mode is kept. Contrast ratios (WCAG 2.x) are in brackets; text needs at least 4.5:1.

| Role | Light: C "Ink and teal" | Dark: F7 "Ink and ice blue" |
|---|---|---|
| Page background | `#FAFAFA` | `#0F0F11` |
| Card | `#FFFFFF` | `#1A1A1D` |
| Card border (decorative) | `#E4E4E7` [1.3] | `#2A2A2F` [1.2] |
| Text | `#18181B` [17.0 on page] | `#F4F4F5` [17.4 on page] |
| Secondary text | `#5F6168` [6.2 on card] | `#A1A1AA` [6.8 on card] |
| Primary button | `#18181B`, white text [17.7] | `#F4F4F5`, text `#0F0F11` [17.4] |
| Signal (match score, matched skills) | `#0B6B6E` [6.3 on card] | `#A9C8E0` [9.9 on card] |
| Signal tint (behind signal text) | `#DDF3F3` [5.4] | `#1C2A36` [8.4] |

- The signal color differs between themes on purpose: teal in light, ice blue in dark.
### Status colors
Style: calm tint with dark, medium-weight text (option U1). The progress family uses the theme's signal color (idea from option T2). Text on every badge passes 4.5:1.

| Family | Statuses in the code | Light (text / bg) | Dark (text / bg) |
|---|---|---|---|
| Neutral | Applied, Sent, Closed, Withdrawn, Hidden | `#3F4046` / `#EFEFF1` [9.0] | `#D4D4D8` / `#26262B` [10.2] |
| Waiting | Pending, Awaiting your reply, Under admin review, Needs review, Scheduled | `#6B4A12` / `#F6EEDD` [7.0] | `#E6CC98` / `#2A251C` [9.8] |
| Progress | Shortlisted, Interview, Interview completed, Matched | `#0B6B6E` / `#DDF3F3` [5.4] | `#A9C8E0` / `#1C2A36` [8.4] |
| Positive | Accepted, In training, Training completed, Verified, Completed, Published, Active | `#2F5A3E` / `#E4EEE7` [6.7] | `#B5D6BF` / `#1C2A21` [9.5] |
| Negative | Rejected, Rejected after interview, Flagged, Suspended, Ineligible | `#7A2E2E` / `#F5E5E5` [7.6] | `#EBB5B5` / `#2E1F1F` [8.9] |

### Status wording (content change, applied during implementation)
| Current label | New label | Why |
|---|---|---|
| Pending Review | Pending | Owner's request; the application is with the company |
| Pending Response | Awaiting your reply (student portal); Awaiting student reply (company portal) | The student is the one who must act; the company sees who it is waiting for |
| Pending Admin Review | Under admin review | The company is waiting for the admin |
- Input borders: see section 5.

## 4. Typography
Both families are SIL OFL 1.1 (Google Fonts) and are to be self-hosted.

| Role | Family | Weights | Where |
|---|---|---|---|
| Headings | **Fraunces** | 600, 700. Never italic | Page titles and section titles only (h1, h2) |
| Everything else | **Instrument Sans** | 400 body, 500 labels, 600 card titles | Body, card titles, buttons, forms, tables, numbers |

- Card titles (for example an opportunity name) use Instrument Sans 600, not Fraunces.
- Admin portal: Fraunces on the page title only; everything else Instrument Sans.
- Numbers (match scores, table figures) use Instrument Sans with tabular figures, so they line up.
- Verified 2026-11-28: Instrument Sans has the `tnum` feature, so numbers use it with tabular figures; no fallback needed.

## 5. Shape and spacing

### Corner radius (option R1.5)
| Element | Radius |
|---|---|
| Cards, dialogs, panels | 6px |
| Buttons, inputs | 4px |
| Chips and status badges | 3px |

### Borders and shadows (option H6)
| Element | Light | Dark |
|---|---|---|
| Card border (decorative) | `#C9CAD0` | `#3E3E45` |
| Card shadow (soft) | `0 1px 2px rgb(24 24 27 / .06), 0 4px 12px rgb(24 24 27 / .06)` | `0 1px 2px rgb(0 0 0 / .4), 0 4px 12px rgb(0 0 0 / .35)` |
| Input border (needs at least 3:1) | `#8E9099` [3.2 on card] | `#6B6B73` [3.3 on card] |
| Dividers inside cards and table rows | `#E4E4E7` | `#2A2A2F` |

- The same soft shadow is used for dropdowns, menus and dialogs.

### Spacing and density
| Portal | Density | Card padding | Gap between cards | Table row padding |
|---|---|---|---|---|
| Student, Company | S2 Comfortable | 16px | 12px | 10px |
| Admin | S1 Compact | 12px | 8px | 6px |

- Landing, login and registration pages: _pending_, decided with the landing page.

## 6. Product components

### Skill chips (option K5)
- Matched skill: solid fill in the signal color. Light: white text on `#0B6B6E` [6.3]. Dark: `#0F0F11` text on `#A9C8E0` [11.0].
- Missing skill: dashed border in the input border color, secondary text color, with a "+" icon.
- After 6 chips, collapse the rest into a "+N" chip, except while the user is editing the list.

### Match score (option M4d, variant 1b + 2a)
- Shape: half gauge (semicircle arc) with the percentage inside, in Instrument Sans 700 with tabular figures.
- Arc color: signal color for 70% and above. Grey for below 70% (threshold kept from the current code).

| Element | Light | Dark |
|---|---|---|
| Arc, 70% and above | `#0B6B6E` [6.3] | `#A9C8E0` [9.9] |
| Arc, below 70% | `#8E9099` [3.2] | `#7C7C85` [4.2] |
| Track (empty part) | `#E4E4E7` | `#2A2A2F` |
| Number | Main text color | Main text color |

- Red is never used for a match score (red means Rejected).
- No brain icon and no AI wording next to the score.
- Card layout: title, then company and location, then a one-line reason under them.
- Reason line: built from the skills the student has and the ones missing (for example "React and TypeScript match. SQL is missing."). Plain wording, no AI claims.
- The gauge has an accessible label (for example "92% match").

### Opportunity card, student portal (option D5 grid tile)
Top to bottom:
1. Company logo (36px, 4px radius) on the left; match score half gauge on the right.
   - No logo (the `logo` field is empty for some companies): first letter of the company name on a neutral grey square. Never a gradient.
2. Opportunity title (Instrument Sans 600), then "Company · City".
3. One-line reason (from skills, see Match score).
4. Skill chips: matched (solid, K5) then missing (dashed, "+").
5. Bottom row (option P3): posted date on the left as a small neutral badge with a clock icon (for example "3 days ago", neutral status colors); on the right, save as an icon button (bookmark, with an accessible label) and "View details" as the single primary button.
- The opportunity type is not shown on the card (all opportunities are internships).
- Grid: 3 columns on desktop, 2 on tablet, 1 on mobile.
- Keep all existing behavior: open details, save.

### Candidate card, company portal (option W2, opportunity name in place 2)
Top to bottom:
1. Header row: avatar (student initials on a neutral grey circle, never a gradient), name, then "Major · University · Graduation year". Match score half gauge on the right.
2. Opportunity line: briefcase icon in the signal color, "Skills for **<opportunity title>**".
3. Two columns, no inner dividers (separation by spacing only):
   - Left: **Technical** (skills the opportunity requires: matched solid K5, missing dashed with "+"), then **About** chips: availability ("Available now" in the positive family, or "From <month>" in the waiting family), "Profile N%" (neutral), city (neutral). Each chip has an icon.
   - Right: **Soft skills** (same matched / missing logic as Technical), then **Interests** as neutral chips (no matching, information only).
4. Bottom right: "View profile" (secondary) and "Invite" (primary). Invite targets the opportunity shown on the card.
- Gap between candidate cards: 16px. The list must stay readable with many candidates stacked.
- No "+1" or "other opportunities" indicator on the card.

### Buttons (option S3, quiet hover from S2)
| Variant | Normal | Hover |
|---|---|---|
| Primary | Light: `#18181B` bg, white text. Dark: `#F4F4F5` bg, `#0F0F11` text | Light: `#3F3F46` [10.4]. Dark: `#D4D4D8` [13.0] |
| Secondary | 1px border (light `#C9CAD0`, dark `#3E3E45`), main text color | Border darkens (light `#8E9099`, dark `#6B6B73`) |
| Quiet | No background, secondary text color [6.2 / 6.8] | Light grey background (light `#EFEFF1`, dark `#26262B`), main text color [15.4 / 13.7] |
| Danger | Light: `#B42318` text on `#F5E5E5` [5.4]. Dark: `#F29A9A` on `#2E1F1F` [7.4] | Adds a 1px border in the danger text color |

- Keyboard focus (all variants): 2px outline in the signal color, 2px offset (light `#0B6B6E` [6.3], dark `#A9C8E0` [9.9]).
- Disabled: grey background (light `#E4E4E7`, dark `#26262B`) with muted text.
- Loading: small spinner before the label; the label stays visible.
- One primary button per section.
- Any danger action that asks for confirmation names the object (for example "Reject Alex Chen?").

### Navigation and header (portals)
**Dock (option X4d):** a floating vertical dock on the left, detached from the screen edge (6px radius, soft shadow, no border). Option C (owner's choice): as tall as its content and centred vertically in the space below the header. The header starts at the page's left edge, so the title sits in the top-left corner, aligned with the dock's left edge.
- Top: the Matchline mark (L4c), without the wordmark.
- Links grouped by spacing only (no lines): Home (Dashboard), Find (Companies, Opportunities), Track (My activity, Feedback). Company and admin portals group their links the same way; exact groups to be listed per portal.
- Bottom of the dock: notifications bell, then the account avatar (opens Profile, Settings, Log out).
- Active page: icon on the primary fill (light `#18181B`, dark `#F4F4F5`).
- Hover (option D3): the hovered icon stretches inside the dock to show its name next to the icon, on a light grey background (light `#EFEFF1`, dark `#26262B`). The dock itself does not widen over the page.
- Keyboard focus shows the same name plus the signal-colour focus ring. Reduced-motion users get the label without the stretch animation.
- Icons: one icon per meaning. Feedback uses a speech bubble, not a star (the star is for ratings).

**Header:** part of the page, no bar, background or bottom line. Three columns so the middle is always centred on the screen:
- Left: page title (Fraunces, h1).
- Centre (option G1): live summary of 2 or 3 short numbers for the page, separated by thin dividers. Student Opportunities example: "24 matches · 3 new this week · 2 closing soon". Content changes per portal and page (company example: "3 new candidates · 2 interviews today"; admin example: "5 companies waiting for verification").
- Right: search (option C3), then the light/dark switch (option A3, moon/sun icon).
- Search (C3, new feature): small rounded field that widens on hover and focus. Searching is new functionality; scope to be defined during implementation.

**Header line and heartbeat (H2, owner's choice):** a thin divider-coloured line fills the two gaps in the header (title to summary, summary to search); it never runs behind text. A small heartbeat (about 9px tall, signal colour) runs along the first line, disappears at its end, and starts again right at the beginning of the second line (no time spent behind the summary). It plays once when the page opens and once when a summary number changes; it does not loop. Reduced motion: the lines stay, no heartbeat.

**Header summary per page:** 2 or 3 short live numbers about that page. Student: Dashboard "2 replies needed · 24 matches · 1 interview this week"; Opportunities "24 matches · 3 new this week · 2 closing soon"; Companies "12 companies · 3 hiring now"; My activity "5 applications · 2 under review · 1 interview"; Feedback "3 new feedback · 1 company to rate"; Profile "Profile 92% · 2 steps left". Company: Dashboard "7 waiting for a decision · 2 interviews today"; Opportunities "4 published · 1 draft · 1 closes this week"; Candidates "38 matches · 3 new this week"; Pipeline "12 applied · 4 in interview · 1 matched"; Interviews "2 today · 1 awaiting student reply"; Feedback "2 to write · 1 under admin review"; Insights "128 applicants · average match 84%". Admin: Dashboard "5 companies waiting · 4 flagged reviews · 1 status request"; Verification "5 waiting · 1 high risk · oldest 3 days"; Users "1,248 students · 45 companies"; Questions "24 questions · 3 inactive"; Skills "120 skills · 8 categories"; Status override "1 pending request"; Moderation "4 flagged · 18 pending"; Audit logs "42 actions today". Notifications and Settings have none. Numbers are computed from mock data until the backend exists. Stage 2 builds the slot and fills the main pages; the rest are filled as each page is redesigned.

**Page titles:** the page title lives only in the header h1; pages drop their own duplicate large title and keep their short description.

**Search (C3):** searches the current portal's mock data (student: opportunities and companies; company: candidates and opportunities; admin: users and companies) and lists results under the field as links. Shown on screens 768px and wider only (owner's choice).

**Dock groups:** Student: Dashboard | Companies, Opportunities | My activity, Feedback. Company: Dashboard | Opportunities, Candidates | Pipeline, Interviews, Feedback, Insights. Admin: Dashboard | Verification, Users | Questions, Skills, Status override, Moderation, Audit logs. Mobile bottom bar: the first 4 links plus "More" (opens the rest) where a portal has more than 5.

**Small screens (option S1):** when there is no room, the centre summary moves to its own line under the page title. It is not hidden.

**Mobile (option P1):** the dock becomes a fixed bottom bar with the same icons and short labels under each icon. Mobile is not a primary target for this product, so this is the simplest standard pattern.

## Landing page (`/`, `src/app/pages/Landing.tsx`)
Scope: change only the **navbar**, the **hero** and the **footer**. All existing sections stay, with their content and order; their colors move to the agreed palettes (C light, F7 dark) instead of blue and purple.

### Hero: scenario 1 "Horizon" (cinematic intro)
Shot by shot:
| Time | Shot |
|---|---|
| 0.0s | Empty ink screen. |
| 0.3s | A thin line draws itself slowly left to right, like a horizon. |
| 1.2s | Small tick marks appear along the line, like a ruler; each tick is a step. |
| 1.8s | Skill names rise from below the line at different heights, like a skyline (React, SQL, Teamwork). |
| 2.6s | An open ring (the opportunity) descends from above; the line bends upward to meet it, forming the rising diagonal of the logo. |
| 3.2s | The camera pulls back, the logo shrinks, the headline appears word by word. |
| Scroll | The line continues down the page (see "Spine" below). |
- Must look highly professional and film-like. A working prototype is reviewed by the owner before it is final.
- Any click or scroll skips to the final frame. Plays once per visit. Reduced motion shows the final frame only. Mobile gets a shorter version.
- The current hero `NetworkDiagram` moves to a lower section (see below).

### Spine: plan B "the line never breaks"
- The hero line runs down the **centre** of the page and draws in step with scroll position. It stops when the visitor stops and reverses when they scroll up. Native scrolling is untouched (no scroll-jacking, no slowed scroll).
- At each section the line makes a node and branches **left or right, alternating**, to that section's visual.
- At the end, the line reaches the "Start your profile" button and draws the logo around it.
- Content and buttons are always readable and clickable, even before the line reaches them.

| Section | Treatment |
|---|---|
| The Internship Discovery Gap | Background B3 "Skill cloud": faint skill names drift; those near the cursor become solid chips in the signal colour |
| How it works | Diagram "Horizon stepper": the hero line itself, with steps that activate as you scroll |
| Built for Students Without Strong CVs | Diagram "CV ↔ Profile": drag a divider between an empty traditional CV and a full Matchline profile |
| Find the Most-Fit Students Faster | Calm |
| Explainable Matching | Diagram "Score breakdown": a match gauge with skills to toggle; score and reason update |
| Clear Status Tracking | Calm; the line passes quietly behind the statuses |
| Feedback That Helps Students Grow | Background B3 variant with feedback words instead of skills |
| Built with Trust and Moderation | The existing `NetworkDiagram`, in Admin mode (verification, moderation, audit logs), restyled to the new palette |
| Platform Statistics | Calm (numbers pending, see below) |
| Ready to find your best match? | The line arrives and draws the logo around the button |
- Every diagram and background is designed and built in code (SVG with `motion`), no external images or video. Each is shown to the owner with options before it is final.

### Navbar and footer (option F1)
- Both span the **full width to the corners**, not a narrow centred column; fixed side margin of about 24 to 40px depending on screen size.
- Navbar: logo (mark and wordmark) in the far left corner; links (How it works, For students, For companies) exactly centred; "Log in" and "Start your profile" (primary) in the far right corner.
- Footer: link columns (Product, Get started, Legal, Contact) spread edge to edge; below them a giant "Matchline" wordmark across the full width; last row: "© 2026 Matchline" left, theme switch right.

### Decided during implementation, with the owner
Not decided now. When implementation reaches the landing page, these are raised with the owner before any change: Privacy and Terms pages, contact email, Admin Login link placement, Platform Statistics numbers (real or removed), final copy.

### Rule 12 exception
The scroll-linked spine and its branches are a deliberate, owner-approved exception to "no scroll-triggered entrance animations repeated across sections". It applies to the landing page only.

## Motion
Every motion must do one job: confirm an action, show where something came from or went, show a state change, or be the one deliberate moment on the landing page. Otherwise it is not added.

| Context | Character | Durations (hover / small / large) |
|---|---|---|
| Landing page | M3 Cinematic | 160 / 300 / 620ms, `cubic-bezier(.22,1,.36,1)` |
| All other pages (portals, login, registration) | M2 Smooth: plain, calm, simple | 120 / 220 / 420ms, `cubic-bezier(.16,1,.3,1)` |
- One easing vocabulary defined once as tokens; every transition uses a token. Exits are about 30% faster than enters.
- Animate `transform` and `opacity` only. Lists stagger 30 to 40ms, at most 6 items. Loaders: nothing under 300ms, then a quiet opacity pulse.
- Library: `motion` (already installed). No new motion library.
- Reduced motion: nothing moves; every state change still happens and nothing becomes unusable.
- Portals: no section entrance animations.
- Theme switch (owner's request): changing light/dark does not snap. The new theme spreads from the theme toggle outward over the page (a circle growing from the icon, about 420ms, M2 easing), using the browser's View Transitions API; no new library. Browsers without it, and reduced motion, switch instantly.

## Working process (owner's rule)
- Implementation goes piece by piece, together with the owner.
- Before starting each role's pages (Student, Company, Admin), state that the role is starting and list the planned changes for it; wait for the owner's go-ahead. The owner may add role-specific changes at that point.
- Before changing any page, send the planned change for that page first and agree on it.

## Backend requirements (logic, not design)
The backend is not built yet. The frontend displays what the backend returns; these are the rules it should implement.
- A candidate appears once in the company's list, for one opportunity: the company's **published** opportunity with the highest match score for that student. Closed and draft opportunities are excluded.
- Each opportunity has a **required number of interns** (for example 2 or 3). When that number is filled, or the opportunity is closed, the candidate moves to the next published opportunity by score.
- If no published opportunity remains, the candidate does not appear in the list.
- Equal scores: the backend decides which opportunity is shown.
- Skills on the candidate card are computed against the shown opportunity: required skills the student has (matched) and required skills the student lacks (missing). Student skills the opportunity does not require are shown only on the profile page.
- Header summary numbers (for example matches, new this week, closing soon) come from the backend, per portal and page.
- Note: today `pages/company/Candidates.tsx` uses fixed mock data, shows all student skills, and has a hard-coded opportunity title in its header. Implementation must replace this with the rules above.

## 7. Implementation order
Each stage is verified before the next starts: `vite build` passes; `bash scripts/ui-audit.sh <changed files>` shows no number rising in touched files; checked at 375px and 1440px, light and dark, with hover and keyboard focus; the report states what was actually tested and what was not.

| Stage | Scope | Why here |
|---|---|---|
| Pre · Dead code | Delete unrouted files (`components/student|company|admin/*`, `LandingPage.tsx`, `AuthPages.tsx`, `shared/*Layout.tsx`, `shared/ui.tsx`, `pages/company/Pipeline.tsx`) after confirming nothing imports them | Nobody edits dead code by mistake. Deletion is not reversible without version control, so commit or back up first |
| 0 · Foundation | Colors (both themes), status families, fonts, radii, shadows in `src/styles/theme.css` and `tailwind.css`; short summary in `guidelines/Guidelines.md` | Everything else depends on these tokens |
| 1 · Shared components | Button, status badge, skill chip, match score gauge, card, avatar fallback, inputs | Used across 30+ pages; built once |
| 2 · Shell | Floating dock, header, mobile bottom bar, Matchline logo and name. Split the dock and header out of `layouts/DashboardLayout.tsx` (1,761 lines) into their own files; behavior unchanged | Appears on every portal page |
| 3 · Student | Opportunities (card D5), then My Activity (Dashboard moves to stage 7) | Core value: explained matching |
| 4 · Company | Candidates (card W2), then Pipeline, Interviews, Opportunities | Depends on stage 1 and on the best-match logic |
| 5 · Admin | Tables at density S1 (Verification, Users, and the rest) | Quietest portal; reuses everything above |
| 6 · Landing and auth pages | After the landing plan is agreed | Must reflect the finished product |
| 7 · Dashboards | Redesign the Dashboard page of each role. Process: one role at a time (Student, then Company, then Admin); for each, Claude presents design options as images and the owner picks before anything is built. Content is not limited to what the current dashboards show: add what each user needs, drop what does not help. Layout on a strict grid: blocks in a row share top, bottom and side edges; no empty gaps under shorter columns. Owner's picks (2026-11-28): Student = option 2 "Your path" (journey stepper with next step, 7-day week strip, new matches as D5 cards). Company = option 1 "Needs your decision" with the KPI layout from the second round, image 2: the large action card spans both rows on the left, three style A number cards beside it in each row (7 blocks), then best candidates (W2) and today's interviews. Admin = second round, image 1: three labelled rows of four style A numbers (Queues, People, Matching; "Over 48 hours" in the negative colour), then the oldest-first work table and recent activity. Images in design/dashboard-options/ | Owner's request: current dashboards are weak |

- Rename to Matchline: logo and name in stage 2; remaining text per page as each page is redesigned.
- AI wording: removed from each page as it is redesigned; landing page in stage 6.
- Backend not built yet: stages 3 and 4 use mock data shaped like the expected backend response (best-match opportunity, matched and missing skills, header summary numbers), so only the data source changes later.

## 8. Guidelines
The approved rules are in `guidelines/Guidelines.md`: the owner's 20 reference bans (with the rule 12 exception for the landing spine) and groups A to L (color, typography, layout, cards, badges, match score, icons, buttons and forms, motion, content, states and accessibility, working rules). That file is the review checklist for every change.

## 9. Decision log
| Date | Decision | Chosen by |
|---|---|---|
| 2026-11-28 | Product name is InternMatch (superseded below) | Owner |
| 2026-11-28 | Remove AI wording later | Owner |
| 2026-11-28 | All earlier design changes reverted; no code until the plan is agreed | Owner |
| 2026-11-28 | Light mode palette: C "Ink and teal" | Owner |
| 2026-11-28 | Keep dark mode; palette F7 "Ink and ice blue" | Owner |
| 2026-11-28 | Five status families; calm U1 style with progress in the signal color (T2) | Owner |
| 2026-11-28 | Rename Pending Review, Pending Response, Pending Admin Review | Owner |
| 2026-11-28 | Fonts: Fraunces (h1, h2 only) and Instrument Sans (everything else) | Owner |
| 2026-11-28 | Corner radius R1.5 (6 / 4 / 3) | Owner |
| 2026-11-28 | Borders and shadows H6; input borders set | Owner |
| 2026-11-28 | Density: S2 for student and company, S1 for admin | Owner |
| 2026-11-28 | Skill chips K5 with "+N" collapse after 6 | Owner |
| 2026-11-28 | Match score M4d half gauge; grey below 70%; reason line from skills | Owner |
| 2026-11-28 | Opportunity card D5: logo or initial, no type, 3/2/1 columns | Owner |
| 2026-11-28 | Posted date as a neutral badge in the card's bottom row (P3) | Owner |
| 2026-11-28 | Candidate card W2 with "Skills for <opportunity>" line (place 2), About chips, interests | Owner |
| 2026-11-28 | Candidate shown once, for the highest-scoring published opportunity; no "+1" | Owner |
| 2026-11-28 | Backend requirements recorded (intern quota, fallback to next opportunity) | Owner |
| 2026-11-28 | Buttons S3 with quiet hover from S2 | Owner |
| 2026-11-28 | Navigation: floating dock X4d, hover D3, header with centred summary G1, search C3, theme switch A3 | Owner |
| 2026-11-28 | Summary on small screens: S1 (own line under the title) | Owner |
| 2026-11-28 | Mobile navigation: P1 bottom bar (chosen by Claude at the owner's request) | Owner |
| 2026-11-28 | Product name changed to Matchline | Owner |
| 2026-11-28 | Logo L4c with "Matchline" wordmark in Instrument Sans | Owner |
| 2026-11-28 | Implementation order approved, incl. dead-code removal first, layout split, mock data shaped like the backend | Owner |
| 2026-11-28 | Landing: change navbar, hero, footer only; sections keep content, take new colors | Owner |
| 2026-11-28 | Hero scenario 1 "Horizon"; spine plan B with centred line; rule 12 exception for landing only | Owner |
| 2026-11-28 | Section visuals: B3 for Gap; diagrams and backgrounds per the spine table | Owner |
| 2026-11-28 | Landing navbar and footer F1, full width to the corners | Owner |
| 2026-11-28 | Motion: M3 for landing, M2 for all other pages | Owner |
| 2026-11-28 | Legal pages, email, admin link, statistics decided at implementation time | Owner |
| 2026-11-28 | Per-role kickoff: announce and list changes before each role, wait for go-ahead | Owner |
| 2026-11-28 | Guidelines A to L approved and written to guidelines/Guidelines.md | Owner |
| 2026-11-28 | Dead code removed on its own branch (incl. `components/mockData.ts`, used only by dead files) | Owner |
| 2026-11-28 | No color written directly anywhere: every raw palette class, hex and gradient becomes a token, mapped to the agreed families per mode; purple removed everywhere | Owner |
| 2026-11-28 | Existing token names take the new values (legacy names point at new tokens); `--info-*` and `--ai-*` map to neutral until their pages are converted | Owner |
| 2026-11-28 | Fonts self-hosted as woff2 files in `src/assets/fonts`, no package | Owner |
| 2026-11-28 | Stage 0 steps: 0.1 tokens and fonts, 0.2 layout and shared UI, 0.3 student, 0.4 company, 0.5 admin, 0.6 landing and auth (color replacement only) | Owner |
| 2026-11-28 | L2 exception for stage 0: color replacement in files over 800 lines does not require extraction | Owner |
| 2026-11-28 | New stage 7 after the landing page: redesign each role's Dashboard; dashboards are left out of stages 3 to 5 | Owner |
| 2026-11-28 | Dashboard KPIs: layout C (wide action card plus smaller cards) with style A number cards; no tinted icon squares | Owner |
| 2026-11-28 | Pending Response shows as Awaiting your reply to students and Awaiting student reply to companies | Owner |
| 2026-11-28 | Stage 7 process: per-role image options, owner picks; free to add or drop content; strict grid alignment | Owner |
| 2026-11-28 | Header: line in the gaps with a small heartbeat that travels once (H2, P1), hidden behind text for the matching time | Owner |
| 2026-11-28 | Header summaries per page approved; titles only in the header; search over portal mock data; dock groups; mobile More menu | Owner |
| 2026-11-28 | Theme switch animates outward from the toggle icon (View Transitions); instant with reduced motion | Owner |
| 2026-11-28 | Header search on larger screens only, not on mobile | Owner |
| 2026-11-28 | Rating stars on the student profile use #F8941B (rating token, both themes); changed to #DC7900, then #B05E00 (darker) | Owner |
| 2026-11-28 | Stage 7 picks: Student option 2; Company option 1 with 8 equal KPI cards in two rows of four; Admin to be redesigned with more KPIs | Owner |
| 2026-11-28 | Heartbeat no longer waits behind the summary; it restarts at the second line. Star colour #DC7900 | Owner |
| 2026-11-28 | Stage 7 confirmed: Company second-round image 2, Admin second-round image 1. Star colour #B05E00 | Owner |
| 2026-11-28 | Dock option C: short (fits its content) and centred vertically | Owner |
| 2026-11-28 | Landing built by Claude with the owner's full go-ahead: Horizon intro from the logo, scroll-linked spine, section visuals, F1 navbar and footer | Owner |
| 2026-11-28 | Landing pending items decided by Claude: invented statistics removed (replaced by "What we measure", no numbers); Privacy, Terms and contact links removed until real pages and an address exist; admin log in as a small footer link | Owner (delegated) |
| 2026-11-28 | Landing uses two colours: ink and the red-orange accent #F15A24 (both themes, `--brand-accent`); inside the landing it replaces the signal colour; portals keep teal | Owner |
| 2026-11-28 | Landing: each section's main heading in the accent; hero headline "Your skills get you in. Not your CV."; hero background Horizon Live; final CTA background Constellation | Owner |
| 2026-11-28 | Landing colours corrected: red-orange #F15A24 for main headings and the spine line only; every shape and drawing (logo, score, chips, steps, slider, skill cloud, background match moments) uses teal #0B6B6E in light and ice blue #A9C8E0 in dark | Owner |
| 2026-11-28 | Student Opportunities: toolbar box (tabs, search, sort, More filters), quick filters centred, More filters as drop-downs (duration, pay, start, company, hours); no subtitle; cards show the match score as a tinted block with the number and "match" (MatchScore variant pill) and a "Missing: …" line | Owner |
| 2026-11-28 | Page title stays in the top-left corner; the dock's top lines up with the start of page content (no heartbeat lines beside the dock) | Owner (delegated) |
| 2026-11-28 | Portal header: Matchline logo and wordmark in the top-left corner (home link), summary centred with the heartbeat lines, search, bell and theme switch on the right. Page title (h1) moves to the first line of the page content. Dock: centred, page links and account only, larger icons (48px) with more spacing | Owner |
| 2026-11-28 | Fixed toolbar system for every portal page (components/ui/PageToolbar.tsx): big centred page tabs above the box, selected tab in ink; inside the box a small search that widens on focus or text, "Sort" and "Filters" as quiet text buttons, quick-filter chips centred below with counts. The signal colour marks what is active: the selected chip (tinted with a signal ring), the search focus and the filter count. In dark mode the box is lifted (--panel #202024, --panel-border #4A4A52) | Owner |
| 2026-11-28 | Side panels and dialogs size to their content (components/ui/SidePanel.tsx): on tablet and up the details panel floats 16px from the edge with no empty space under short content | Owner |
| 2026-11-28 | KPI cards (components/ui/KpiCard.tsx) in style A: label, large number, one line of context, no icon tiles; a short signal bar marks the one number that needs attention. Used on My activity, Invitations, Feedback and the profile editor | Owner (delegated) |
| 2026-11-28 | Student portal rebuilt on the system: Dashboard option 2; Opportunities chips from the student's registration interests, no verified filter (only verified companies can post), City filter added; Companies: Hiring now, Remote, Hybrid, Rated 4+ chips, Industry/City/Size filters, no Verified or Pending badge; My activity: application list with a five-step progress line per application and a details panel (withdraw, reschedule, status guide); Invitations accept/decline; Feedback All/Private/Public tabs, new KPIs, details panel; subtitles under page titles removed. Match score is always the pill (never the half gauge) in the student portal. /student/ai-matches and /student/rate-company redirect to Opportunities and Feedback (duplicates) | Owner |
| 2026-11-28 | Landing accent: red-orange only on the spine line, its nodes and the small uppercase section labels (#C2410C in light for AA, #F15A24 in dark). All headings are ink; the hero headline uses the signal colour | Owner |
| 2026-11-28 | Company portal on the student system. Dashboard option A: "Needs your decision" card plus six number cards (including average reply time), then "Decide after interview" (Send offer / Reject) and "New applicants to screen" (Shortlist / Not a fit), coming interviews on the right. Candidates option C (list plus detail with Tech / Behaviour / Culture breakdown, skills with project links and achievement lines, team notes, compare two). Pipeline: Board by default with a List view whose stage counts are a clickable bar; rule-based Pipeline alerts; waiting-days counter; no drag and drop. Interviews: week calendar, Asia/Amman times, decision buttons after the interview. Feedback Center only for students in training or who finished training. "AI" wording removed; "Soft skills" renamed behavioural traits | Owner |
| 2026-11-28 | Post-interview rejection with calibration (components/company/RejectDialog.tsx, data/hiring.ts): screening rejections need one confirm and never touch the profile; after an interview the company picks Better fit / Skill gap / Behaviour gap / Both with no text boxes, rates only skills both the role and the student list (0 to 10 with a live legend), picks traits and severity, then sees what the student will receive. Rules: first report changes nothing; from a second company a skill drops by min(0.25, 0.125 x gap), a trait by 0.10 / 0.20 / 0.25; two companies with a gap of 4 or more flag the student for an admin; a later offer gives half back. The student gets an anonymous tip and can ask for a review. Offer, accept and training lock run across both portals with shared data | Owner |
| 2026-11-28 | Panels and dialogs shorter than the screen sit centred vertically; taller ones fill the height and scroll inside | Owner |
| 2026-11-28 | My activity: Kanban board is the default view (5 stage columns, no drag since companies move the stage; closed applications folded under the board; one stage at a time on phones), with a Board | List switch in the toolbar box that is remembered | Owner |
| 2026-11-28 | Student extras: Dashboard profile-strength card with the one next step and "See it as a company", "New" tag on roles posted in the last 3 days; Opportunities compare two roles side by side; Companies Follow and reply time ("Replies within a day" chip, "Fastest reply" sort, fast = 24 hours or less); My activity day-before interview reminder (banner plus toggle) and private notes per application; Feedback "What companies say about you" summary; Profile "See as a company" preview and a shareable public link (/p/:slug, no email or applications) | Owner |
| 2026-11-28 | Company portal completed: Candidates opens on "All students" (talent search over every available student, training-locked students hidden, public profile only) with Match against a role, filters, Save and Invite to apply; Interviews has statuses (Pending response, Scheduled, Reschedule requested, Completed, Cancelled) with View details, Join meeting, Send reminder, Reschedule (date, time, duration, reason, link, message), Cancel (reason; not a rejection), Mark as completed, Send offer / Reject, plus Schedule interview; students can accept an interview or ask for another time; Export (CSV) on Pipeline, Candidates, Interviews and Opportunities; company profile without an empty cover and with "See it as a student" | Owner |
| 2026-11-28 | Profile strength is computed (data/profileStrength.ts): basic info 10, education 10, technical skills 25 (5 with a level), proof 20 (project or achievement for the top 3 skills), assessment 15, interests 10 (3 or more), work preferences 10. It measures completeness only; calibration never lowers it. The dashboard shows the biggest missing step and "How is this calculated?" | Owner |
| 2026-11-29 | Candidates has two tabs only: All students (talent search) and Applicants (people who applied to this company). Inside Applicants, a Role menu (All my roles, or one role with its count) replaces one tab per role, so the page works for any number of roles | Owner |
| 2026-11-29 | Interview type is fixed to Online (needs a meeting link) or On site (needs a place, the company address by default). Interviewers are managed in the company profile (Interviewers card, add and remove in Edit) and the schedule dialogs list only those | Owner |
| 2026-11-29 | Opportunity details: actions in one bar pinned to the bottom of the panel (option A), the destructive action alone on the left. Company dashboard: "Decide after interview" and "New applicants to screen" as two cards per row (option B) with the interview date and interviewer, waiting days and top skills | Owner |
| 2026-11-29 | Company dashboard rows, layout A (calm, no signal colours): name and role | one line with the waiting days then what happened, cut at the end if long | a large match score with "match" under it | the decision buttons. No Tech / Behaviour / Culture split | Owner |
| 2026-11-29 | Interview questions: a short thread tied to each interview (300 characters per message, read-only once the interview is completed or cancelled). Student: in the application panel under the interview time, plus an optional question when accepting; "New reply" tag on the card. Company: "Questions from the student" in Interview details, with replies signed by the interviewer; "N questions" tag on the interview card and in the dashboard's Coming up | Owner |
| 2026-11-29 | Interviews toolbar is one row: search on the left, chips in the middle (Pending response, Scheduled, Has a question…), Export and Schedule interview on the right; the week calendar stays separate above it. ToolbarBox has an inlineChips option for pages with few chips; chips wrap only on narrow screens | Owner |
| 2026-11-29 | Auth and sign-up pages carry the Matchline logo and name (no "InternMatch AI", no brain icon); AI wording removed from the assessment and profile pages; network diagram travelling dot fixed (the halo stayed in the corner); unrouted AIMatches and RateCompany pages deleted. The right-hand scene of the login pages is not redesigned yet: options go to the owner first | Owner |
| 2026-11-29 | Login scene, owner's pick 3 "Skyline" (components/auth/SkylineScene.tsx): a dark cinematic stage in both themes; skills rise as towers of a city at dusk (two depth layers, lit windows), a ring rises like a sun, beams join the three tallest towers to it, the camera pushes in and a line lands. 10-second loop, paused when the tab is hidden, final frame for reduced motion. Per portal: student React / TypeScript / Teamwork "Your skills get you in."; company Required skills / Behaviour / Interests "See who fits, not who has a CV."; admin Verified / Moderated / Logged "Every decision has a record." Replaces the network diagram on the login pages | Owner |
| 2026-11-30 | Landing hero, owner's pick A: content centred vertically and horizontally with less space under the navbar; headline on two lines ("Your skills get you in." in ink, "Not your CV." in signal); "No CV needed for students" removed | Owner |
| 2026-11-30 | Landing navbar "Log in" and "Start your profile" (desktop and mobile) open a chooser popup (components/shared/RoleChooser.tsx) over the Skyline login scene, content centred: Student or Company, then the matching login or sign-up page; a link switches between log in and sign up | Owner |
| 2026-11-30 | Company Insights, first card: the three numbers are large, spread with dividers, vertically centred and count up once. ToolbarBox inlineChips uses a three-column grid so the chips sit in the true centre (admin Reports) | Owner |
| 2026-11-30 | Login and sign-up pages: form on the left, Skyline scene on the right (desktop), so the eye lands on the form first and "Back to home" sits right above it | Owner |
| 2026-11-30 | Login pages: a large Matchline logo above the form that grows with the screen; it moves on the scene clock (animation 3): the ring rises and glows with the sun, the line draws with the beams. Scene-side logo kept; scene text (logo, portal, headline, description) centred | Owner |
