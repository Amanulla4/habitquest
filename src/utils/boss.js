import { getWeekStartKey, getDateKey, addDays } from './date'
import { isScheduledOn } from './quests'


/*
=========================================
WEEKLY BOSS

A new boss arrives every Monday. Each
quest hits it for the quest's XP. Its
health is 60% of what the player's quests
could deal in the days that are left, so
it is beatable without a perfect week.
=========================================
*/

export const BOSSES = [
  { icon: '🐌', name: 'Sloth Slug' },
  { icon: '👻', name: 'Later Ghost' },
  { icon: '🐲', name: 'Excuse Dragon' },
  { icon: '🦑', name: 'Scroll Kraken' },
  { icon: '🧟', name: 'Snooze Zombie' },
  { icon: '🕷️', name: 'Doubt Spider' },
  { icon: '🌪️', name: 'Chaos Storm' },
  { icon: '🗿', name: 'Boredom Golem' },
]

export const BOSS_REWARD = { xp: 150, gold: 100 }

const MIN_HEALTH = 50
const HEALTH_SHARE = 0.6
const WEEK_MS = 7 * 24 * 60 * 60 * 1000


export function getBoss(week) {
  const weekNumber = Math.round(
    new Date(week + 'T00:00:00Z').getTime() / WEEK_MS
  )

  return BOSSES[weekNumber % BOSSES.length]
}


function getHealth(quests, now) {
  const today = getDateKey(now)
  const nextWeek = addDays(getWeekStartKey(today), 7)
  let possible = 0

  for (let day = today; day < nextWeek; day = addDays(day, 1)) {
    const date = new Date(day + 'T12:00:00')

    for (const quest of quests) {
      const counts =
        quest.frequency === 'Weekly'
          ? day === today
          : isScheduledOn(quest, date)

      possible += counts ? quest.xp : 0
    }
  }

  return Math.max(
    MIN_HEALTH,
    Math.round((possible * HEALTH_SHARE) / 10) * 10
  )
}


export function createBoss(quests, now = new Date()) {
  return {
    week: getWeekStartKey(getDateKey(now)),
    maxHealth: getHealth(quests, now),
    damage: 0,
    defeated: false,
  }
}


export function ensureWeeklyBoss(game, now = new Date()) {
  const week = getWeekStartKey(getDateKey(now))

  return game.boss && game.boss.week >= week
    ? game
    : { ...game, boss: createBoss(game.quests, now) }
}


export function hitBoss(game, amount) {
  const { boss } = game

  if (!boss || boss.defeated || amount <= 0) {
    return { game, defeated: false }
  }

  const damage = Math.min(boss.maxHealth, boss.damage + amount)
  const defeated = damage === boss.maxHealth

  return {
    game: {
      ...game,
      boss: { ...boss, damage, defeated },
      bossesDefeated: game.bossesDefeated + (defeated ? 1 : 0),
    },
    defeated,
  }
}
