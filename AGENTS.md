<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The app is dark-only: Manchester defaults live in `:root` of src/styles.css, with Leicestershire overrides under `:root[data-club-theme="leicestershire"]`. Why: visitors can switch club colours without changing app behaviour.
- Challenge dates and the points scale live in src/lib/challenge.ts; "today" on public pages comes from the server with the results, never a fixed date. Why: one source for the rules and no stale day.
- Profile, badge and entry-validation logic lives in src/lib/profiles.ts; public pages read saved results through `resultsQuery` in src/lib/activity-store.ts, and every write to results or participants invalidates `["results"]`. Why: every page shows the same live results.
- Participants use an app-built passcode, with optional Google linking after passcode setup: OAuth links live in participant_auth_accounts and are resolved only after Supabase verifies the OAuth user. Every table is closed to the public key and reached only through src/lib/*.server.ts with the service-role client after the session check. Why: participant rows must never be selected by an unverified email or public client.
- New tables start with `revoke all ... from anon, authenticated`, then grant only the readable columns. Why: this database grants every privilege on new public tables to those roles by default.
- Activity evidence photos live in the public activity-evidence bucket; src/lib/evidence.server.ts turns the paths stored on activities into plain public links, and only a participant or administrator session check returns them. Why: photos must open from a link without sign-in, while the paths themselves stay out of public table reads.
- Administrators are rows in admin_users with their own session cookie; every exported action in src/lib/admin*.server.ts (except admin-session.server.ts) runs inside `asAdmin` and writes changes to audit_logs, and src/test/admin.test.ts fails if one does not. Why: participant sessions and hidden screens must never reach admin actions.
