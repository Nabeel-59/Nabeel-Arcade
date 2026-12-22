# Nabeel Arcade account security setup

This branch changes player identity from browser-generated IDs to a verified Supabase Auth user.

## Required dashboard setup

1. Run `supabase/migrations/20261222_google_auth_identity.sql` in the SQL Editor. This adds the verified Auth identity column without changing or deleting old players or plays.
2. In Supabase **Authentication → Providers**, enable Google and configure the Google OAuth client. Add the Supabase callback URL shown in the dashboard to Google Cloud OAuth authorized redirect URIs.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to `https://nabeel-59.github.io/Nabeel-Arcade/` and add that exact URL to the allowed Redirect URLs.
4. Copy the Supabase **publishable** key (or legacy anon public key) from Project Settings → API Keys into `SUPABASE_ANON_KEY` in `config.js`. This key is public by design; never put a service-role/secret key in browser code.
5. Deploy `supabase/functions/arcade-api/index.ts` as `arcade-api`. Keep gateway JWT verification disabled only because this function independently verifies bearer tokens using Supabase Auth `getUser(token)`.

## Identity and old data

- New profiles are uniquely attached to `auth.users.id`.
- The server derives player_id from the verified session. Browser-supplied player IDs and nicknames are not trusted for score ownership.
- Existing player rows and plays are not deleted or automatically merged. An administrator must verify ownership before linking any old profile.
- Each new offline play is tagged with the authenticated Google user ID and only that account can upload it. Old pending plays created before this update have no verified owner and are deliberately not auto-assigned; they need a manual review/claim decision before upload. Sync retries when the page opens, becomes visible, regains connectivity, and periodically while open.
- Browser background execution is best-effort; a closed browser/device cannot be guaranteed to run uploads.

## Security limits

- Public leaderboard and game catalog reads remain public.
- Profile, registration and score sync require a verified signed-in user.
- Scores are still client-generated. Authentication prevents identity spoofing but does not prove gameplay; add game-specific server-side validation/replay checks for competitive anti-cheat.
