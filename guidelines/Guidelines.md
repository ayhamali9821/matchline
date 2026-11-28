# Matchline: UI guidelines

These rules govern every frontend change. Values (hex codes, sizes, durations) live in `plan/REDESIGN_PLAN.md`; this file is the review checklist. Every rule was approved by the project owner on 2026-11-28.

- **[F]** Firm: a change that breaks it is not merged.
- **[C]** Conditional: allowed only when the stated condition holds. Say which condition applies.

## Reference bans (owner's original audit points)
1. No default purple-to-blue gradients.
2. No gradient-filled headlines.
3. No decorative emojis in headings.
4. Headings and body text never share the same visual weight.
5. No colored card borders without a purpose.
6. No glassmorphism that reduces readability.
7. No dark theme with weak contrast.
8. No three identical cards in a row when the content calls for another layout.
9. No decorative badges above every section heading.
10. No single icon reused for unrelated meanings.
11. No UI library component left in default styles that clash with the product.
12. No scroll-triggered entrance animations repeated across sections. **Approved exception:** the landing page spine (one continuous line and its branches), landing page only.
13. No cursor-following glow effects.
14. Buttons never lose contrast on hover.
15. Spacing between related elements is consistent.
16. No overuse of em dashes.
17. No vague marketing lines that could describe any business.
18. No italic serif text used as a generic premium accent.
19. No type pairing chosen without regard for the brand.
20. No grain textures layered over gradients by default.

## A. Color
- A1 **[F]** TSX uses color tokens only. No raw palette utilities (`bg-blue-600`) and no hex values.
- A2 **[F]** Every new token is defined for both light and dark in the same change.
- A3 **[F]** The primary button is ink (black in light, white in dark). The signal color (teal in light, ice blue in dark) is used only for the match score, matched skills, the focus ring and the progress status family.
- A4 **[F]** Status colors come only from the five-family map. No page picks its own.
- A5 **[F]** A match score is never red. Below 70% it is grey. Red means Rejected only.
- A6 **[F]** Avatar and logo fallbacks are initials on neutral grey. Never a gradient.
- A7 **[F]** Hover shifts a shade of the same color. It never introduces a new hue.
- A8 **[F]** Text meets 4.5:1 in both themes. Input borders and the focus ring meet 3:1.
- A9 **[F]** No purple, no blue-to-purple gradient, no neon and no glow anywhere.

## B. Typography
- B1 **[F]** Fraunces is used for h1 and h2 only, at 600 or 700. Never italic.
- B2 **[F]** Everything else uses Instrument Sans: 400 body, 500 labels, 600 card titles.
- B3 **[F]** Admin portal: Fraunces on the page title only.
- B4 **[F]** Scores and table figures use tabular figures.
- B5 **[F]** Adjacent heading levels differ visibly in size or weight.
- B6 **[F]** Long text is capped at about 70 characters per line.
- B7 **[F]** Labels and table headers are sentence case, not all caps.
- B8 **[F]** No third typeface.

## C. Layout and spacing
- C1 **[F]** Density: S2 for student and company portals, S1 for admin.
- C2 **[F]** One spacing scale on a 4px base. The gap between related items is at most half the gap between groups.
- C3 **[F]** Portal header: page title left, live summary exactly centred, search and theme switch right.
- C4 **[F]** Landing page: navbar and footer span the full width to the corners; sections follow the spine table in the plan.
- C5 **[F]** Admin lists over about 10 items render as tables, not card stacks.
- C6 **[C]** Card grids only for items compared side by side (for example opportunities). Steps and stages use a line or timeline.
- C7 **[F]** No horizontal page scroll at 375px. Wide tables scroll inside their own container.
- C8 **[F]** On mobile, a card's primary action is visible without expanding the card.
- C9 **[F]** A page's primary action (for example "Create opportunity") sits on the right, directly under the header, above the content.

## D. Cards and surfaces
- D1 **[F]** Three radii only: 6px cards and dialogs, 4px buttons and inputs, 3px chips and badges.
- D2 **[F]** Cards use the H6 border and soft shadow. Dropdowns, menus and dialogs use the same shadow.
- D3 **[F]** `Card` has no default inner spacing that pages must override.
- D4 **[F]** Only clickable cards change on hover, and the whole card is the click target.
- D5 **[C]** A colored side rail on a card only when it encodes a state (for example overdue). Never decoration.
- D6 **[F]** No card nested inside a card.
- D7 **[F]** Candidate cards have no inner dividers; separation is by spacing. 16px between stacked candidate cards.
- D8 **[F]** The opportunity card (D5) and candidate card (W2) follow the plan exactly. No field is added or removed without the owner's decision.

## E. Badges and status
- E1 **[F]** Badge variants are named by meaning (`status-waiting`, `skill-match`, `skill-missing`), not by color.
- E2 **[F]** Status badges use the calm U1 style, always carry the status word, and use the same word in every portal.
- E3 **[F]** Waiting statuses read: Pending, Awaiting your reply, Under admin review.
- E4 **[F]** Matched skills are solid in the signal color (K5); missing skills are dashed with "+". The difference never relies on color alone.
- E5 **[F]** Interests and any non-matching information are neutral grey chips.
- E6 **[C]** Collapse skills beyond 6 into a "+N" chip, except while the user is editing the list.
- E7 **[C]** No badge above a section heading unless it shows a state, count or filter.
- E8 **[F]** Posted date is a neutral badge with a clock icon in the card's bottom row (P3).

