# Frontend plan V2

Agreed with the owner point by point (round 2). Where this file and `ADMIN_AND_NEXT_PLAN.md` disagree, **this file wins**.
Backend numbers, formulas and fields are in `BACKEND_HANDOFF.md`. The frontend never computes a score, a drop or a weight; it shows what the backend returns.

Work rules: every phase is one branch from `origin/main` and one PR. The owner merges. Build, smoke test, phone width check, and screenshots before each PR.

---

## 0. Ground rules that change the whole product

1. **Not only university students.** There are 4 user types: University student, Recent graduate, Course or bootcamp learner, and Career switcher. The UI word stays **"Student"**.
2. **No university email rule.**
   - Any email is accepted; the account is confirmed with an email code and a phone code.
   - One account per phone number.
   - Being a university student is proved by an **optional document** that the system checks automatically. A pass gives the "Verified student" badge for the current semester.
3. **"Major" becomes "Track".** Tracks sit under 5 **fields**:

   | Field | Tracks |
   |---|---|
   | IT | Computer Science, Software Engineering, CIS, Cyber Security, Data Science & AI, Networks & Information Security, Computer Engineering, Business IT |
   | Marketing & social media | Marketing, Digital Marketing, E-commerce |
   | Media & PR | Journalism & Media, PR & Advertising, Radio & TV, Multimedia & Content Creation |
   | Design | Graphic, Interior, Animation & Visual Arts, UX/UI |
   | Business & accounting | Business Administration, Accounting, Finance & Banking, MIS, HR, Logistics & Supply Chain |

   - The track decides which skills and interests the student sees.
   - The field decides the level texts and the proof type.
4. **Skill levels 1-10 everywhere**, with level texts per field.
   - 1-4: basics.
   - 5-7: works alone; may be tested in the interview.
   - 8-10: strong; proof required.
5. **The 15 soft skills stay**, shown as a % per trait.
   - 6 of them can be seen in an interview and companies rate them there: Spoken communication, Active listening, Problem solving, Critical thinking, Openness to feedback, Adaptability & resilience.
   - The other 9 keep their assessment score only.
6. **Skill trust:**
   - Every skill shows "Self-rated", "Verified by N companies", or both levels when a company lowered it.
   - Students can only **raise** a skill, never lower it. Only companies lower skills.
7. **Every limit number comes from the admin** (Platform limits). The UI and its messages read the number; nothing is hard-coded.
8. **Feedback only after an interview marked Completed.** There are three kinds only: interview decision, company review, training review.
9. **No contact details before an interview is booked.** Messages stay inside the platform.
10. **Sectors:**
    - Sectors come from an admin list. There is no conventional banks sector; "Islamic Banking" stays.
    - The admin approves or rejects every company.

---

## Phase 1: Fixes and shared shell (PR 1)

- **Fix the tabs bug.** On the admin pages (Credibility & Flags, Feedback Moderation, and every page that uses `useParam` twice in one click), changing the tab also clears the selected item. The two URL updates overwrite each other.
  - Fix: one URL update that sets both values.
  - Test: click every tab on every admin page.
- **Sidebar for all three portals:**
  - Thin divider lines between groups, and the compact gaps of option C.
  - Admin groups: Dashboard | Verification, Users, Requests, Reports | Credibility, Feedback, Skills & Interests, Algorithm | Rules, Audit logs.
- **Delete dead code:** `pages/company/Feedback.tsx`.

## Phase 2: Shared data and config (PR 2)

This is the base every later phase reads from. It is mock data shaped like the backend.

