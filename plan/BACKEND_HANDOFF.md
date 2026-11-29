# Backend handoff

Everything the frontend expects from the backend, agreed with the owner (round 2). Read it with `FRONTEND_PLAN_V2.md`.
Requirements describe **what** must happen. **How** (formulas, weights, models) is the backend owner's design, unless a number is given.

---

## 1. Principles

- **The backend computes every score, drop, weight and percentage.** The frontend only shows them.
- **Every admin-controlled number lives in one config store** (section 2). Clients read it at runtime, and messages show the live value.
- **Every admin decision** writes an audit log line (section 8) and sends a notification to the people involved.
- Changes to rules or limits **never apply backwards** to past events.
- **Versioning:** the assessment instrument, the field level texts and the default weights carry a version. Each record stores the version it was made with.

## 2. Platform limits (config store)

Each limit has a key, a value, a min/max sanity bound and the date of its last change. Only the Super admin can change one, and a reason is required.

### Per plan (one column per plan; only `free` exists now)

| Key | Default (free) |
|---|---|
| `student.open_applications_max` | 10 |
| `company.invites_per_week` | 20 |
| `company.open_roles_max` | 5 |
| `company.saved_searches_max` | 5 |

### Integrity (the same for everyone; never sold)

| Key | Default |
|---|---|
| `skill.raise_step` | 1 |
| `skill.raise_cooldown_days` | 7 |
| `skill.lock_after_company_lower_days` | 7 |
| `skill.raises_per_week_max` | 3 |
| `skill.no_raise_before_interview_days` | 3 |
| `skill.strikes_before_lock` | 3 |
| `skill.raise_description_min` / `max` | 20 / 200 characters |
| `noshow.count` / `noshow.window_days` | 2 / 90 |
| `company.new_weight` | 0.75 |

### Operations

| Key | Default |
|---|---|
| `deadline.reply_min_days` / `max_days` | 3 / 5 |
| `feedback.window_days` | 30 |
| `feedback.edit_hours` | 48 |
| `interview.decision_days` | 5 |
| `training.review_days` | 14 |
| `account.deletion_undo_days` | 14 |
| `account.resignup_block_months` | 6 (by phone and by student number) |
| `student.track_change_per_year` | 1 |
| `student.recent_graduate_years` | 2 |
| `verification.sample_percent` | 2 |
| `student.interests_min` / `max` | 3 / 8 |
| `student.skills_min` | 3 |
| `student.no_pause_before_interview_days` | 7 |
| `admin.login_attempts` / `lock_minutes` / `idle_minutes` | 5 / 15 / 30 |
| `company.trusted_device_days` | 30 |
| `company.weight_review_after_interviews` | 10 |

## 3. Entities and fields (minimum)

**User**
- id, role (student / company / admin), email (verified_at), phone (verified_at, unique), password hash, MFA (secret, method, backup codes hashed), devices (id, last_seen, trusted_until), created_at, updated_at, status, suspended_until.

**Student**
- `user_type`: university_student / recent_graduate / course_learner / career_switcher.
- Main track, secondary track (optional).
- City, links, preferences (work modes[], cities[], available_from/to, hours_per_week, paid preference).
- Background:
  - university (id, major text, graduation year);
  - courses[] (name, provider, date, certificate url or file; always self-reported);
  - experience[].
- Verification:
  - badge: verified_student / verified_graduate / none;
  - semester and expires_at;
  - document ids;
  - method: auto / admin;
  - student number (unique per university).
- `assessment_completed_at`, `profile_generated_at` (the student is not visible to companies before this), `open_to_opportunities`.
- Hide settings:
  - hide profile from: sectors[] and companies[];
  - hide opportunities from: sectors[] and companies[].
- Plan.

**Student skill**
- skill_id, self_level (1-10), verified_level (nullable), verified_by_count, verified_in_training (bool), evidence_links[], strikes, locked (bool), locked_reason, cooldown_until.
- history[]: at, from, to, by (student / company id / admin), description (for raises), interview_id.

**Soft skill result**
- skill_key (one of 15), assessment_score (0-100, never changed), company_adjusted_score (nullable), history[], instrument_version.

