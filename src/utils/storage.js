import { getDateKey } from './date'
import { GOAL_TYPES, MAX_COUNT, MAX_MINUTES } from './quests'
import { AVATARS, DEFAULT_REWARDS, MAX_FREEZES, THEMES } from './shop'
import { calculateLevel } from './xp'
import { LANGUAGES } from '../i18n/translate'


const STORAGE_KEY = 'habitquest_save'
const OLD_VERSION_KEY = 'habitquest_save_before_v3'
const OLDER_VERSION_KEY = 'habitquest_save_before_v2'
const UNREADABLE_KEY = 'habitquest_save_unreadable'

export const SAVE_VERSION = 3

const MAX_NUMBER = 1000000000


/*
=========================================
SAFE VALUE HELPERS
=========================================
*/

function toNumber(value, fallback) {
  const number = Number(value)

  if (value === null || !Number.isFinite(number) || number < 0) {
    return fallback
  }

  return Math.min(number, MAX_NUMBER)
}


function toText(value, fallback = '') {
  if (typeof value === 'string') {
    return value
  }

  return typeof value === 'number' ? String(value) : fallback
}


function toDateKey(value) {
  const isDateKey =
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value)

  return isDateKey ? value : null
}


function toTime(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? value
    : null
}


function toOption(value, items) {
  return items.some((item) => item.id === value)
    ? value
    : items[0].id
}


function toObjects(value) {
  return Array.isArray(value)
    ? value.filter(
        (item) =>
          item !== null &&
          typeof item === 'object' &&
          !Array.isArray(item)
      )
    : []
}


/*
=========================================
MIGRATE QUEST

Version 1 only stored completed: true,
without the day. Weekly and weekday
quests need that day to know when to
open again, so it is recovered from the
history, or from the last played day.
=========================================
*/

function migrateGoal(quest) {
  const goalType = GOAL_TYPES.includes(quest.goalType)
    ? quest.goalType
    : 'check'

  const limit = { check: 1, count: MAX_COUNT, timer: MAX_MINUTES }

  return {
    goalType,
    target: Math.min(
      limit[goalType],
      Math.max(1, Math.floor(toNumber(quest.target, 1)))
    ),
    days: Array.isArray(quest.days)
      ? [...new Set(quest.days)].filter(
          (day) => Number.isInteger(day) && day >= 0 && day <= 6
        )
      : [],
    progress: toNumber(quest.progress, 0),
    progressDate: toDateKey(quest.progressDate),
    timerStartedAt:
      goalType === 'timer' ? toTime(quest.timerStartedAt) : null,
  }
}


function migrateBoss(boss) {
  if (!boss || typeof boss !== 'object' || !toDateKey(boss.week)) {
    return null
  }

  const maxHealth = Math.max(1, toNumber(boss.maxHealth, 1))

  return {
    week: boss.week,
    maxHealth,
    damage: Math.min(maxHealth, toNumber(boss.damage, 0)),
    defeated: Boolean(boss.defeated),
  }
}


function migrateReward(reward, index) {
  return {
    id: toText(reward.id) || 'reward-' + index,
    icon: toText(reward.icon, '🎁'),
    title: toText(reward.title, 'Reward'),
    price: Math.max(1, Math.floor(toNumber(reward.price, 50))),
    timesBought: toNumber(reward.timesBought, 0),
  }
}


function migrateQuest(quest, index, history, lastPlayedDate) {
  const migrated = {
    ...quest,
    id: quest.id ?? 'quest-' + index,
    icon: toText(quest.icon, '🎯'),
    title: toText(quest.title, 'Quest'),
    subtitle: toText(quest.subtitle),
    category: toText(quest.category, 'Other'),
    difficulty: toText(quest.difficulty, 'Medium'),
    frequency: toText(
      quest.frequency,
      quest.isDaily === false ? '' : 'Daily'
    ),
    xp: toNumber(quest.xp, 0),
    gold: toNumber(quest.gold, 0),
    completed: Boolean(quest.completed),
    lastCompletedDate: toDateKey(quest.lastCompletedDate),
    ...migrateGoal(quest),
  }

  if (migrated.frequency === 'Custom' && migrated.days.length === 0) {
    migrated.frequency = 'Daily'
  }

  if (migrated.completed && !migrated.lastCompletedDate) {
    const lastEntry = history.find(
      (entry) => entry.questId === quest.id
    )

    migrated.lastCompletedDate =
      toDateKey(lastEntry?.date) ?? lastPlayedDate
  }

  return migrated
}


function migrateCampaign(campaign, index) {
  const targetDays = Math.max(
    1,
    Math.floor(toNumber(campaign.targetDays, 7))
  )

  return {
    ...campaign,
    id: campaign.id ?? 'campaign-' + index,
    icon: toText(campaign.icon, '🏰'),
    title: toText(campaign.title, 'Campaign'),
    description: toText(campaign.description),
    targetDays,
    bonusXp: toNumber(campaign.bonusXp, 0),
    questIds: Array.isArray(campaign.questIds)
      ? campaign.questIds
      : [],
    completedDays: Array.isArray(campaign.completedDays)
      ? [...new Set(campaign.completedDays.filter(toDateKey))]
      : [],
    completedAt: toText(campaign.completedAt) || null,
  }
}


