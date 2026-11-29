# Admin portal plan, and the next changes for Company and Student

Agreed with the owner screen by screen. Phase 1 (Admin) is built in one go, then Phase 2 (Company) and Phase 3 (Student).
Items marked **(recommended)** were not discussed one by one; they follow the same rules and the owner can change them before the build.

---

## 0. Rules for every admin screen

- **Same shell as Student and Company.** Same sidebar, header, search, notification bell, user menu, theme toggle, page title and spacing. Admin gets no layout of its own; only the nav items differ.
- **Same building blocks.** `PageTabs`, `ToolbarBox` (search + chips + filters), compact tables, `SidePanel` for details, `CenterDialog` for decisions, `Badge` status variants, `KpiCard`.
- **Every request from a student or a company lands in an admin queue.** Each decision has a reason, an Audit Log line and a notification back to the sender.
- **Every number links to its page with the filter already applied.**
- **"Over 48 hours" is red** wherever something waits for the admin.
- Admin roles: **Super admin** (everything) and **Moderator** (Feedback, Credibility, Reports only; cannot suspend or approve companies). Hidden actions, not disabled ones.

### Admin navigation (in order)
Dashboard · Verification · Users · Requests · Reports · Credibility & Flags · Feedback · Skills & Interests · Assessment · Rules · Audit logs · (bottom) Notifications, Settings

Routes: replace `/admin/override` with `/admin/requests`, `/admin/questions` with `/admin/assessment`; add `/admin/reports`, `/admin/credibility`, `/admin/rules`.

---

## 1. Dashboard

- **Top:** "Needs you now" card and the work queue, oldest first. Chips: All, Companies, Feedback, Requests, Credibility, Accounts, Reports. Each row has a Review button.
- **Alert strip:** alerts produced by the rules on the Rules page; each opens its case.
- **Three rows of numbers:** Queues, People, Matching. "Over 48 hours" in red.
- **Health strip, 2 numbers only:** students waiting over 7 days with no reply; interviews with no decision over 5 days. **No company reply time anywhere.**
- **Funnel** for the students who signed up this month: signed up, finished assessment, applied, interviewed, offer accepted, with % between steps.
- **Recent activity.**
- No week-over-week arrows.

## 2. Company Verification

- Tabs: Pending, Needs info, Approved, Rejected.
- Toolbar: search (name, email, domain); sort Oldest first / Highest risk; chip "Over 48 hours".
- Row: name, industry, city, size, "Waiting X days", risk badge with its reason.
- Panel: company info, website, email, documents (business licence, tax number, company profile) with preview.
- Actions: **Approve**, **Request more info** (pick what is missing, moves to Needs info), **Reject** (reason from a list).
- **V1** risk level from rules: free email = High; email domain differs from website = Medium; missing document = Medium.
- **V2** duplicate check: same name or domain shows "Possible duplicate of X".
- **V3** a company that answers "Request more info" goes back to the top of Pending.
- **V4** checklist before Approve: Documents valid, Website matches, Contact verified. Approve stays disabled until all three are ticked.

## 3. Users

- Tabs: Students, Companies, Admins, Account requests.
- Toolbar: search name/email; chips Active, In training, Suspended, New this week; filters university and graduation year (students), city and industry (companies).
- Tables. Students: name, university, status, profile strength, applications, last sign-in. Companies: name, status, open roles, rating, verified date. Admins: name, role, last sign-in.
- Panel: short profile, status history, **Suspend** (reason required; 7 days, 30 days or permanent, restores itself), **Reactivate**, **Reset password** (sends a link; the admin never sees passwords), Export CSV.
- Links to every open case for that user (Verification, Requests, Reports, Credibility, Feedback).
- Internal notes, visible to admins only.
- **Account requests:** delete-account requests from students and companies. Approve or Cancel with a reason; notification back.
- "View as user" is postponed.

## 4. Requests (replaces Status Override)

- Tabs: **Status changes**, **Skill unlocks**.
- **Status changes:** the student's "Request change" from Settings, with the linked company and the status history. The manual status change (Active, In Training, Matched, Suspended) stays.
- **O1:** the request also goes to the linked company. Company confirms: a check shows for the admin. No reply in 3 days: "No reply from company", and the admin decides alone.
- **Skill unlocks:** skills locked after 3 strikes. Shows the skill history (who lowered it, how many times) and any new evidence. Decision: Unlock / Keep locked.

