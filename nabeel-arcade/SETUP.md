# Nabeel Arcade: setup guide

You do this once (about 30 minutes). A PC makes copy and paste easier, but a phone works too.

## What you are building
- **GitHub Pages** hosts the arcade (the hub and the games). It is free.
- **Supabase** keeps players, scores, achievements and rankings for everyone. It is free for a small group.
- Each phone saves plays itself and uploads them when it has internet.

## Which keys are safe?
- The **secret / service role key** stays on Supabase. The Edge Function gets it automatically. **Never paste it into any file, GitHub or a chat.**
- This project does not need the public (anon) key either. The only thing you paste into the game is the **function URL**. It is not a secret.

---
## Part 1: Supabase
1. Go to supabase.com, sign up, press **New project**. Name `nabeel-arcade`. Choose a strong database password (save it) and the region closest to Pakistan. Wait until it is ready.
2. Left menu **SQL Editor** > **New query**. Open `supabase/schema.sql`, copy everything, paste, press **Run**. You should see "Success".
   - Open **Table Editor**: you should see `players`, `games`, `plays`, `achievements`, `unlocked`.
3. Left menu **Edge Functions**. Create a new function **via the Editor**. Name it exactly `arcade-api`.
   Delete the sample code, paste everything from `supabase/functions/arcade-api/index.ts`, press **Deploy**.
4. Open the function's **Details** tab and turn **OFF** the setting called **Verify JWT** (it may say "with legacy secret").
   - Why: players do not log in, so the platform's login check would block every request with a 401 error.
   - Warning: Supabase can switch it back ON when you redeploy. Check it again after every redeploy.
   - If you cannot find it, deploy from the command line: `supabase functions deploy arcade-api --no-verify-jwt`
5. Copy the function URL. It looks like `https://abcdxyz.supabase.co/functions/v1/arcade-api`.
6. Open `config.js` in the arcade folder and paste it:
   `window.ARCADE_CONFIG = { API_URL: 'https://abcdxyz.supabase.co/functions/v1/arcade-api' };`

## Part 2: GitHub Pages (the public link)
1. Go to github.com, sign up, press **New repository**. Name it `nabeel-arcade`, make it **Public**, press **Create**.
2. Press **uploading an existing file**. On a PC, drag the **contents** of the arcade folder (index.html, hub.js, games folder, supabase folder ... everything) into the page. Keep the folders. Press **Commit changes**.
   - Phone tip: uploading folders is hard on phones. Use a PC, or ask me for help with GitHub on the phone.
   - Check that `games/bsit-flap/assets/` and its 4 pictures uploaded.
3. **Settings** > **Pages**. Under "Build and deployment", choose **Deploy from a branch**, branch `main`, folder `/ (root)`, **Save**.
4. After 1 to 3 minutes the link appears: `https://YOURNAME.github.io/nabeel-arcade/`. Open it.
   (The `supabase` folder is public too. That is fine: it holds no secrets.)
5. Every new release: upload the changed files again and change `VERSION` in `sw.js` (for example `nabeel-arcade-v2`). Phones update on the second open.

## Part 3: Test it (do these in order)
1. Open the link on your Infinix. Pick a nickname. The top chip should say **Synced**.
2. Play **Dodge Boy** once, press **Arcade** to go back. You should see a "saved" message and an achievement ("First Steps").
3. **Ranks** tab: you should be on the Overall board. In Supabase **Table Editor** > `plays` you should see your play.
4. **Duplicate nickname:** open the link in a private/incognito window and type the same nickname with different capital letters. It must say the nickname is taken.
5. **Offline:** turn on airplane mode, play a game. The chip says **1 pending (offline)**. Turn the internet back on. Within seconds it says **Synced** and the score is on the leaderboard.
6. **Browser closed before sync:** do step 5, but close the browser while offline. Reopen it online. The play must still upload.
7. **Offline start:** switch off the internet and reopen the arcade. It must still open (it works after one online visit).
8. Switch your Infinix off. Open the link on a friend's phone. The leaderboard must still load.

## Sharing with 31 friends
Send the link. On Android Chrome: menu (three dots) > **Add to Home screen**. On iPhone Safari: Share > **Add to Home Screen**. It then opens like a normal app.

## Common problems
- **"The online leaderboard is not switched on yet":** `API_URL` in `config.js` is empty or has a typo.
- **Console shows 401:** Verify JWT is still ON (Part 1, step 4).
- **Console shows 500 or `server_error`:** open Supabase > Edge Functions > arcade-api > **Logs**. Usually `schema.sql` was not run.
- **A game picture is missing:** the `assets` folder did not upload.
- **Old version still shows:** change `VERSION` in `sw.js`, upload, then open the arcade twice.
- **Free Supabase projects can pause when unused for a long time:** check Supabase's current free-plan rules and unpause from the dashboard if needed.

## Honest limits
- Nickname-only is not secure. Someone can take a nickname nobody has claimed yet. If a player clears the browser or changes phone, they get a new player ID and must pick a new nickname (their old scores stay under the old name).
- Scores come from the player's phone, so a technical person could send fake scores. The server rejects impossible values (above each game's maximum) and more than 120 plays a minute per player. That is fine for friends, but it is not cheat-proof.
- On iPhones, a browser can erase saved data if the site is not opened for a long time. Plays already uploaded are safe on the server.

## Updating BSIT Flap
The current `games/bsit-flap/index.html` is the latest standalone BSIT Flap upload, with the Arcade score message added at game-over. To replace it later, put the new HTML at that exact path and keep the Arcade message hook described in `ADD-A-GAME.md`. Then change `VERSION` in `sw.js`, upload the changed file(s) to GitHub, and open the site twice to refresh the phone cache.
