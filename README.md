# HabitQuest ⚔️

A habit tracker that plays like an RPG. Your habits are quests: complete them to earn XP and gold, level up, and keep your streak alive.

**Live:** https://habitquest-dun-sigma.vercel.app

## Features

- **Quests**: daily, weekday, weekend or weekly habits with four difficulty levels. Add, edit, delete and filter them.
- **Undo**: a wrong tap can be undone for a few seconds.
- **Levels, gold and streaks**: a longer streak gives bonus XP, with milestones from 3 to 100 days.
- **Campaigns**: a goal of 2 to 365 days linked to your quests, with a one-time XP bonus.
- **Journey and achievements**: your full quest history, 7-day activity and 10 achievements.
- **Backup**: export your progress to a file and import it on another device.
- **Works offline**: install it on your phone or computer like an app.

There is no account and no server. Progress is stored only in your browser, so export a backup before clearing browser data.

## Rules

| What | How it works |
| --- | --- |
| Level up | Level 1 needs 100 XP, and every next level needs 50 more |
| Daily, weekday and weekend quests | Open again the next day they are scheduled |
| Weekly quests | Open again on Monday |
| New quests | Up to 5 quests created on the same day earn rewards that day. Any others start earning the next day |
| Streak | Grows with at least one quest a day, and drops to 0 after a missed day |
| Campaign day | Counts when all of that day's linked quests are done. Days do not have to be in a row, and weekly quests never block a day |
| Campaign bonus | 15 XP for each day of the goal, paid once |

## Run it locally

Needs Node.js 22.13 or newer.

```bash
git clone https://github.com/Amanulla4/habitquest.git
cd habitquest
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production into `dist` |
| `npm run preview` | Serve the production build (use this to test offline mode) |
| `npm run lint` | Check the code with ESLint |
| `npm test` | Run the tests |

## Code structure

```text
src/
  components/   Layout, quest cards, dialogs
  context/      Shared game state (one provider for the whole app)
  pages/        Quests, Campaigns, Journey, Character, Settings
  utils/        Game rules as pure functions, plus saving and migration
tests/          XP, streak, undo, daily reset, campaigns, saves
```

All rules live in `src/utils/game.js` and never touch React or `localStorage`. Saves carry a version number; older saves are upgraded in `src/utils/storage.js`, after a copy of the original is kept.

## Built with

React, React Router, Vite, plain CSS, Vitest and vite-plugin-pwa. Deployed on Vercel: every push to `main` goes live.
