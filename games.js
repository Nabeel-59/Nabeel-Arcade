/* The games in the arcade. To add a game: copy its folder into games/ and add one line here.
   The same game must also exist in the database (see ADD-A-GAME.md).
   "color" is the card accent colour, "art" is the card picture (640x420 works well). */
window.ARCADE_GAMES = [
  { id: 'scrap-commandos', title: 'The Four: Operation Mayhem', icon: '💥', color: '#ff7a1a', desc: 'Four friends, four missions.', path: 'games/scrap-commandos/index.html', art: 'art/scrap-commandos.jpg', max: 30000 },
  { id: 'conference-quest', title: 'Conference Quest', icon: '🎟️', color: '#22c1c3', desc: 'Four friends race to the hall.', path: 'games/conference-quest/index.html', art: 'art/conference-quest.jpg', max: 2000 },
  { id: 'bsit-flap', title: 'BSIT Flap', icon: '🐤', color: '#ff5d73', desc: 'Fly through DSA, DLD and the finals.', path: 'games/bsit-flap/index.html', art: 'art/bsit-flap.jpg', max: 500 },
  { id: 'dodge-boy', title: 'Dodge Boy', icon: '🏃', color: '#7a5cff', desc: 'Catch the A+ cards, dodge the villains.', path: 'games/dodge-boy/index.html', art: 'art/dodge-boy.jpg', max: 3000 },
];
/* A copy of the achievements so the arcade works offline on the very first visit.
   The live list comes from the database whenever the phone is online. */
window.ARCADE_ACHIEVEMENTS = [
  { achievement_id: 'first-play', title: 'First Steps', description: 'Finish your first game', icon: '🎮', rule: { type: 'total_plays', count: 1 } },
  { achievement_id: 'regular', title: 'Regular', description: 'Play 25 games in total', icon: '🔥', rule: { type: 'total_plays', count: 25 } },
  { achievement_id: 'addict', title: 'Arcade Addict', description: 'Play 100 games in total', icon: '💯', rule: { type: 'total_plays', count: 100 } },
  { achievement_id: 'explorer', title: 'Explorer', description: 'Try 2 different games', icon: '🧭', rule: { type: 'games_tried', count: 2 } },
  { achievement_id: 'flap-10', title: 'Flap Rookie', description: 'Score 10 in BSIT Flap', icon: '🐤', rule: { type: 'score', game: 'bsit-flap', min: 10 } },
  { achievement_id: 'flap-25', title: 'Flap Pro', description: 'Score 25 in BSIT Flap', icon: '🦅', rule: { type: 'score', game: 'bsit-flap', min: 25 } },
  { achievement_id: 'flap-50', title: 'Flap Legend', description: 'Score 50 in BSIT Flap', icon: '👑', rule: { type: 'score', game: 'bsit-flap', min: 50 } },
  { achievement_id: 'flap-hard', title: 'Hard Flapper', description: 'Score 15 in BSIT Flap on Hard', icon: '💪', rule: { type: 'score', game: 'bsit-flap', difficulty: 'hard', min: 15 } },
  { achievement_id: 'dodge-25', title: 'Dodger', description: 'Score 25 in Dodge Boy', icon: '🏃', rule: { type: 'score', game: 'dodge-boy', min: 25 } },
  { achievement_id: 'dodge-100', title: 'Night Owl', description: 'Score 100 in Dodge Boy', icon: '🦉', rule: { type: 'score', game: 'dodge-boy', min: 100 } },
  { achievement_id: 'dodge-250', title: 'Dodge Master', description: 'Score 250 in Dodge Boy', icon: '🏆', rule: { type: 'score', game: 'dodge-boy', min: 250 } },
  { achievement_id: 'dodge-hard', title: 'Hard Dodger', description: 'Score 60 in Dodge Boy on Hard', icon: '💪', rule: { type: 'score', game: 'dodge-boy', difficulty: 'hard', min: 60 } },
  { achievement_id: 'podium', title: 'On the Podium', description: 'Reach the top 3 on any leaderboard', icon: '🥉', rule: { type: 'rank', max: 3 } },
  { achievement_id: 'champion', title: 'Champion', description: 'Be number 1 on any leaderboard', icon: '🥇', rule: { type: 'rank', max: 1 } }
];