## 5. Reports (new)

- Tabs: **Feedback disputes**, **Company reports**, **Student reports**, **Evidence**.
- Sources:
  - Student: "Request a review" on feedback received from a company; "Report company" on the company page.
  - Company: the existing "Report to Admin" on student feedback (wire it); "Report student" on the student profile.
  - Company: **"Evidence not valid"** from the post-interview rejection dialog.
  - Student: appeal on a confirmed "Evidence not valid".
- Decisions:
  - Feedback: Keep, Hide, Edit.
  - Behaviour reports: Dismiss, Warn, Suspend.
  - Evidence: Confirm, Dismiss. Appeal: Keep, Reverse.
- Reason required, both sides notified, Audit Log.
- Panel for Evidence: student, skill, claimed level, the links, the company's reason, the interview date.

## 6. Credibility & Flags (new)

Patterns the system catches on its own, plus rating review requests.

- Tabs: **Students**, **Companies**, **Review requests**.
- Signals:
  - **Big gap:** the student rated a skill much higher than the company after an interview.
  - **Near lock / Locked:** from the skill trust system (strikes).
  - **Company pattern:** a company that rates almost everyone lower (for example 18 of 20), or gives very different ratings to similar students.
  - **Review request:** the student's "Ask for a review" from the calibration tip.
