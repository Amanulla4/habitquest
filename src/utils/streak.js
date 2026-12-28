import {
  addDays,
  getDateKey,
  getYesterdayKey,
} from './date'

import { isScheduledOn } from './quests'


/*
=========================================
STREAK UTILITIES
=========================================
*/


/*
=========================================
STREAK BONUS MULTIPLIER
=========================================
*/

export function getStreakBonus(streak) {
  if (streak >= 30) {
    return 1.5
  }

  if (streak >= 14) {
    return 1.35
  }

  if (streak >= 7) {
    return 1.25
  }

  if (streak >= 3) {
    return 1.1
  }

  return 1
}


/*
=========================================
UPDATE STREAK
=========================================
*/

export function updateStreak(
  currentStreak,
  lastCompletionDate,
  now = new Date()
) {
  const today = getDateKey(now)

  /*
  FIRST COMPLETION
  */

  if (!lastCompletionDate) {
    return {
      currentStreak: 1,
      lastCompletionDate: today,
    }
  }


  /*
  ALREADY COMPLETED TODAY

  (>= also covers a player who
  travelled to an earlier time zone)
  */

  if (
    lastCompletionDate >=
    today
  ) {
    return {
      currentStreak,
      lastCompletionDate,
    }
  }


  /*
  COMPLETED YESTERDAY
  */

  if (
    lastCompletionDate ===
    getYesterdayKey(now)
  ) {
    return {
      currentStreak:
        currentStreak + 1,

      lastCompletionDate:
        today,
    }
  }


  /*
  STREAK BROKEN
  */

  return {
    currentStreak: 1,
    lastCompletionDate: today,
  }
}


/*
=========================================
MISSED DAYS

Runs when a new day starts. A day without
any scheduled quest is a rest day and
never breaks the streak. Every other
missed day uses one streak freeze. Without
enough freezes the streak ends, and the
freezes are kept.
=========================================
*/

function isRestDay(quests, dateKey) {
  const planned = quests.filter(
    (quest) => quest.frequency !== 'Weekly'
  )

  const date = new Date(dateKey + 'T12:00:00')

  return (
    planned.length > 0 &&
    !planned.some((quest) => isScheduledOn(quest, date))
  )
}


export function settleMissedDays(game, now = new Date()) {
  const { currentStreak, lastCompletionDate } = game
  const today = getDateKey(now)
  const yesterday = getYesterdayKey(now)

  if (!lastCompletionDate || currentStreak === 0) {
    return { ...game, currentStreak: 0 }
  }

  if (lastCompletionDate >= yesterday) {
    return game
  }

  const missed = []

  for (
    let day = addDays(lastCompletionDate, 1);
    day < today;
    day = addDays(day, 1)
  ) {
    if (!isRestDay(game.quests, day)) {
      missed.push(day)
    }

    if (missed.length > game.streakFreezes) {
      return { ...game, currentStreak: 0 }
    }
  }

  return {
    ...game,
    lastCompletionDate: yesterday,
    streakFreezes: game.streakFreezes - missed.length,
    frozenDays: [...game.frozenDays, ...missed],
  }
}


/*
=========================================
STREAK MILESTONES

Each milestone has:
- xp: the ACTUAL numeric XP granted
  when the milestone is reached
- reward: a display-only string
  (kept in sync with xp, used for
  the notification text)

Kept in ascending order of `days` -
several helpers below rely on this.
=========================================
*/

export const STREAK_MILESTONES = [
  {
    days: 3,
    icon: '🔥',
    title: 'Momentum',
    xp: 50,
    reward: '50 XP',
  },

  {
    days: 7,
    icon: '⚔️',
    title: 'Warrior',
    xp: 100,
    reward: '100 XP',
  },

  {
    days: 14,
    icon: '🛡️',
    title: 'Elite',
    xp: 200,
    reward: '200 XP',
  },

  {
    days: 30,
    icon: '👑',
    title: 'Legend',
    xp: 500,
    reward: '500 XP',
  },

  {
    days: 60,
    icon: '💎',
    title: 'Unstoppable',
    xp: 1000,
    reward: '1000 XP',
  },

  {
    days: 100,
    icon: '🏆',
    title: 'Master',
    xp: 2500,
    reward: '2500 XP',
  },
]


/*
=========================================
GET REACHED MILESTONE

Exact match only - true when the streak
count is EXACTLY on a milestone day.
Used to trigger the one-time reward /
notification.
=========================================
*/

export function getStreakMilestone(
  streak
) {
  return (
    STREAK_MILESTONES.find(
      (milestone) =>
        milestone.days === streak
    ) || null
  )
}


/*
=========================================
GET NEXT MILESTONE

The next milestone still ahead of the
current streak.
=========================================
*/

export function getNextStreakMilestone(
  streak
) {
  return (
    STREAK_MILESTONES.find(
      (milestone) =>
        milestone.days > streak
    ) || null
  )
}


/*
=========================================
GET PREVIOUS MILESTONE

The most recent milestone the streak
has already passed (or is currently
on), regardless of whether the streak
lands exactly on it. Used as the
"floor" for progress-bar math so the
bar fill is accurate between two
milestones (e.g. streak 5 is between
the 3-day and 7-day milestones).

Returns null if no milestone has been
reached yet (streak < 3).
=========================================
*/

export function getPreviousStreakMilestone(
  streak
) {
  let previous = null

  for (
    let index = 0;
    index < STREAK_MILESTONES.length;
    index++
  ) {

    const milestone =
      STREAK_MILESTONES[index]

    if (milestone.days <= streak) {
      previous = milestone
    } else {
      break
    }

  }

  return previous
}
