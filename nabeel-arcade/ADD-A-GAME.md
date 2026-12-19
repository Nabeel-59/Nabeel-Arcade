# How to add a new game to the arcade

Your arcade is built so a new game needs only a few small steps. (Or just send me the game and say "add it to the arcade".)

## 1. Put the game in its own folder
`games/my-game/index.html` (one file is fine; images can sit in the same folder).
Pick a short id with small letters, numbers and dashes, for example `my-game`.

## 2. Make the game report its score
Add this where a run ends (game over). Change the id, difficulty and score:
```js
try { if (window.parent !== window) parent.postMessage({ arcade: 'score', game: 'my-game', difficulty: 'normal', score: 42 }, '*'); } catch (e) {}
```
- `difficulty` must be `easy`, `normal` or `hard`. If your game has no difficulties, always use `normal`.
- The score must be a whole number between 0 and the game's maximum.
- The game works on its own too. The line does nothing when the game is opened outside the arcade.
- Inside the arcade, the page address ends with `?hub=1&nick=THEIRNAME`, so you can read the nickname if you want.

## 3. Tell the arcade about it (`games.js`)
Add one line to the list:
`{ id: 'my-game', title: 'My Game', icon: '🎯', color: '#22c1c3', desc: 'One short sentence.', path: 'games/my-game/index.html', max: 1000 },`

## 4. Make it work offline (`sw.js`)
Add the game's files to the `FILES` list and change `VERSION` (for example `nabeel-arcade-v2`).

## 5. Tell the database about it
In Supabase **SQL Editor** run:
```sql
insert into public.games (game_id, title, max_score, sort) values ('my-game', 'My Game', 1000, 3);
```
`max_score` is the highest score that is possible. Higher scores are rejected as fake.

## 6. (Optional) Add achievements for it
In SQL Editor, for example:
```sql
insert into public.achievements (achievement_id, title, description, icon, rule, sort) values
 ('mygame-50', 'My Game Pro', 'Score 50 in My Game', '🎯', '{"type":"score","game":"my-game","min":50}', 40);
```
Rule types: `score` (game, difficulty and min), `plays` (game, count), `total_plays` (count), `games_tried` (count), `rank` (max).
The live list comes from the database, so you do not need to redeploy anything. For offline-first-time users, also add the same item to `ARCADE_ACHIEVEMENTS` in `games.js`.

## 7. Upload to GitHub and test
Upload the changed files, open the arcade twice, play the new game once, and check Ranks.
