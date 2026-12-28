/*
=========================================
GAME RULES

Pure functions only: they take a game,
return a new game, and never touch
localStorage or React.
=========================================
*/

import { checkAchievements } from './achievements'
import { updateCampaigns } from './campaigns'
import { getDateKey } from './date'

import {
  initialQuests,
  isCreatedOn,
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

import { addXp } from './xp'


/*
Quests created today can pay this many
rewards per day. Without a limit, creating,
completing and deleting a quest would earn
endless XP and gold.
*/

export const NEW_QUEST_REWARDS_PER_DAY = 5


/*
=========================================
NEW GAME
=========================================
*/

export function createNewGame(now = new Date()) {
  const today = getDateKey(now)

  const quests = initialQuests.map((quest) => ({
    ...quest,
    lastCompletedDate: null,
  }))

  return {
    version: SAVE_VERSION,
    playerName: 'Adventurer',
    quests,
    level: 1,
    xp: 0,
    gold: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastCompletionDate: null,
    lastPlayedDate: today,
    history: [],
    unlockedAchievements: [],
    campaigns: [],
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

One entry per quest per day. The history
outlives a deleted quest, so it is also
what the new quest limit is counted from.
=========================================
*/

export function countRewardedQuests(history) {
  return history.filter((entry) => entry.rewarded !== false).length
}


function hasRewardLeft(game, quest, now) {
  if (!isCreatedOn(quest, now)) {
    return true
  }

  const today = getDateKey(now)

  const paidToday = game.history.filter(
    (entry) =>
      entry.date === today &&
      entry.isNewQuest &&
      entry.rewarded !== false
  ).length

  return paidToday < NEW_QUEST_REWARDS_PER_DAY
}


export function addHistoryEntry(
  history,
  quest,
  now = new Date(),
  rewarded = true
) {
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
      xp: rewarded ? quest.xp : 0,
      gold: rewarded ? quest.gold : 0,
      rewarded,
      isNewQuest: isCreatedOn(quest, now),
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
      completedQuestCount: countRewardedQuests(next.history),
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

  const rewarded = hasRewardLeft(game, quest, now)
  const questXp = rewarded ? quest.xp : 0
  const questGold = rewarded ? quest.gold : 0

  const streak = updateStreak(
    game.currentStreak,
    game.lastCompletionDate,
    now
  )

  const streakIncreased =
    streak.currentStreak > game.currentStreak

  const streakBonusXp = streakIncreased
    ? Math.round(
        questXp * (getStreakBonus(streak.currentStreak) - 1)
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
    history: addHistoryEntry(game.history, quest, now, rewarded),
    currentStreak: streak.currentStreak,
    lastCompletionDate: streak.lastCompletionDate,
    bestStreak: Math.max(game.bestStreak, streak.currentStreak),
  }

  const result = grantRewards(
    completed,
    questXp + streakBonusXp + (milestone ? milestone.xp : 0),
    questGold
  )

  const notices = []

  if (!rewarded) {
    notices.push({
      type: 'limit',
      text:
        'Only ' + NEW_QUEST_REWARDS_PER_DAY +
        ' new quests a day earn rewards. ' +
        'This one starts paying tomorrow.',
    })
  }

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

  notices.push(...getProgressNotices(game, result))

  const settled = settleCampaigns(result.game, now)

  return {
    game: settled.game,
    notices: [...notices, ...settled.notices],
  }
}


/*
=========================================
SETTLE CAMPAIGNS

Counts today for each campaign and pays
the bonus of those that just finished.
=========================================
*/

export function settleCampaigns(game, now = new Date()) {
  const { campaigns, finished } = updateCampaigns(
    game.campaigns,
    game.quests,
    now
  )

  if (campaigns === game.campaigns) {
    return { game, notices: [] }
  }

  const updated = { ...game, campaigns }

  if (finished.length === 0) {
    return { game: updated, notices: [] }
  }

  const rewarded = grantRewards(
    updated,
    finished.reduce(
      (total, campaign) => total + campaign.bonusXp,
      0
    ),
    0
  )

  return {
    game: rewarded.game,
    notices: [
      ...finished.map((campaign) => ({
        type: 'milestone',
        text:
          campaign.icon + ' CAMPAIGN COMPLETE: ' +
          campaign.title + '! +' + campaign.bonusXp + ' XP',
      })),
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
    campaigns: game.campaigns.map((campaign) =>
      campaign.questIds.includes(questId)
        ? {
            ...campaign,
            questIds: campaign.questIds.filter(
              (id) => id !== questId
            ),
          }
        : campaign
    ),
  }
}


/*
=========================================
CREATE / UPDATE / DELETE CAMPAIGN

A new or edited campaign is settled right
away, so linked quests that were already
finished today count for today.
=========================================
*/

export function createCampaign(game, campaign, now = new Date()) {
  return settleCampaigns(
    {
      ...game,
      campaigns: [...game.campaigns, campaign],
    },
    now
  )
}


export function updateCampaign(game, updatedCampaign, now = new Date()) {
  const campaigns = game.campaigns.map((campaign) =>
    campaign.id === updatedCampaign.id && !campaign.completedAt
      ? { ...campaign, ...updatedCampaign }
      : campaign
  )

  return settleCampaigns({ ...game, campaigns }, now)
}


export function deleteCampaign(game, campaignId) {
  return {
    ...game,
    campaigns: game.campaigns.filter(
      (campaign) => campaign.id !== campaignId
    ),
  }
}