- **`data/config.ts`: Platform limits.**
  - **Per plan** (only "Free" now): open applications 10, weekly invites 20, open roles 5, saved searches 5.
  - **Integrity, the same for everyone:** raise step 1, raise cooldown 7 days, lock after a company lowers a skill 7 days, max raises per week 3, no raise before an interview 3 days, strikes 3, raise description 20-200 characters, no-show 2 in 90 days, new company weight 0.75.
  - **Operations, the same for everyone:**
    - Response windows: reply deadline 3-5 days, feedback window 30 days, feedback edit 48 hours, interview decision 5 days, training review 14 days.
    - Accounts: deletion undo 14 days, re-signup block 6 months, track change once a year, recent graduate 2 years, verification sample 2%.
    - Profile: interests 3-8, minimum skills 3.
    - Security: admin login 5 tries, 15-minute lock, 30-minute session; company trusted device 30 days.
  - Hook: `useLimit(key)`. Message helpers fill in the numbers, for example "You can't change it again for {n} days".
- **`data/taxonomy.ts`:**
  - Fields (with 10 level texts EN/AR, proof type, and interview test lines per band).
  - Tracks (EN/AR names, aliases).
  - Skills (tracks, aliases, optional own level texts).
  - Interests (tracks, aliases, linked skills).
  - Sectors.
  - Approved universities (accepted documents, semester dates, student number format).
- **`data/softSkills.ts`:** the 15 skills, plus an `interviewVisible` flag on 6 of them.
- **`data/skillTrust.ts`:**
  - Per student skill: self level, verified level, verified-by count, history (with raise descriptions), strikes, lock, cooldown end, and evidence links.
  - Helpers:
    - `canRaise(skill)` returns allowed or blocked, with a reason.
    - `levelText(skill, level, studentTrack)`.
- **Reusable components:**
  - **`LevelPicker`:** 1-10, the field's text under each number, the interview test line, a proof field at 8+, and the honesty notes.
  - **`TrustTag`:** Self-rated / Verified by N / Verified in training.
  - **`StepWizard`:** progress bar, autosave, resume at the same step.
  - **`OtpInput`:** a 6-digit code with a resend timer.
  - **`MfaSetup`:** QR code, code check, 10 backup codes with a "saved" checkbox.

## Phase 3: Admin (PR 3, can split into 3a/3b)

- **Login at the secret URL `/aba-9821A/login`.**
  - No link to it anywhere. `/admin/*` while signed out sends the user to that page and shows nothing of the portal.
  - MFA step with an authenticator app.
  - Lock message after 5 failed tries. Idle session ends after 30 minutes.
  - Generic error message; `noindex`.
- **Full company page `/admin/companies/:slug`.** It replaces the side panel for companies in Users.
  - **Header:** sector, city, size, verified date, status, **Company weight**, **Interview accuracy** and **Strength** (Low to Very strong).
  - **Tabs:**
    - **Overview.**
    - **Interview ratings:** every rating the company gave, and the % of skills it lowered.
    - **Training record:** the interview verdict next to the training outcome, per student.
    - **Weight & difficulty:**
      - Difficulty 1-5, with the system's suggestion and its reason.
      - Weight slider 0.25-1.5 (default 1.0, new companies 0.75), with a live example. A reason is required.
      - An alert after 10 rated interviews.
    - **Activity.**
- **Skills & Interests:**
  - New tab **Tracks & fields:**
    - Manage fields and tracks (add, hide, merge).
    - **Level text editor** per field: 10 levels EN/AR, proof type, interview lines, and a "See it as a student" preview. Every edit is versioned, with a reason.
  - Skills and interests: a required tracks list, a track filter, a Tracks column, a "few skills" warning per track, and the market-gap card per track.
  - A "Custom text" tag on skills that have their own level texts.
  - Suggestions now carry the track and pre-fill it on "Add".
- **Algorithm page** (replaces Assessment):
  - Top numbers: Matching success, Assessment reliability, Self-rating accuracy.
  - **Tabs:**
    - **Matching:** outcomes by match band, with a warning when the bands don't separate.
    - **Assessment:** what we have now, plus the version number and the assessment score next to the companies' rating per skill.
    - **Skill ratings:** raises and raises lowered again; self vs verified per track; appeals accepted; effect of company weights.
    - **Versions & changes.**
  - Filters: period, track, field.