**Company**
- legal name, trading name, sector_id, size, founded, website, linkedin, description, logo, locations[], documents (licence number + file, tax id + file, profile file), verification status.
- Admin fields: `weight` (0.25-1.5), `difficulty` (1-5), `strength` (computed), `interview_accuracy` (computed), `reviews_on_time` (computed).
- Plan.

**Opportunity**
- type = internship; title, summary (≤150), description, target tracks[], who_can_apply (university_students_only / students_and_graduates / anyone), seats, work mode, city, start date, duration, hours per week, paid (+ amount or range), job chance (yes / no / maybe), deadline.
- Technical skills: [{skill_id, min_level, required: bool, weight_share}].
- Soft skills: [{key, min_score?, weight_share}].
- Interests: [] (no weight).
- `weight_technical` + `weight_soft` = 100; `match_threshold`.
- `reposted_from_id`, status, closed_reason.

**Application**
- student, opportunity, match_at_apply, status, status history (table), deadline for the student's reply, withdraw {stage, reason, text}, the company's answer (shortlisted / not_a_fit + reason).

**Interview**
- application, times, mode, location, messages[], status (scheduled / completed / no_show_student / cancelled_by_student / cancelled_by_company), cancel_reason, cancelled_hours_before, `student_id_checked`.

**Interview decision**
- decision (offer / not_selected), reason (better_fit / skill_gap / behaviour_gap / both).
- Technical ratings: [{skill_id, verdict: as_described / stronger / weaker, gap 1-5?, evidence_valid?, evidence_reason?}].
- Soft ratings: interview-visible keys only, same shape.
- feedback_to_student (≥50 characters on reject), private_note.

**Training**
- application, start, end, review {completion: completed / left_early / stopped_by_company, performance 1-5, would_hire yes / maybe / no, feedback, submitted_at}.

**Feedback (company review by a student)**
- interview_id or training_id, rating, text, anonymous (bool), status (pending / flagged / published / hidden), flags[], edited_by_admin, created_at, editable_until.

**Taxonomy**
- Fields (key; level_texts[10] EN/AR; proof_type; interview_lines for bands 1-4 / 5-7 / 8-10; version).
- Tracks (field, EN/AR names, aliases, hidden).
- Skills (tracks[] at least 1, aliases, own level_texts?).
- Interests (tracks[], aliases, linked_skills[]).
- Sectors (EN/AR, aliases, hidden). No conventional banks sector; "Islamic Banking" exists.
- Approved universities (accepted document types, semester dates, student number pattern).
- Suggestions (kind, text, track, count, status).

## 4. Rules the backend enforces (the frontend only explains them)

### Registration and accounts
- Any email is accepted.
  - Email code and phone code: 6 digits, resend after 60 seconds, max 5 per hour.
  - One account per phone.
  - Re-signup is blocked by phone and by student number for `resignup_block_months`.
- Companies must set up MFA to finish registering (authenticator app, SMS fallback, 10 backup codes). Login = password, then code; trusted device for N days.
- A company cannot post roles or see students until it is approved. Duplicate licence or domain blocks registration. Max 5 registration attempts per device per hour.
- **Admin login** works only at `/aba-9821A/login`:
  - accounts by invite only; MFA required;
  - lock after N failures; idle timeout;
  - generic error message; not indexed by search engines.

### Student verification (automatic)
1. OCR the upload (Arabic and English) and extract the name, university, student number, and semester or date.
2. Check that:
   - the name fuzzy-matches the account (Arabic and Latin forms);
   - the university is in the approved list;
   - the semester is the current one, by the admin's semester dates;
   - the student number matches the university's pattern and is not used by another account;
   - the file metadata shows no editing software.
3. Outcome:
   - All checks pass → badge now, expiring at the end of the semester.
   - Any check unclear → return a specific reason; the student can re-upload.
   - 2 failures or suspected forgery → admin queue "Student documents".
4. A random `sample_percent` of automatic approvals is copied to the admin for review.
5. A forged document found later → badge removed, account suspended, audit log line.

The same flow applies to graduation certificates, giving "Verified graduate".

