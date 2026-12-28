# HabitQuest ⚔️

A habit tracker that plays like an RPG. Your habits are quests: complete them to earn XP and gold, level up, and keep your streak alive.

**Live:** https://habitquest-dun-sigma.vercel.app

## Features

- **Quests**: daily, weekday, weekend, weekly or chosen days, with four difficulty levels. Finish them with one tap, a count (8 glasses) or a timer (30 minutes).
- **Undo**: a wrong tap or purchase can be undone for a few seconds.
- **Levels, gold and streaks**: a longer streak gives bonus XP, with milestones from 3 to 100 days.
- **Shop**: spend gold on your own rewards, streak freezes, characters and colour themes.
- **Weekly boss and daily chest**: quests damage the boss, and finishing the day opens a chest.
- **Campaigns**: a goal of 2 to 365 days linked to your quests, with a one-time XP bonus.
- **Journey and achievements**: a month calendar, your best and weakest habits, full history and 10 achievements.
- **Share card**: your progress as an Instagram Story image.
- **Languages**: English, Hinglish and Hindi.
- **Backup**: export your progress to a file and import it on another device.
- **Works offline**: install it on your phone or computer like an app.

- **Optional account**: sync between devices, daily reminders, and a weekly ranking with friends.

Without an account, progress is stored only in your browser, so export a backup before clearing browser data.

## Rules

| What | How it works |
| --- | --- |
| Level up | Level 1 needs 100 XP, and every next level needs 50 more |
| Daily, weekday and weekend quests | Open again the next day they are scheduled |
| Weekly quests | Open again on Monday |
| New quests | Up to 5 quests created on the same day earn rewards that day. Any others start earning the next day |
| Streak | Grows with at least one quest a day, and ends after a missed day. Days with no planned quest do not count as missed |
| Streak freeze | 150 gold, up to 2. One is used by itself for each missed day |
| Timer | Keeps running when the app is closed. One timer runs at a time |
| Weekly boss | New every Monday. Its health is 60% of the XP your quests can give in the days left. Beating it pays 150 XP and 100 gold |
| Daily chest | Opens once a day when every quest of the day is done. Weekly quests do not block it |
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
  i18n/         Translations: add a text to dictionary.js
  pages/        Quests, Campaigns, Shop, Journey, Character, Settings
  utils/        Game rules as pure functions, plus saving and migration
tests/          Game rules, saves and translations
```

All rules live in `src/utils` and never touch React or `localStorage`. Saves carry a version number; older saves are upgraded in `src/utils/storage.js`, after a copy of the original is kept.

## Online features

The database, its access rules and the reminder function are in `supabase/`. Players can only read their own rows, and every change goes through a checked database function.

- **Sync** (`src/cloud/`): the game always runs from the device. When two devices changed it, `merge.js` combines both.
- **Ranking**: the server counts weekly XP itself from the quest history, with at most 500 XP a day.
- **Reminders**: the database calls `send-reminders` every 5 minutes. It makes its own push keys on the first run.

## Built with

React, React Router, Vite, plain CSS, Vitest and vite-plugin-pwa. Supabase for accounts. Deployed on Vercel: every push to `main` goes live.