/*
=========================================
MIGRATE SAVE

Accepts any older save and returns the
current shape. Unknown fields are kept.
=========================================
*/

export function migrateSave(saved, now = new Date()) {
  const lastPlayedDate =
    toDateKey(saved.lastPlayedDate) ?? getDateKey(now)

  const history = toObjects(saved.history).map((entry) => ({
    ...entry,
    title: toText(entry.title),
    icon: toText(entry.icon),
    category: toText(entry.category),
    difficulty: toText(entry.difficulty),
    date: toText(entry.date),
    xp: toNumber(entry.xp, 0),
    gold: toNumber(entry.gold, 0),
  }))

  const progress = calculateLevel(
    toNumber(saved.xp, 0),
    Math.max(1, Math.floor(toNumber(saved.level, 1)))
  )

  const currentStreak = toNumber(saved.currentStreak, 0)

  const unlockedAchievements = Array.isArray(
    saved.unlockedAchievements
  )
    ? saved.unlockedAchievements.filter(
        (id) => typeof id === 'string'
      )
    : []

  return {
    ...saved,
    version: SAVE_VERSION,
    playerName: toText(saved.playerName).trim() || 'Aman',
    quests: toObjects(saved.quests).map((quest, index) =>
      migrateQuest(quest, index, history, lastPlayedDate)
    ),
    level: progress.level,
    xp: progress.xp,
    gold: toNumber(saved.gold, 0),
    currentStreak,
    bestStreak: Math.max(
      currentStreak,
      toNumber(saved.bestStreak, 0)
    ),
    lastCompletionDate: toDateKey(saved.lastCompletionDate),
    lastPlayedDate,
    history,
    unlockedAchievements: [...new Set(unlockedAchievements)],
    campaigns: toObjects(saved.campaigns).map(migrateCampaign),
    rewards: Array.isArray(saved.rewards)
      ? toObjects(saved.rewards).map(migrateReward)
      : DEFAULT_REWARDS,
    streakFreezes: Math.min(
      MAX_FREEZES,
      Math.floor(toNumber(saved.streakFreezes, 0))
    ),
    frozenDays: Array.isArray(saved.frozenDays)
      ? saved.frozenDays.filter(toDateKey)
      : [],
    ownedItems: Array.isArray(saved.ownedItems)
      ? saved.ownedItems.filter((id) => typeof id === 'string')
      : [],
    avatar: toOption(saved.avatar, AVATARS),
    theme: toOption(saved.theme, THEMES),
    boss: migrateBoss(saved.boss),
    bossesDefeated: toNumber(saved.bossesDefeated, 0),
    chestOpenedOn: toDateKey(saved.chestOpenedOn),
    language: toOption(saved.language, LANGUAGES),
  }
}


/*
=========================================
LOAD GAME

Before anything is overwritten, the raw
text of an old or unreadable save is
copied to a second key.
=========================================
*/

export function loadGame() {
  let raw = null

  try {
    raw = localStorage.getItem(STORAGE_KEY)

    if (!raw) {
      return null
    }

    const saved = JSON.parse(raw)

    if (
      saved === null ||
      typeof saved !== 'object' ||
      Array.isArray(saved)
    ) {
      throw new Error('Save is not an object')
    }

    const migrated = migrateSave(saved)

    if (saved.version !== SAVE_VERSION) {
      localStorage.setItem(OLD_VERSION_KEY, raw)
    }

    return migrated
  } catch (error) {
    console.error('Failed to load HabitQuest save:', error)

    try {
      if (raw) {
        localStorage.setItem(UNREADABLE_KEY, raw)
      }
    } catch (backupError) {
      console.error('Failed to back up save:', backupError)
    }

    return null
  }
}


/*
=========================================
SAVE GAME

Skips the write when nothing changed, so
two open tabs do not keep triggering
each other.
=========================================
*/

export function saveGame(game) {
  try {
    const next = JSON.stringify(game)

    if (localStorage.getItem(STORAGE_KEY) !== next) {
      localStorage.setItem(STORAGE_KEY, next)
    }
  } catch (error) {
    console.error('Failed to save HabitQuest:', error)
  }
}


/*
=========================================
CLEAR SAFETY COPIES

Used by reset, so old progress does not
stay behind in the browser.
=========================================
*/

export function clearSafetyCopies() {
  try {
    localStorage.removeItem(OLD_VERSION_KEY)
    localStorage.removeItem(OLDER_VERSION_KEY)
    localStorage.removeItem(UNREADABLE_KEY)
  } catch (error) {
    console.error('Failed to clear old copies:', error)
  }
}


/*
=========================================
LISTEN FOR SAVES FROM ANOTHER TAB
=========================================
*/

export function subscribeToSaves(onChange) {
  const handleStorage = (event) => {
    if (event.key === STORAGE_KEY && event.newValue) {
      onChange()
    }
  }

  window.addEventListener('storage', handleStorage)

  return () =>
    window.removeEventListener('storage', handleStorage)
}
