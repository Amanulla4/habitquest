import {
  getDateKey,
  getWeekStartKey,
} from './date'


/*
=========================================
QUEST GOALS

check: one tap finishes it
count: target is how many times
timer: target is minutes, and progress is
       the seconds saved before the last
       pause
=========================================
*/

export const GOAL_TYPES = ['check', 'count', 'timer']
export const MAX_COUNT = 100
export const MAX_MINUTES = 240

export const QUEST_DEFAULTS = {
  goalType: 'check',
  target: 1,
  days: [],
  progress: 0,
  progressDate: null,
  timerStartedAt: null,
}


/*
=========================================
STARTER QUESTS
=========================================
*/

export const initialQuests = [
  {
    id: 1,
    icon: '🧠',
    title: 'Learn Something New',
    subtitle: 'Study or practise for 60 minutes',
    category: 'Learning',
    difficulty: 'Hard',
    frequency: 'Daily',
    xp: 50,
    gold: 25,
    completed: false,
    isDaily: true,
  },

  {
    id: 2,
    icon: '🏃',
    title: 'Train Your Body',
    subtitle: 'Exercise for 30 minutes',
    category: 'Fitness',
    difficulty: 'Medium',
    frequency: 'Daily',
    xp: 25,
    gold: 15,
    completed: false,
    isDaily: true,
  },

  {
    id: 3,
    icon: '📚',
    title: 'Knowledge Seeker',
    subtitle: 'Read 20 pages',
    category: 'Learning',
    difficulty: 'Medium',
    frequency: 'Daily',
    xp: 25,
    gold: 15,
    completed: false,
    isDaily: true,
  },

  {
    id: 4,
    icon: '💧',
    title: 'Stay Hydrated',
    subtitle: 'Drink 8 glasses of water',
    goalType: 'count',
    target: 8,
    category: 'Health',
    difficulty: 'Easy',
    frequency: 'Daily',
    xp: 10,
    gold: 5,
    completed: false,
    isDaily: true,
  },
]


/*
=========================================
IS THE QUEST SCHEDULED FOR THIS DAY?
=========================================
*/

export function isScheduledOn(quest, now = new Date()) {
  const day = now.getDay()
  const isWeekend = day === 0 || day === 6

  if (quest.frequency === 'Custom') {
    return quest.days.includes(day)
  }

  if (quest.frequency === 'Weekdays') {
    return !isWeekend
  }

  if (quest.frequency === 'Weekends') {
    return isWeekend
  }

  return true
}


/*
=========================================
WAS THE QUEST CREATED TODAY?
=========================================
*/

export function isCreatedOn(quest, now = new Date()) {
  if (!quest.createdAt) {
    return false
  }

  return getDateKey(new Date(quest.createdAt)) === getDateKey(now)
}


/*
=========================================
TIMER

The start time is saved instead of a
running count, so a timer keeps going when
the phone is locked or the app is closed.
=========================================
*/

export function getTimerSeconds(quest, now = new Date()) {
  const running = quest.timerStartedAt
    ? Math.max(0, (now - new Date(quest.timerStartedAt)) / 1000)
    : 0

  return Math.min(quest.target * 60, quest.progress + running)
}


export function getTimerFinish(quest) {
  if (!quest.timerStartedAt) {
    return null
  }

  return new Date(
    new Date(quest.timerStartedAt).getTime() +
      (quest.target * 60 - quest.progress) * 1000
  )
}


/*
=========================================
RESET QUESTS

A quest opens again when its period is
over: the next week (Monday) for weekly
quests, the next day for everything else.
Unfinished counts and timers restart too.
=========================================
*/

function isSamePeriod(quest, dateKey, today) {
  if (!dateKey) {
    return false
  }

  return quest.frequency === 'Weekly'
    ? getWeekStartKey(dateKey) === getWeekStartKey(today)
    : dateKey === today
}


const cleared = {
  completed: false,
  progress: 0,
  progressDate: null,
  timerStartedAt: null,
}


export function resetQuests(quests, now = new Date()) {
  const today = getDateKey(now)

  return quests.map((quest) => {
    if (!quest.completed) {
      const hasProgress =
        quest.progress > 0 || Boolean(quest.timerStartedAt)

      if (
        !hasProgress ||
        isSamePeriod(quest, quest.progressDate, today)
      ) {
        return quest
      }

      /* A timer that runs past midnight counts for the new day. */

      const finish = getTimerFinish(quest)

      return finish && getDateKey(finish) >= today
        ? quest
        : { ...quest, ...cleared }
    }

    /*
    Old one-time quests: no schedule at
    all, so they stay completed.
    */

    if (quest.isDaily === false && !quest.frequency) {
      return quest
    }

    return isSamePeriod(quest, quest.lastCompletedDate, today)
      ? quest
      : { ...quest, ...cleared }
  })
}
