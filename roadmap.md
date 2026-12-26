# KHO KHO LOCK IN 2027 — roadmap

Now: home dashboard and full leaderboard views are built with deterministic sample data. Leaderboards include overall, daily, weekly and monthly views, category filters, F1 scoring, tie rules and Europe/London Monday–Sunday boundaries. Log activity and Athletes pages remain placeholders; live data waits for Cloud and activity logging.

- [ ] Stage 1 — Foundation: web app scaffold, design system (navy / purple / gold), Lovable Cloud, schema + migrations, server-only data access
- [ ] Stage 2 — Sign-in: admin password (>= 12 chars, from secret), participant passcodes (>= 8 chars, scrypt), attempt limits, sessions, admin participant management
- [ ] Stage 3 — Activity: daily submission + editing for any January 2027 day, validation, audit log
- [ ] Stage 4 — Scoring + leaderboards (sample-data UI complete; live data pending): daily F1 points per category, shared higher points for ties with skipped next rank, daily/weekly/monthly, category + overall; tests for scoring and tie rules
- [ ] Stage 5 — Profiles: progress charts, activity calendar
- [ ] Stage 6 — Badges and milestones (automatic)
- [ ] Stage 7 — Admin dashboard: corrections, flags, resets, export
- [ ] Stage 8 — Polish: home dashboard, joint Manchester + Leicestershire club identity and logos, mobile QA, publish

Confirmed decisions: joint Manchester Kho Kho Club + Leicestershire Kho Kho Club project; both club logos supplied. Ties share the higher points and the next rank is skipped (two tied for 2nd both get 18; next is 4th with 12). Participants may add or edit entries for any day in January 2027, including past days.
