# UX and logic review (December 2026)

Agreed with the owner, one decision at a time. Nothing here is built yet; it becomes the next implementation plan.
Goal: anyone, technical or not, finds every screen easy. Each choice reveals the next one.

## Review order
1. Company: create and edit an opportunity.
2. Student dashboard: where to go next.
3. Admin tabs: fewer and grouped.
4. Remaining screens.

## 1. Create opportunity

### Structure: 4 steps
1. **"What is the opportunity?"**
   - Title and field/track first. Then one question at a time: who can apply, seats, work mode (city only if on site), dates and length, paid (amount only if paid), summary and description.
   - "Copy a past opportunity" at the top fills every step.
2. **"What should they know?"**
   - Only the skills of the chosen track. Choosing a skill reveals its level and its importance.
   - Soft skills work the same way.
   - Suggestions from similar opportunities.
3. **"Who should see it?"**
   - Weight preset card, threshold card, live student count, and training details (optional).
4. **"Review and publish"**
   - A preview of the card exactly as students see it.
   - "Edit" next to each section jumps back to its step.
   - Publish, or save as a draft.

**On every step:**
- Back always works. On step 1 it asks "Save as draft?" and leaves.
- Drafts autosave.
- A progress bar with step names; finished steps can be clicked.
- An exit button.

### Company never types a number, except the one ordered custom slider
- **Technical level (word, hidden minimum):** Basic (3), Working (5), Strong (8).
- **Soft-skill level:** Good (50), Strong (70), Excellent (85).
- **Importance per skill:** Essential (= Required), Important (Preferred, weight 2), Nice to have (Preferred, weight 1). Weights inside each side are 3/2/1 normalised to 100.
- **Technical vs soft, as cards:**
  - **Smart (default):** starts from the track (IT 70/30, marketing and media 50/50), adjusted by how many skills and how many essentials each side has, kept between 40 and 80.
  - **Balanced:** 60/40.
  - **Skills first:** 80/20.
  - **People first:** 40/60.
  - **Custom:** one slider, 20–80 in steps of 5, always adding to 100. It shows the live count while moving and has "Back to Smart".
  - Per-skill weights are **never** numbers, in any card.
- **Who sees it, as cards:** Wide (55), Balanced (65, default), Selective (80).
- **Result line:** the computed split ("Technical 68% · Soft 32%") is shown read-only.

### Matching precision (owner's goal: same profile shape, different %)
- Students are always compared by their exact numbers; words exist only on the company side.
- **Soft-skill bonus above the target is gradual:** +1/3 percentage point per point above, up to +5% at 15 points above. This replaces the flat bonus in matching decision M2.
- **Match % display:** whole numbers. Ranking uses the full raw value.

### Options still open
- (a) Templates per track.
- (b) Live hints while writing ("this level is rare").
- (c) Editing after publishing: same steps; changes don't affect students who already applied.

### Form errors (rule for every form on the site)
- "Next" and "Publish" are never disabled.
- On click with problems:
  - Scroll to the first problem and put the cursor in it.
  - The field gets a red border, an ⚠ icon and a specific message under it ("Choose the application deadline", not "Required").
  - With 2+ problems, a summary box at the top of the step: "2 things left", each line linking to its field.
- Errors clear as soon as the field is fixed. Format checks run when the user leaves a field; empty fields are reported only on Next.
- Mark "(optional)" on the few optional fields instead of asterisks on everything.
- The bottom bar shows "2 left" next to Next.
- On mobile, scroll so the keyboard doesn't cover the field.
- Steps in the progress bar can be visited freely; a step with problems shows ⚠. Publish lists everything missing from all steps.
- Screen-reader support beyond the basics is not a goal (owner).

### Step 1 details (owner accepted recommendations)
- **Order:** title, then field (cards), then the tracks of that field, then who can apply, work mode (city only if on site or hybrid), dates (week presets 4/8/12/24; deadline before start), seats (−/+), paid (amount and monthly/total only if paid), job chance, summary (150 characters) and description (with a writing hint).
- **Live preview:** a card preview on the side on desktop; a "Preview" button on mobile.
- **"Copy a past opportunity":** at the top of step 1 and on the opportunities page.

### Step 2 details
- **Technical skills:** the chosen track's skills first ("most requested"), with search for the rest. Choosing a skill opens level buttons (with the field's level description) and importance buttons. **Default: Working + Important.** Suggestions from similar opportunities.
- **Soft skills:** the 15 grouped by the 5 groups; same level and importance buttons.
- **Hints (owner: useful):**
  - A rare level ("React Strong: 6% of students").
  - More than 8 soft skills ("weakens each one"; 3–6 recommended).
  - No Essential skill.
