import {
  getDateKey,
  getWeekStartKey,
} from './date'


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
    subtitle: 'Drink 2L of water',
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
RESET QUESTS

A completed quest opens again when its
period is over: the next week (Monday)
for weekly quests, the next day for
everything else.
=========================================
*/

export function resetQuests(quests, now = new Date()) {
  const today = getDateKey(now)

  return quests.map((quest) => {
    if (!quest.completed) {
      return quest
    }

    /*
    Old one-time quests: no schedule at
    all, so they stay completed.
    */

    if (quest.isDaily === false && !quest.frequency) {
      return quest
    }

    const completedOn = quest.lastCompletedDate

    const isSamePeriod =
      quest.frequency === 'Weekly'
        ? Boolean(completedOn) &&
          getWeekStartKey(completedOn) === getWeekStartKey(today)
        : completedOn === today

    return isSamePeriod
      ? quest
      : { ...quest, completed: false }
  })
}