### Skill levels (student side)
- A student can only raise a skill, by `raise_step`. Each raise needs a description of the configured length; a level of 8+ needs at least one evidence link.
- A raise is blocked when:
  - the skill's cooldown is active;
  - a company lowered the skill within `lock_after_company_lower_days`;
  - the weekly raise limit is reached;
  - an interview for a role that requires the skill is within `no_raise_before_interview_days`;
  - the skill is locked.
- Deleting a skill is allowed only when it has no verified level.
- Strikes: a raise that a company later lowers counts as 1 strike. At `strikes_before_lock` the skill locks at its last verified level, and the student can only send an unlock request to the admin.
- Every change is stored in the skill history. Companies see the history, including the raise descriptions.

### Company ratings (after an interview)
- "Weaker" with gap g, from a company with weight w and difficulty d, lowers the student's **verified** level.
  - **The size of the drop is the backend's design.** It must:
    - grow with g;
    - shrink as w falls;
    - weigh the student's history (repeated gaps weigh more);
    - be small for soft skills.
  - The company never receives the exact drop.
- "As described" verifies the level (verified_by_count + 1). "Stronger" can raise the verified level.
- "Evidence not valid" (company confirmed, skill at 8+) opens an admin Reports case. If the admin confirms it, the drop is applied by the backend's rule, and the student can appeal.
- Only the 6 interview-visible soft skills can be rated in an interview. The assessment score is never overwritten; the company-adjusted score is stored separately.
- Training reviews never change skill levels. They feed the company's track record and `interview_accuracy`.

### Feedback
- Allowed only after an interview with status completed.
  - On a no-show, only the company can write.
  - When the company cancels late, only the student can write.
- One feedback per side per interview, within `window_days`, editable for `edit_hours`.
- A company's interview decision text is visible to that student only. Other companies see only the effect on verified levels.
- An anonymous student review of a company is published only once that company has at least 3 reviews.
- Moderation flags (blocked words, personal information, a 1-star rating with no text, many negative reviews in 7 days) send a review to Flagged. Everything else publishes automatically.

### Applications and interviews
- Enforce `open_applications_max`.
  - Accepting one offer closes the student's other open applications and notifies those companies.
- Invite and offer deadlines are set by the company within the admin range.
- **Withdrawals:**
  - before an interview: reason optional;
  - after accepting an interview time: reason required; less than 24 hours before counts as a no-show;
  - after accepting an offer: reason required, and the profile flag "Withdrew after accepting" is set.
- The same applies to companies: pulling an accepted offer needs a reason and opens an admin Reports case of type "Offer withdrawn"; late cancellations are recorded on the company.
- A no-show is marked by the other side. `noshow.count` within `noshow.window_days` raises a Credibility flag.
- An interview with no decision after `decision_days` → company alert, then the admin queue.
- Closing a role sends a polite automatic reject to every applicant not answered yet. A role closes itself when accepted offers equal the seats.
- **Visibility:**
  - A student hidden from a company or from its sector is excluded from that company's search and invites.
  - Applying anyway reveals the student to that company for that role only.
  - Companies are never told about hiding.
- **Contact details** (phone and email) are returned to a company only after an interview is booked.

### Who can apply
- `university_students_only` requires a valid verified_student badge.
- `students_and_graduates` allows the university_student and recent_graduate types.
- `anyone` allows everyone.

## 5. Matching (what the frontend needs)

- **Match % per (student, opportunity):**
  - It uses the two-level weights (technical vs soft = 100, then the split within each part) and the minimum levels.
  - A missing **Required** skill lowers the match far more than a missing **Preferred** skill.
  - **Verified levels count more than self-rated levels.**
  - Interests carry no weight, but may be used to order a student's list.
- **Threshold:** the opportunity is shown in the matches only of students at or above `match_threshold`. Students below it can still apply if they find the role.
- **Live count endpoint** for the create form: the number of students at or above X%, plus counts at 60/70/80, for the given draft (skills, levels, weights, tracks, who can apply). It must respond quickly; cache it if needed.
- **"Match against a role"** sort in the candidate search.
- **"Lowering SQL to 6 adds N students"** hints for Insights.
- **"Skills companies want"** for a student: the top skills required by roles that match the student and that the student lacks.

