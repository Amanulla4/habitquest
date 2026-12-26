/*
=========================================
GAME RULES

Pure functions only: they take a game,
return a new game, and never touch
localStorage or React.
=========================================
*/

import { checkAchievements } from './achievements'
import { getDateKey } from './date'

import {
  earnedFromCompleted,
  initialQuests,
  isScheduledOn,
  resetQuests,
} from './quests'

import { SAVE_VERSION } from './storage'

import {
  getActiveStreak,
  getStreakBonus,
  getStreakMilestone,
  updateStreak,
} from './streak'

import { calculateLevel, addXp } from './xp'


/*
=========================================
NEW GAME
=========================================
*/

export function createNewGame(now = new Date()) {
  const today = getDateKey(now)

  const quests = initialQuests.map((quest) => ({
    ...quest,
    lastCompletedDate: quest.completed ? today : null,
  }))

  const progress = calculateLevel(
    earnedFromCompleted(quests, 'xp')
  )

  return {
    version: SAVE_VERSION,
    playerName: 'Adventurer',
    quests,
    level: progress.level,
    xp: progress.xp,
    gold: earnedFromCompleted(quests, 'gold'),
    currentStreak: 0,
    bestStreak: 0,
    lastCompletionDate: null,
    lastPlayedDate: today,
    history: [],
    unlockedAchievements: [],
  }
}


/*
=========================================
PREPARE GAME FOR TODAY

Opens finished quests again and ends a
broken streak. Safe to call any time.
=========================================
*/

export function prepareGameForToday(game, now = new Date()) {
  const today = getDateKey(now)

  if (game.lastPlayedDate === today) {
    return game
  }

  return {
    ...game,
    quests: resetQuests(game.quests, now),
    currentStreak: getActiveStreak(
      game.currentStreak,
      game.lastCompletionDate,
      now
    ),
    lastPlayedDate: today,
  }
}


/*
=========================================
ADD HISTORY ENTRY

One entry per quest per day.
=========================================
*/

export function addHistoryEntry(history, quest, now = new Date()) {
  const today = getDateKey(now)

  const alreadyExists = history.some(
    (item) => item.questId === quest.id && item.date === today
  )

  if (alreadyExists) {
    return history
  }

  return [
    {
      id: quest.id + '-' + today,
      questId: quest.id,
      title: quest.title,
      icon: quest.icon,
      category: quest.category,
      difficulty: quest.difficulty,
      xp: quest.xp,
      gold: quest.gold,
      date: today,
      completedAt: now.toISOString(),
    },
    ...history,
  ]
}


/*
=========================================
GRANT REWARDS

Adds XP and gold, then unlocks every
achievement the player now qualifies
for. Achievement XP can raise the level
and unlock another one, so it repeats
until nothing new unlocks.
=========================================
*/

export function grantRewards(game, xp, gold) {
  let next = game
  let pendingXp = xp
  let pendingGold = gold
  const unlocked = []

  for (;;) {
    const progress = addXp(next.xp, next.level, pendingXp)

    next = {
      ...next,
      xp: progress.xp,
      level: progress.level,
      gold: next.gold + pendingGold,
    }

    const newlyUnlocked = checkAchievements({
      completedQuestCount: next.history.length,
      currentStreak: next.currentStreak,
      level: next.level,
      unlockedAchievements: next.unlockedAchievements,
    })

    if (newlyUnlocked.length === 0) {
      break
    }

    unlocked.push(...newlyUnlocked)

    next = {
      ...next,
      unlockedAchievements: [
        ...next.unlockedAchievements,
        ...newlyUnlocked.map((achievement) => achievement.id),
      ],
    }

    pendingXp = newlyUnlocked.reduce(
      (total, achievement) => total + achievement.rewardXp,
      0
    )

    pendingGold = newlyUnlocked.reduce(
      (total, achievement) => total + achievement.rewardGold,
      0
    )
  }

  return { game: next, unlocked }
}


/*
=========================================
COMPLETE QUEST

Returns the new game plus the messages
to show the player.
=========================================
*/

export function completeQuest(game, questId, now = new Date()) {
  const quest = game.quests.find((item) => item.id === questId)

  if (!quest || quest.completed || !isScheduledOn(quest, now)) {
    return { game, notices: [] }
  }

  const streak = updateStreak(
    game.currentStreak,
    game.lastCompletionDate,
    now
  )

  const streakIncreased =
    streak.currentStreak > game.currentStreak

  const streakBonusXp = streakIncreased
    ? Math.round(
        quest.xp * (getStreakBonus(streak.currentStreak) - 1)
      )
    : 0

  const milestone = streakIncreased
    ? getStreakMilestone(streak.currentStreak)
    : null

  const completed = {
    ...game,
    quests: game.quests.map((item) =>
      item.id === questId
        ? {
            ...item,
            completed: true,
            lastCompletedDate: getDateKey(now),
          }
        : item
    ),
    history: addHistoryEntry(game.history, quest, now),
    currentStreak: streak.currentStreak,
    lastCompletionDate: streak.lastCompletionDate,
    bestStreak: Math.max(game.bestStreak, streak.currentStreak),
  }

  const rewarded = grantRewards(
    completed,
    quest.xp + streakBonusXp + (milestone ? milestone.xp : 0),
    quest.gold
  )

  const notices = []

  if (milestone) {
    notices.push({
      type: 'milestone',
      text:
        milestone.icon + ' ' + milestone.title +
        ' MILESTONE! ' + milestone.days +
        ' DAYS: +' + milestone.xp + ' XP',
    })
  } else if (streakIncreased) {
    notices.push({
      type: 'streak',
      text:
        '🔥 ' + streak.currentStreak + ' day streak!' +
        (streakBonusXp > 0
          ? ' +' + streakBonusXp + ' bonus XP'
          : ''),
    })
  }

  return {
    game: rewarded.game,
    notices: [
      ...notices,
      ...getProgressNotices(game, rewarded),
    ],
  }
}


/*
=========================================
LEVEL UP + ACHIEVEMENT MESSAGES
=========================================
*/

function getProgressNotices(before, { game, unlocked }) {
  const notices = []

  if (game.level > before.level) {
    notices.push({
      type: 'level',
      text:
        '⚔️ LEVEL UP! You are now Level ' + game.level + '!',
    })
  }

  if (unlocked.length > 0) {
    notices.push({
      type: 'achievement',
      text:
        '🏅 ACHIEVEMENT UNLOCKED: ' +
        unlocked[0].icon + ' ' + unlocked[0].title +
        (unlocked.length > 1
          ? ' (+' + (unlocked.length - 1) + ' more)'
          : ''),
    })
  }

  return notices
}


/*
=========================================
CREATE / UPDATE / DELETE QUEST
=========================================
*/

export function createQuest(game, quest) {
  return {
    ...game,
    quests: [...game.quests, quest],
  }
}


export function updateQuest(game, updatedQuest, now = new Date()) {
  const quests = game.quests.map((quest) =>
    quest.id === updatedQuest.id
      ? {
          ...quest,
          ...updatedQuest,
          completed: quest.completed,
          lastCompletedDate: quest.lastCompletedDate,
        }
      : quest
  )

  return {
    ...game,
    quests: resetQuests(quests, now),
  }
}


export function deleteQuest(game, questId) {
  return {
    ...game,
    quests: game.quests.filter((quest) => quest.id !== questId),
  }
}
