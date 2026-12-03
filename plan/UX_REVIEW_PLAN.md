
## Implementation log
- **Unverified company:** backend lock in matchline-backend#10; waiting page in #51.
- **Student:** navigation, next-step bar (D3) and welcome page (W3) in #52.
- **Admin:** one role and 6 tabs in #53.
- **Create opportunity and form error rules:**
  - The new 4-step flow, plus the shared `StepWizard` error rules (also used by both sign-up wizards).
  - Words become numbers only in `toRoleDraft`:
    - Levels: Basic 3, Working 5, Strong 8.
    - Importance: Essential 3 (Required), Important 2, Nice to have 1, normalised to 100.
    - Smart weight: IT 70 / design 60 / others 50, plus 5 × (technical essentials − soft essentials), plus 2 × (technical count − soft count), clamped to 40–80 and rounded to 5.
    - Reach: Wide 55, Balanced 65, Selective 80.
    - Soft level is sent as `target`.
  - **Still to do:** the editing-after-publishing flow, which needs the applications backend (Sprint 3).
