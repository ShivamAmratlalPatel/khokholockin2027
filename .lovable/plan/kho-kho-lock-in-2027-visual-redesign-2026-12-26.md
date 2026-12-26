# KHO KHO LOCK IN 2027 visual redesign

## Direction

A bespoke sports competition identity: navy-led, sharp editorial composition, condensed broadcast-style numbers, restrained purple accents and selective gold podium highlights. Both clubs retain their existing logos and equal prominence. No generated photographs, replacement logos, neon, glass effects or decorative glow.

## Inspection findings

- Existing pages are Home, Leaderboards, Athletes, individual athlete profiles, Log activity and Organiser area.
- Shared colours and typography live in `src/styles.css`; navigation and club logos are reusable components.
- The current presentation relies on rounded cards, gradient surfaces, pill controls and repeated boxed statistics.
- Athlete profiles already contain charts, calendar, history, rankings and grouped achievements. Activity logging and all eight organiser sections already exist.
- Home and public athlete/ranking pages currently use labelled sample data. Saved submissions and organiser tools use their existing separate data access. This design request will not change either source or fabricate replacement values.
- Existing assets contain the two club logos, but no sporting photographs or Madrid 23 font file. The current web fonts are Barlow and Barlow Condensed.

## Stage 1 — Identity, shared shell and homepage

- Set the supplied navy, purple, light-purple, gold and white palette through shared semantic colour tokens.
- Introduce Antonio for supporting typography and keep Barlow Condensed for prominent sports scores. Use a strong condensed heading fallback until a licensed Madrid 23 font is supplied; do not obtain an unlicensed copy.
- Replace rounded, glowing navigation with a compact championship masthead, clear active links, solid surfaces and a comfortable phone navigation bar.
- Compose the homepage around **KHO KHO / LOCK IN.2027** and **31 DAYS. THREE DISCIPLINES. ONE CHAMPION.**
- Make the existing countdown prominent; display athlete count, challenge duration and disciplines as an editorial statistics strip, rather than three boxed cards.
- Present daily disciplines as aligned, distinct performance panels; elevate the overall top three, retain places four and five, and preserve points today, movement and club information.
- Give discipline leaders a stronger typographic treatment; retain announcements, scoring explanation and all current links.

## Stage 2 — Rankings and athlete pages

- Restyle ranking controls as clear period tabs and discipline switches without changing their URL behaviour or calculations.
- Create a distinctive podium treatment from the existing standings, keeping full ranking rows, numerical alignment, club identity and mobile readability.
- Give the athlete directory a roster-like layout and profiles an athlete identity header, large rank/points display and less repetitive totals.
- Refine existing charts with useful axis titles, consistent brand colours and their existing tooltips; preserve chart filters, progress, calendar and entry editing.
- Present achievements as competition patches or medals using existing rule-driven icons and award states, not emoji. Keep all badge descriptions, targets and progress.

## Stage 3 — Activity and organiser tools

- Refine participant sign-in and activity entry with large touch controls, clear discipline labels, strong input hierarchy and a prominent save action.
- Preserve passcode replacement, saved-entry loading, date selection, validation, update behaviour and achievement notices.
- Restyle organiser sign-in and all eight sections consistently: statistics, participants, results, announcements, stories, weekly post, export and audit log.
- Keep every organiser control, permission check and download available. Existing story/post image generation remains unchanged; this stage refines its dashboard controls and previews only.

## Stage 4 — Verification

- Inspect Home, Leaderboards, athlete directory/profile, Log activity and Organiser area at desktop 1280 × 1800 and phone 390 × 844.
- Exercise navigation, ranking periods/categories, athlete search, chart switching, calendar controls and organiser section switching where credentials permit.
- Check keyboard focus, phone overflow, touch targets, colour contrast and reduced-motion behaviour.
- Run existing app tests and resolve any new app-check errors. Review the final changes to confirm no scoring, authentication, server permissions, schema or data-source changes.

## Technical boundaries

Changes are limited to presentation, layout, existing UI components and shared typography/style tokens. No database migrations, new authentication, changes to server actions, scoring or badge rules, or route removals. Existing semantic colour utilities remain the source of colour styling.

Delivery follows the four stages above, with a visible milestone after the shared identity and homepage before the remaining pages are refined.

## Optional input

A licensed Madrid 23 webfont can replace the heading fallback when supplied. No photography or font upload is required to begin the approved redesign.