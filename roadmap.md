# KHO KHO LOCK IN 2027 — roadmap

Now: Lovable Cloud is on. The Log activity form is live: pick name, passcode sign-in (one-time passcode must be replaced at first sign-in), pick a January day, save or update one entry per day in the database. Home, leaderboards, athlete list and profiles still show deterministic sample data, and the profile edit form still changes the browser copy only.

Next:
- [ ] Switch leaderboards, profiles and home to saved entries; point the profile edit buttons at the saved-entry form
- [ ] Replace the 38 sample participants with the real list (waiting on the user), then issue fresh one-time passcodes
- [ ] Admin dashboard: reset a passcode, add/remove people, corrections

- [ ] Stage 1 — Foundation: web app scaffold, design system (navy / purple / gold), Lovable Cloud, schema + migrations, server-only data access
- [ ] Stage 2 — Sign-in (participant sign-in, attempt limits and sessions built; admin password and participant management pending): admin password (>= 12 chars, from secret), participant passcodes (>= 8 chars, scrypt), attempt limits, sessions, admin participant management
- [ ] Stage 3 — Activity (saved form on /log built; audit log pending): daily submission + editing for any January 2027 day, validation, audit log
- [ ] Stage 4 — Scoring + leaderboards (sample-data UI complete; live data pending): daily F1 points per category, shared higher points for ties with skipped next rank, daily/weekly/monthly, category + overall; tests for scoring and tie rules
- [ ] Stage 5 — Profiles (sample-data UI complete; live data pending): progress charts, activity calendar
- [ ] Stage 6 — Badges and milestones (29 automatic badges in five groups incl. final champions, recalculated on every read; shown on sample profiles and, from saved results, on the Log page; public pages on saved data pending)
- [ ] Stage 7 — Admin dashboard: corrections, flags, resets, export
- [ ] Stage 8 — Polish: home dashboard, joint Manchester + Leicestershire club identity and logos, mobile QA, publish

Confirmed decisions: joint Manchester Kho Kho Club + Leicestershire Kho Kho Club project; both club logos supplied. Ties share the higher points and the next rank is skipped (two tied for 2nd both get 18; next is 4th with 12). Participants may add or edit entries for any day in January 2027, including past days.
