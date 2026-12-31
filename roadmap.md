# KHO KHO LOCK IN 2027 — roadmap

Now: the database is complete with row level security everywhere, public read of approved participants / results / badges only, and no direct writes. Log activity saves results and recalculates stored awards. The organiser dashboard (/admin) has separate administrator sign-in and eight sections: statistics (month and day by day), participants (add with one-time passcode, edit, approve, deactivate, reset passcode, recalculate badges), results (filter by day and person, correct, delete), announcements (shown on the home page when published), export (CSV and .xlsx), Instagram story images (daily summary and cumulative live leaderboard), a weekly Instagram portrait post (weekly totals, category leaders and overall top three) and the audit log. Every admin action runs through asAdmin on the server. Backend email sign-up is switched off. Participants can optionally connect Google after setting their personal passcode; Apple is not included for now. Each activity category can include an optional public-by-link evidence photo, saved with the existing one-entry-per-day update flow. The 38 sample participants, their stored results, passcodes, links and evidence photos are removed. The approved roster is 26 Manchester participants with organiser-issued one-time passcodes. Public pages show the real roster and no generated activity data; connecting those public views to saved results remains pending, and the profile edit form still changes the browser copy only.

Current redesign:
- [x] Shared identity, masthead and editorial homepage
- [x] Rankings, roster, athlete profiles, charts and sporting badges
- [x] Phone activity form and all eight organiser sections
- [x] Desktop/phone checks, interaction tests and final presentation review

The visual overhaul preserves existing data sources, scoring, authentication, server permissions, routes and downloads. All 51 tests passed; desktop and phone checks covered ranking filters, roster search, chart switching, participant sign-in controls and all eight signed-in organiser sections. The evidence-photo flow was checked with a temporary participant: three uploads, reload persistence, organiser links and deletion cleanup. Activity entry loading and day controls were checked with browser-only fixtures, without creating or changing saved results. Madrid 23 remains optional pending a licensed font file.

Next:
- [ ] Switch leaderboards, profiles and home to saved results (public read rules are ready); point the profile edit buttons at the saved-entry form
- [x] Replace the 38 sample participants and all sample data with the 26 real Manchester participants; issue one-time passcodes and verify public pages
- [ ] Organiser area: change the admin password, add further administrators (not asked for yet)

- [ ] Stage 1 — Foundation: web app scaffold, design system (navy / purple / gold), Lovable Cloud, schema + migrations, server-only data access
- [ ] Stage 2 — Sign-in (participant sign-in, attempt limits and sessions built; admin password and participant management pending): admin password (>= 12 chars, from secret), participant passcodes (>= 8 chars, scrypt), attempt limits, sessions, admin participant management
- [ ] Stage 3 — Activity (saved form on /log built; audit log pending): daily submission + editing for any January 2027 day, validation, audit log
- [ ] Stage 4 — Scoring + leaderboards (sample-data UI complete; live data pending): daily F1 points per category, shared higher points for ties with skipped next rank, daily/weekly/monthly, category + overall; tests for scoring and tie rules
- [ ] Stage 5 — Profiles (sample-data UI complete; live data pending): progress charts, activity calendar
- [ ] Stage 6 — Badges and milestones (29 automatic badges in five groups incl. final champions, recalculated on every read; shown on sample profiles and, from saved results, on the Log page; public pages on saved data pending)
- [x] Stage 7 — Admin dashboard: participants, results corrections, statistics, announcements, export, audit log
- [ ] Stage 8 — Polish: home dashboard, joint Manchester + Leicestershire club identity and logos, mobile QA, publish

Confirmed decisions: joint Manchester Kho Kho Club + Leicestershire Kho Kho Club project; both club logos supplied. Ties share the higher points and the next rank is skipped (two tied for 2nd both get 18; next is 4th with 12). Participants may add or edit entries for any day in January 2027, including past days.