- Toolbar chips: All, Big gap, Near lock, Locked, Over 48 hours.
- Row: name, signal badge, what happened, strikes (or time window for companies), last event.
- Panel: **Self-rated vs Verified** bar per skill (filled bar = verified, black mark = student's rating), a timeline of every raise and drop with who and why, reason box.
- Decisions:
  - Student: No action, Warn, Lock skill at the verified level, Send to Reports.
  - Company: No action, Warn, Ignore its ratings until reviewed.
  - Review request: Keep rating, Reset rating.
- Thresholds (what counts as a big gap, how many strikes) come from the Rules page.

## 7. Feedback Moderation

- Tabs: Pending, Flagged, Published, Hidden.
- Row: author to subject, rating, flag tag, "Waiting X days".
- Panel: full text, ratings, the relationship ("had an interview on May 12"), author history (how many written, how many rejected).
- Decisions: Publish, Publish with edits, Reject.
- **F1** auto-flag by rules: blocked words, personal info (phone, email), 1 of 5 with no comment, more than 3 negative in a week. Everything else publishes automatically.
- **F2** edits are transparent: the author is told what was removed and why; the published card shows "Edited by Matchline".
- Feedback is allowed only when there is a real relationship (an interview took place, or training).

## 8. Skills & Interests

- Tabs: **Technical skills**, **Interests**, **Soft skills**, **Suggestions**.
- **S3** market-gap card above Technical skills: "SQL is required by 40% of roles and held by 12% of students".
- **Technical skills:** add skill, category and aliases (S1); merge duplicates (S2); usage counts (students who have it, roles that need it).
- **Interests:** what the student wants to work in, independent of their skills. Add interest, category and aliases.
- **S5:** each interest is linked to the skills the field needs (Cloud: AWS, Docker, Linux, Kubernetes). The link never adds skills to a student. It drives "What to learn next" and the interests part of the match score; missing skills still show as Missing.
- **Soft skills:** the 15, locked, "Built in", view only.
- **Suggestions (S4):** skills and interests students typed that do not exist. Add, Map to existing (becomes an alias), Dismiss.

### The 15 soft skills (fixed, built into the backend)
- Communication: Spoken communication, Written communication, Active listening
- People: Teamwork, Conflict resolution, Leadership
- Thinking: Problem solving, Critical thinking, Attention to detail
- Self-management: Planning & time management, Accountability, Initiative
- Growth: Openness to feedback, Learning agility, Adaptability & resilience

## 9. Assessment (replaces Questions)

View only. Shows whether the assessment works. The admin never adds or edits questions.

- Completion rate (started vs finished).
- Drop-off point: the question where students leave.
- Average time to finish.
- Distribution of each of the 15 soft skills across all students (spots questions that are too easy).
- Stuck students (started over 7 days ago, not finished) with "Send reminder".

## 10. Rules (new) **(recommended)**

One page for every rule that raises an alert or a flag. Each rule: name, what it checks, threshold, where it shows, on/off. Edits go to the Audit Log.

- Groups: **Verification risk** (V1), **Feedback flags** (F1, including the blocked words list), **Credibility** (big gap size, strikes before lock, company pattern), **Dashboard alerts** (for example students waiting over 7 days, interviews with no decision over 5 days, a role closing in 3 days with open seats).
- Each rule shows how many items it matched in the last 30 days, so the admin sees if it is too loose or too strict.

## 11. Audit logs **(recommended)**

- One line per action: when, who (admin, company, student, system), what, on whom, reason, before → after.
- Toolbar: search; chips Admin actions, System, Sign-ins, Warnings; filters by admin, by page, date range. Export CSV.
- Every line links to its case. Read only; lines are never edited or deleted.

## 12. Notifications **(recommended)**

Same page as Student and Company. Items: new verification, new report, new request, rule alert, "a case waited over 48 hours". Each opens its case.

## 13. Settings **(recommended)**

Same page as Student and Company (profile, password, theme). Super admin only: admins and roles (invite, change role, remove), and the university email domains list used by student sign-up.

---

# Phase 2: Company changes (after Admin)

- **CO1 Create opportunity**
  - Required technical skills with a minimum level 1-10.
  - Soft skills picked from the 15.
  - Interests picked from the admin list.
  - Weights: Technical, Soft skills, Interests, summing to 100%. Remove "Behavioral Fit" (it repeats soft skills).
  - Ready presets to make it quick (for example "Technical heavy" 60 / 25 / 15), editable after picking.
- **CO2 Candidate profile:** levels 1-10, "Self-rated" vs "Verified by N companies", evidence links for 8-10, "may be tested" hint for 5-7.
- **CO3 Decision dialog after every interview** (hire and reject): the company can raise or lower any technical or soft skill. On a Technical gap for a skill rated 8-10, it shows the evidence and asks "Is the evidence valid?" Valid / Not valid (+ reason: not the student's work, broken link, does not show the skill). Only a confirmed Not valid goes to the admin.
- **CO4** "Report student" on the student profile; wire the existing "Report to Admin".
- **CO5** confirm or deny a student's status request (O1), from notifications and from the student's row in the Pipeline.
- **CO6** search ranking shows Verified skills first.

# Phase 3: Student changes (after Company)

- **ST1 Sign-up flow** (does not exist today; only company sign-up exists):
  1. Basic info: name, university, university email, password. The backend checks the email domain and sends a code. No admin step.
  2. Personal info and preferences: city, work type, online or on site.
  3. Technical skills with a level 1-10. 1-4: knows about it. 5-7: may be tested in the interview. 8-10: evidence links required (GitHub, projects).
  4. Interests (independent of skills).
  5. The built-in scenario assessment. One time only; it cannot be retaken.
- **ST2 Levels 1-10 everywhere** (today Beginner/Intermediate/Advanced and 5 stars): Update profile, Profile, public profile.
- **ST3 Skill trust on the profile**
  - Each skill shows "Self-rated" or "Verified by N companies".
  - After a company lowers a skill: the student can raise it at most +1 above the last verified level, and only after a cooldown or a new interview; the page says "You can raise this to X" or "Locked until …".
  - Below 8 the evidence field goes away. Evidence links can be edited at any time.
  - After 3 strikes the skill locks; "Ask to unlock" sends a request to the admin.
  - Warning after a lowered raise: "Companies rated this lower than you".
  - The exact numbers (+1, cooldown, 3 strikes, how much a skill drops) are backend logic; the frontend shows the result.
- **ST4 Evidence not valid:** the skill's new level, a note and a notification; "Appeal" button.
- **ST5 Interests** separate from skills, with "What to learn next" ("You have 1 of 4 Cloud skills").
- **ST6 Soft skills** on the profile: 15 in 5 groups, % per trait and a group average. Changed only by company calibration after interviews; never by the student.
- **ST7 Edit profile** can change: preferences, technical skills (within the trust rules), interests, evidence links, basic info. Not the soft-skill results.
- **ST8** "Request a review" on feedback received; "Report company" on the company page.

---

# Backend requirements to hand over

- `created_at` / `updated_at` on every table.
- A status history table for every application status change.
- `assessment_completed_at` on the student.
- Per skill: self-rated level, verified level, verified-by count, strikes, locked flag, cooldown end, evidence links.
- University email domain list.
- Rule definitions (thresholds, on/off) readable by the frontend.