## 6. Computed numbers (define precisely; the frontend shows them)

- **Company:**
  - `interview_accuracy`: agreement between the interview verdict and the training outcome for the same students.
  - `strength`: one of 5 bands, from the company's metrics.
  - Suggested `difficulty`, with a reason: from the % of skills the company lowers vs how its hires perform in training.
  - `reviews_on_time`.
  - Withdrawal reasons per company.
- **Algorithm page:**
  - Matching success: outcomes by match band (applied, interviewed, offered, training success).
  - Assessment reliability: the assessment score vs the company adjustment, per interview-visible soft skill.
  - Self-rating accuracy: self level vs verified level, per track.
  - Raises, and raises lowered again.
  - Appeals accepted rate.
  - Effect of company weights.
  - The skills with the most gaps.
  - Versions and their effect.
- **Assessment:** completion rate, drop-off point, average time, distribution per skill, stuck students (started more than 7 days ago, not finished), instrument version.
- **Admin dashboard:**
  - Open cases by type and how long each has waited.
  - Health strip: students waiting more than 7 days with no reply; interviews with no decision after the limit.
  - Funnel for this month's sign-ups.
  - **No company reply time anywhere.**
- **Insights (company):**
  - Reach per role.
  - Funnel per role.
  - The company's own response time per stage.
  - Lost candidates by reason.
  - Scarce skills.
  - How students rate the company.
  - Reposted roles compared.

## 7. Admin queues the backend must produce

| Queue | Comes from |
|---|---|
| Verification: companies | Company registration, and answers to "Request more info" (answered ones go to the top) |
| Verification: student documents | Failed or suspicious automatic checks, plus the random sample |
| Requests: status changes | Student request; sent to the linked company too (confirmed / denied / no reply in 3 days) |
| Requests: skill unlocks | Skills locked by strikes |
| Reports | Company and student reports, feedback disputes, Evidence not valid (and appeals), Offer withdrawn |
| Credibility & Flags | Big gap, near lock, locked, company rates everyone lower, big swings, No-show (students and companies), rating review requests |
| Feedback moderation | Flagged and pending reviews |
| Users: account requests | Delete-account requests |
| Dashboard queue | All of the above, plus late interview decisions and late training reviews |
| Suggestions | Skills, interests, tracks and sectors typed by users |

## 8. Audit log and notifications

- **Audit log line:**
  - who (admin / company / student / system), action, target, reason, before → after, page, link, at.
  - Read only; never edited or deleted.
- **Must be logged:**
  - every admin decision;
  - every limit, rule, weight, difficulty or level-text change;
  - verification results (automatic and manual);
  - skill locks;
  - suspensions;
  - admin sign-ins and lockouts.
- **Notifications (in app + email according to the user's settings; essentials cannot be turned off):**
  - every admin decision, to the people involved;
  - skill changed (with a link to the feedback);
  - interview reminders 1 day and 1 hour before;
  - invite and offer deadlines;
  - accepted offer closing other applications;
  - company status confirmation request;
  - training review due;
  - saved-search match;
  - verification badge granted, failed or expiring;
  - new-device sign-in.

## 9. Security

- Passwords: student 8+, company 10+, hashed with a strong algorithm.
- MFA required for companies and admins.
- Session timeouts per role; device list; sign out everywhere.
- Rate limits on sign-in, codes, registration and uploads.
- Uploads: PDF/JPG/PNG up to 10MB, virus scan, private storage, signed URLs.
- Never return a student's contact details before an interview is booked.
- Never expose the admin URL.
- `noindex` on all admin routes.
- Store anonymous review authors; show them to admins only.

## 10. Soft-skill assessment

- 15 soft skills (this list, not the 20 in the Mawaqif pilot files).
- Scenario-based, adaptive, can be paused and resumed, cannot be retaken.
- Score per skill. The instrument is versioned, and each result stores its version.
- The Mawaqif files are a reference for the approach only: adaptive routing, a server-side seed, an append-only response log, versioned banks, and the assessment kept separate from matching.