## F. Match score
- F1 **[F]** One shape everywhere: the M4d half gauge with the number inside, from one shared component. Pages never restyle it.
- F2 **[F]** A score always has its one-line reason beside it or one interaction away.
- F3 **[F]** A score always states which opportunity it is for. On candidate cards: "Skills for <opportunity>".
- F4 **[F]** The reason and the skills are computed against the shown opportunity, not all of the student's skills.
- F5 **[F]** Improvement hints (for example "Add SQL") are worded as estimates and come from data, never marketing copy.
- F6 **[F]** No brain icon and no AI wording next to a score.

## G. Icons
- G1 **[F]** One icon per meaning across the product. The star means rating only; Feedback uses a speech bubble.
- G2 **[C]** Icons in headings only where they speed up navigation, such as link lists.
- G3 **[F]** Icon-only buttons have an `aria-label` and a visible name on hover. In the dock the name appears with the D3 stretch.
- G4 **[F]** `BrainCircuit` is removed from the whole product.

## H. Buttons and forms
- H1 **[F]** One primary button per section. Other buttons are secondary or quiet (S3).
- H2 **[F]** Danger buttons use the light red background with red text. Confirmations name the object ("Reject Alex Chen?").
- H3 **[F]** Every interactive element has a 2px focus ring in the signal color.
- H4 **[F]** Form errors appear as text under the field, on blur or on submit, never on every keystroke.
- H5 **[F]** Button labels name the outcome ("Invite to interview"), not "Submit".
- H6 **[C]** A loading spinner in a button, with the label kept, only when the wait exceeds about 300ms.

## I. Motion
- I1 **[F]** Every motion has a job: confirm an action, show where something came from or went, show a state change, or be the landing page moment.
- I2 **[F]** Portals and other pages use M2 (calm); the landing page uses M3 (cinematic). Every motion uses the shared tokens.
- I3 **[F]** Animate `transform` and `opacity` only, with the `motion` library. No new motion library.
- I4 **[F]** With reduced motion, nothing moves and nothing breaks.
- I5 **[F]** No section fade-ups. The only exception is the landing page spine.
- I6 **[F]** Scrolling is always native: never hijacked or slowed.
- I7 **[F]** The hero intro can be skipped by a click or scroll and does not replay in the same visit.
- I8 **[F]** In the pipeline, only the moved card animates, not the whole board.

## J. Content
- J1 **[F]** The name is Matchline everywhere. No word or icon suggests AI.
- J2 **[F]** Every number on the landing page is real or removed; decided with the owner at implementation time.
- J3 **[F]** Headlines name the user and the outcome, never lines that fit any company.
- J4 **[F]** The same thing has the same name everywhere (Opportunity, Candidate).
- J5 **[F]** Empty states say what is missing and the next step.
- J6 **[C]** Avoid overusing em dashes.

## K. States and accessibility
- K1 **[F]** Every data view has empty, loading (skeleton shaped like the content) and error-with-retry states, and survives long names.
- K2 **[F]** Headings follow a real order: h1, then h2, then h3.
- K3 **[F]** Dialogs and drawers close on Esc and return focus to the control that opened them.

## L. Working rules
- L1 **[F]** Dead code is never edited; it is deleted in the first stage.
- L2 **[F]** When editing a file over 800 lines, extract the edited part into its own file; do not rewrite anything else.
- L3 **[F]** No new UI library. MUI and Emotion stay unused.
- L4 **[F]** Each stage: build passes, `scripts/ui-audit.sh` does not rise, checked at 375px and 1440px in light and dark with hover and keyboard focus, and the report says honestly what was and was not tested.
- L5 **[F]** Before each role and each page, list the planned changes and wait for the owner's go-ahead.
- L6 **[F]** Any change to a route, permission, form behavior or matching logic is its own decision.

## Token reference (stage 0)
Values live in `src/styles/theme.css` (light in `:root`, dark in `.dark`); Tailwind names in `src/styles/tailwind.css`.

| Purpose | Tailwind utility |
|---|---|
| Page, card, text | `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground` |
| Primary button (ink) | `bg-primary text-primary-foreground hover:bg-primary-hover` |
| Secondary button | `border-secondary-border hover:border-secondary-border-hover` |
| Quiet button hover | `hover:bg-quiet-hover` |
| Danger | `text-danger bg-danger-tint` |
| Disabled | `bg-disabled-bg` |
| Signal (score, matched skill, progress) | `bg-signal text-on-signal`, `text-signal`, `bg-signal-tint` |
| Status families | `text-status-{neutral,waiting,progress,positive,negative}` with `bg-status-…-bg` |
| Match score gauge | `score-high`, `score-low`, `score-track` |
| Borders | `border-card-border` (cards), `border-divider` (inside cards), `border-input` (inputs) |
| Shadow | `shadow-soft` (cards, menus, dialogs) |
| Radius | `rounded-lg` 6px (cards, dialogs), `rounded-md` 4px (buttons, inputs), `rounded-sm` 3px (chips, badges); `xl`/`2xl` also resolve to 6px and `rounded` to 4px |
| Fonts | `font-display` (Fraunces, h1 and h2 only), `font-sans` (Instrument Sans, default); numbers use `tabular-nums` |
| Motion | `ease-m2` with `--dur-m2-hover/small/large` (portals), `ease-m3` with `--dur-m3-*` (landing) |

Legacy names (`--bg-main`, `--text-main`, `--success-*`, `--ai-*`, ...) point at these tokens until the pages using them are converted; new code never uses them.
