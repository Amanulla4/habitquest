import { getDateKey } from './date'
import { isScheduledOn } from './quests'
import { MAX_FREEZES } from './shop'


/*
=========================================
DAILY CHEST

Opens once a day, after every quest of
the day is done. Weekly quests never
block it.
=========================================
*/

export function getChestState(game, now = new Date()) {
  if (game.chestOpenedOn === getDateKey(now)) {
    return 'opened'
  }

  const today = game.quests.filter(
    (quest) =>
      quest.frequency !== 'Weekly' && isScheduledOn(quest, now)
  )

  return today.length > 0 && today.every((quest) => quest.completed)
    ? 'ready'
    : 'locked'
}


/* roll is a random number from 0 up to 1. */

export function getChestReward(game, roll) {
  if (roll < 0.6) {
    return { gold: 10 + Math.floor((roll / 0.6) * 31) }
  }

  if (roll < 0.85) {
    return { xp: 20 + Math.floor(((roll - 0.6) / 0.25) * 31) }
  }

  if (roll < 0.95 || game.streakFreezes >= MAX_FREEZES) {
    return { gold: 100 }
  }

  return { freeze: 1 }
}