- **At least one skill is required.**
- **Interests:** stay in step 2 below the skills, optional, **pre-selected from the chosen skills** through the interest–skill links; the company can add or remove them.

### Step 3 details
- **Live counter at the top:** the number of matching students, a small distribution chart and the count above 80%. It updates on every change (300 ms delay), with a plain-language line ("enough to expect applicants" or "⚠ few: try wider settings").
- **Weight cards:** Smart is preselected and shows the computed split read-only. Each card has a one-line explanation. Clicking a card updates the counter.
- **Threshold cards:** each shows its student count; Balanced is preselected.
- **Training details:**
  - Required: **supervisor** (name and title) and **what the student will learn** (1–2 sentences).
  - Optional and collapsed: **phases**.
- **Next with defaults:** the company can go Next with every default untouched.

### Step 4 details
- **Preview:** the card exactly as students see it, plus "See full page".
- **Summary:** section by section, each with "Edit".
- **Publish:** opens a confirmation ("This reaches 312 students. Publish?").
- **After publishing:** a success screen with three buttons: view it, copy it, back to opportunities.

### Editing after publishing (owner decisions)
- **Same 4 steps:** "Edit" opens the four steps pre-filled.
- **On save, the system asks one question:** does this change affect anyone who applied?
  - **No** (description, extending the deadline, more seats, details): saved at once.
  - **Yes:** a confirmation shows who is affected before saving ("3 applicants no longer match and will be removed with an apology; 11 stay", with "See names").
- **"No longer matches" means either:**
  - (a) the student now fails "who can apply"; or
  - (b) the student was at or above the threshold when applying and is below it after the edit.
  - Students who applied while already below the threshold stay.
- **Stages:**
  - **Applied and under review:** removed automatically by the rule above.
  - **Interview and later:** never removed automatically. The company decides per student ("continue or cancel"). Cancelling follows the post-interview rejection flow, with a reason and a notification.
- **Apology notification to removed students:** the company and opportunity, the exact reason (for example "React now requires Strong; your level is Working"), and 3 similar opportunities that fit them.
- **Notifications to remaining applicants:** only for important changes (pay, work mode, start date).
- **Change history:** "Last edited 3 Dec · see changes" on the opportunity page, for the company and the admin.
- **Seats can't go below the number already accepted.**

## 2. Student dashboard and navigation (owner decisions)
- **Navigation:** keep the current tabs (Home, Companies, Opportunities, My activity, Feedback).
  - **Profile** moves out of the avatar menu into the sidebar.
  - **Feedback** appears only while there is something to do: a review the student must write (with a count), or new unread company feedback. It hides again once done and read.
  - Past feedback lives in My activity (per application) and in the profile's interview history. The page still opens from a direct link or a notification.
- **Dashboard, option D3:** a slim highlighted next-step bar at the top: icon, one line, one button. It changes with the student's state: assessment unfinished, profile incomplete, no applications, waiting, interview, offer, in training. The rest of the dashboard stays as today: path, profile, this week, matches.
- **Welcome for new accounts, option W3:** one centred card with a single "Start the assessment" button ("about 60 minutes · pause any time"), and the 3 steps as a small line below.

## 3. Admin navigation (proposed; owner to confirm the open points)
- **Today:** 11 sidebar tabs (Home | Verification, Users, Requests, Reports | Trust, Feedback moderation, Skills, Algorithm | Rules, Logs), all equally weighted. Daily queue work is mixed with rare platform settings.
- **Proposal: 5 tabs. No page is removed; pages are grouped as inner tabs.**

  | Tab | Inner tabs |
  |---|---|
  | **Home** | Summary of what is waiting and overdue |
  | **📥 Waiting for you** (count badge) | Verification · Requests · Reports · Feedback moderation; each with its count; oldest first; over 48 h highlighted |
  | **👥 People** | Users (students and companies) · Trust and credibility |
  | **⚙️ Platform** | Skills and tracks · Algorithm · Rules and limits |
  | **📜 Logs** | Audit log |

- **Open points (my recommendation in brackets):**
  1. Confirm the 5-tab split [yes].
  2. Trust and credibility under People or Platform [People].
  3. The admin's own settings (password, MFA) stay in the avatar menu [yes].

## Status
- Planning only. Nothing is built until the review is finished and priorities are set.
- **Next to review (owner):** remaining screens, and any more algorithm points the owner wants to revisit.