- **Rules:**
  - New section **Platform limits**, in 3 groups (per plan, integrity, operations), with a plan column structure.
  - Min/max bounds on every number, a required reason, and Super admin only.
  - New rules for No-show, late decision, late training review and offer withdrawn.
- **Verification:**
  - New tab **Student documents.** It only receives the cases the automatic check could not settle, plus a random 2% sample of automatic approvals.
  - Reject reasons include "Not allowed by platform policy".
- **Credibility & Flags:**
  - New signal **No-show**, for students and for companies.
- **Reports:**
  - New type **Offer withdrawn**, opened automatically when a company pulls an accepted offer.
- **Dashboard queue:** late interview decisions and late training reviews.
- **Settings:**
  - Remove the email-domain list.
  - Add **Approved universities** (documents, semester dates, student number format).
  - Add **Company sectors** (EN/AR, aliases, hide, merge with the students' hide settings carried over, suggestions, companies per sector, students hiding from each sector).
  - No conventional banks sector; "Islamic Banking" stays.
- **Users:** filters for user type and verification status.
- **Feedback Moderation:** each item shows "Based on interview on {date}" with a link.

## Phase 4: Student (PR 4, split 4a registration / 4b profile and edit / 4c settings and activity)

### 4a Registration (StepWizard)
1. **Type:** University student / Recent graduate / Course or bootcamp learner / Career switcher.
2. **Account:**
   - Name, email, password with a strength meter, phone, terms.
   - Email code, then phone code (resend after 60 seconds, at most 5 per hour).
3. **Contact & links:** LinkedIn, portfolio, city.
4. **Background:**
   - University: optional for non-students. It holds the university and major, both info only.
   - Courses & bootcamps: name, provider, date, certificate (marked Self-reported).
   - Experience.
   - At least one of the three. University students can upload their enrollment document here, or later from Settings.
5. **Track:** a main track and an optional secondary track.
6. **Preferences:**
   - Work mode (more than one), cities.
   - Availability dates and hours per week; paid / unpaid / both.
7. **Technical skills:**
   - The track's skills come first, ordered by demand. The student can search all skills and suggest a missing one. At least 3 skills.
   - `LevelPicker` for each skill; 8+ needs proof.
   - **Honesty messages at 4 moments:**
     - opening this step;
     - choosing 8+;
     - rating 3 or more skills at 9-10 (a soft nudge that never blocks);
     - the review step.
8. **Interests:** the track's interests first, 3-8, suggest a missing one.
9. **Review:** an Edit link for every step.
10. **Assessment intro:**
    - It cannot be retaken, and the student can pause and resume.
    - Then the assessment, then **Generate profile**.
- Autosave. The student is hidden from companies until the profile is generated.

### 4b View profile and Edit profile
- **View profile, in order:**
  1. Header: type and verification badges, track, links, status, Edit profile, See it as a company.
  2. Technical skills, high to low, with `TrustTag`, both levels when a company lowered one, and proof links for 8+.
  3. Soft skills, high to low: top 5 and "Show all 15".
  4. Interests, with "What to learn next" progress.
  5. **Skills companies want** box: top missing skills in the roles that match the student.
  6. Courses and experience.
  7. **Interview history:**
     - A list, newest first.
     - A panel for each interview: the role, the match at the time, interview details and messages, the decision and reason, **what changed** (for example React 7 → 6), "Request a review", "Rate this company" (only after the interview).
  8. Profile strength and an activity summary.
- **Edit profile:**
  - **Locked:** soft-skill results. The name locks once the student is verified.
  - **Editable:**
    - Email (with a code) and phone (with a code).
    - LinkedIn, portfolio, city, preferences, availability.
    - Interests (3-8), proof links, background.
  - **Changing the track:** once a year, automatic, with a warning.
  - **Technical skills:**
    1. No lowering.
    2. Raise by 1 at a time.
    3. Each raise needs a 20-200 character description of what improved; 8+ also needs proof.
    4. Cooldown on that skill after a raise.
    5. Lock after a company lowers the skill.
    6. A new skill uses the `LevelPicker`.
    7. Strikes and lock.
    8. A maximum number of raises per week.
    9. No raise on a skill an upcoming interview needs.
    10. Delete only Self-rated skills.
    11. History shown to companies.
    12. A confirm message before raising.

    Every block explains its reason and when it ends. Locked skills have "Ask to unlock".

### 4c Settings, activity and interview flow
- **Settings:**
  1. **Account & security:** password change with the old password and sign out everywhere; optional 2FA; devices list; new-device email.
  2. **Visibility:**
     - "Hide my profile from" (sectors and specific companies).
     - "Don't show me opportunities from".
     - Open to opportunities; public profile link.
  3. **Notifications:** per type, in app or email. Essentials cannot be turned off.
  4. **Verification:** upload a document, see the result and its reason, and see when the badge expires.
  5. **Requests to admin:** status change, name fix (only after verification), with a list of requests and their status.
  6. **Data & account:**
     - Download my data, pause the account, request deletion (14 days to undo).
     - Blocked with an interview within 7 days or while In training.
- **Applications:**
  - Limit on open applications.
  - Accepting one offer closes the others.
  - Invites and offers show their deadline.
  - Withdraw:
    - after applying: reason optional;
    - after accepting an interview time: reason required; counts as a no-show when less than 24 hours before;
    - after accepting an offer: reason required, recorded as "Withdrew after accepting".
  - Warning before applying to a hidden company.
  - "Your match is below what this company asked for" note.
  - "University students only" roles require the badge.
- **Interview prep page:**
  - The skills the role needs, with the student's level.
  - The skills that will be tested (5+).
  - The student's proof links and raise descriptions.
- **Reminders** 1 day and 1 hour before an interview. **Notification** when a skill changes, with a link to the feedback.
- **Feedback page, 3 tabs:**
  - **To write:** interviews with no review yet, and the time left.
  - **Received:** decisions and training reviews, with "Request a review".
  - **Given:** status; can be edited for 48 hours.
  - The company review has an "anonymous to the company" option.
  - Remove the global "Add feedback" button and the company drop-down.

## Phase 5: Company (PR 5, split 5a registration / 5b opportunities / 5c interviews, feedback, insights)

### 5a Registration (StepWizard)
1. **Account:** name, job title, work email (a free email is allowed but marked High risk), password with 10+ characters, phone, email code.
2. **MFA (required):** `MfaSetup` (app, SMS fallback, backup codes). Login asks for the code, with "Trust this device".
3. **Company:**
   - Legal and trading name, sector from the list, size, year founded.
   - Website, LinkedIn, description (100-1000 characters), logo.
4. **Locations:** one or more.
5. **Documents:** licence number and file, tax ID and file, company profile (optional). PDF/JPG/PNG up to 10MB.
6. **Review and agree:**
   - Terms and privacy.
   - "The information is true and I am authorized".
   - The student policy (no free work as test tasks, honest ratings).
- **After submitting:** an "Under review" page. The company can edit its profile but cannot post roles or see students.
- Autosave, a duplicate block, and no staff accounts.

### 5b Opportunities
- **Create** (Internship only, 7 steps):
  1. **Basics:**
     - Title, a 150-character summary, a full description, target tracks.
     - **Who can apply**, seats, work mode and city.
     - Start date, duration, hours.
     - Paid or unpaid (with the amount), job chance after, deadline.
  2. **Technical skills:** minimum level (`LevelPicker` texts), Required or Preferred.
  3. **Soft skills:** from the 15; warn above 7.
  4. **Interests:** no weight.
  5. **Weights:**
     - Technical vs Soft adds up to 100, with presets 70/30, 50/50 and 30/70.
     - A split per skill (equal by default), showing each skill's effective weight.
     - **Threshold:** "Show to students with X%+ match", with a live count, a 60/70/80 breakdown, and a warning when there are fewer students than seats × 3.
  6. **Training details.**
  7. **Review:** publish or save as a draft.
- **Closed tab with "Post again"** and "Start from a past opportunity":
  - Copies everything except dates, applicants and stats.
  - Shows a "Last time" card and a warning when a skill was merged.
  - Links the new role to the old one.
  - A re-applying student shows "Applied before · Not selected".
- A role closes itself when accepted offers equal the seats.
- The weekly invite limit and the open roles limit are shown.

### 5c Candidates, interviews, feedback, insights
- **Candidates:**
  - **Filters:** text, track, user type, Verified student only, skills with a minimum level and "Verified only", soft skills with a minimum %, interests, availability, city and work mode, graduation, university, open to opportunities.
  - **"Match against a role"** sort.
  - **Card:** top 3 skills with `TrustTag`, top 2 soft skills, Invite, Save.
  - **Saved searches** with alerts.
  - Hidden students never appear. Contact details appear only after an interview is booked.
  - **Report student.**
- **Decision dialog after every interview (5 steps):**
  1. Send offer, or Not selected with a reason.
  2. **Technical skills:**
     - Shared skills only, with the student's level and its text.
     - As described / Stronger / Weaker; Weaker opens a gap of 1-5, each number with its text.
     - Skills at 8+ add "Is the evidence valid?".
     - The "Skill gap" reason needs at least one Weaker.
  3. **Soft skills:** the 6 interview-visible ones only.
  4. Feedback to the student (required on reject, 50+ characters) and a private note.
  5. Review: "Your ratings update the student's verified levels". The company never sees the size of the drop.
  - Also in this flow: a "Student ID checked" checkbox, marking a no-show, and an interview cancel reason.
- **Training review** at the end of training:
  - Completed / left early / stopped by company; performance 1-5; would hire; short feedback.
  - Shown in the dashboard "Waiting for you" and in the Pipeline.
- **Every applicant gets an answer:** Shortlisted, or Not a fit with a quick reason. Closing a role sends a polite automatic reject to the rest.
- Interviews with no decision after the limit show an alert. Pulling an accepted offer needs a reason (it goes to the admin automatically).
- **Status confirmations:** the company confirms students' status requests from its notifications and from the Pipeline row.
- **Feedback page, 3 tabs:**
  - **To write:** pending decisions and training reviews due.
  - **From students:** with "Report to Admin" wired to the admin Reports page.
  - **Given:** can be edited for 48 hours.
  - Remove the 5 category ratings and the "Student Feedback" tab.
- **Company profile:** "Training track record" and "Reviews on time". Interview cancellations by the company are shown.
- **Insights:**
  - A "Needs attention" block at the top.
  - Reach per role.
  - Funnel per role, with the company's response time per stage.
  - Why candidates are lost.
  - Scarce skills, with "lowering to N adds X students".
  - Rating accuracy and reviews on time.
  - How students rate the company.
  - Reposted roles compared.
  - Filters: role, period. No charts that don't lead to an action.
- **Notifications:** saved-search match, invite reply, status confirmation request, training review due.

## Phase 6: Final pass (PR 6)

- Dark mode and phone check of every new screen.
- Cross-portal check: every button that sends something to the admin lands in an admin queue, with a decision, a reason, an audit log line and a notification back.
- Update `REDESIGN_PLAN.md` with the decision log.

---

## Order and why

1. Fixes and shell first, so every later PR builds on a clean base.
2. Shared data and config next, because Admin, Student and Company all read the same tracks, levels and limits.
3. Admin before Student, because the admin owns the lists (tracks, skills, sectors, universities, limits) that registration needs.
4. Student before Company, because companies search and rate students, so the student profile shape must exist first.
