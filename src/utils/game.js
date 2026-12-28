/*
=========================================
GAME RULES

Pure functions only: they take a game,
return a new game, and never touch
localStorage or React.
=========================================
*/

import { checkAchievements } from './achievements'
import { BOSS_REWARD, createBoss, ensureWeeklyBoss, getBoss, hitBoss } from './boss'
import { updateCampaigns } from './campaigns'
import { getChestReward, getChestState } from './chest'
import { getDateKey } from './date'

import {
  QUEST_DEFAULTS,
  getTimerFinish,
  getTimerSeconds,
  initialQuests,
  isCreatedOn,
  isScheduledOn,
  resetQuests,
} from './quests'

import { AVATARS, DEFAULT_REWARDS, THEMES } from './shop'
import { SAVE_VERSION } from './storage'

import {
  getStreakBonus,
  getStreakMilestone,
  settleMissedDays,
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
    ...QUEST_DEFAULTS,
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
    rewards: DEFAULT_REWARDS,
    streakFreezes: 0,
    frozenDays: [],
    ownedItems: [],
    avatar: AVATARS[0].id,
    theme: THEMES[0].id,
    boss: createBoss(quests, now),
    bossesDefeated: 0,
    chestOpenedOn: null,
    language: 'en',
  }
}


/*
=========================================
PREPARE GAME FOR TODAY

Opens finished quests again, settles
missed days and brings the weekly boss.
Safe to call any time.
=========================================
*/

export function prepareGameForToday(game, now = new Date()) {
  const today = getDateKey(now)

  if (game.lastPlayedDate !== today) {
    game = {
      ...settleMissedDays(game, now),
      quests: resetQuests(game.quests, now),
      lastPlayedDate: today,
    }
  }

  return ensureWeeklyBoss(game, now)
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
            progress:
              item.goalType === 'timer'
                ? item.target * 60
                : item.target,
            timerStartedAt: null,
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
      text: 'Only {n} new quests a day earn rewards. This one starts paying tomorrow.',
      vars: { n: NEW_QUEST_REWARDS_PER_DAY },
    })
  }

  if (milestone) {
    notices.push({
      type: 'milestone',
      text: '{icon} {title} milestone! {n} days: +{xp} XP',
      vars: {
        icon: milestone.icon,
        title: { t: milestone.title },
        n: milestone.days,
        xp: milestone.xp,
      },
    })
  } else if (streakIncreased) {
    notices.push({
      type: 'streak',
      text:
        streakBonusXp > 0
          ? '🔥 {n} day streak! +{xp} bonus XP'
          : '🔥 {n} day streak!',
      vars: { n: streak.currentStreak, xp: streakBonusXp },
    })
  }

  notices.push(...getProgressNotices(game, result))

  const hit = hitBoss(result.game, questXp)
  let next = hit.game

  if (hit.defeated) {
    const spoils = grantRewards(
      next, BOSS_REWARD.xp, BOSS_REWARD.gold
    )

    notices.push(
      {
        type: 'milestone',
        text: '{icon} {name} defeated! +{xp} XP, +{gold} 🪙',
        vars: {
          icon: getBoss(next.boss.week).icon,
          name: { t: getBoss(next.boss.week).name },
          ...BOSS_REWARD,
        },
      },
      ...getProgressNotices(next, spoils)
    )

    next = spoils.game
  }

  const settled = settleCampaigns(next, now)

  return {
    game: settled.game,
    notices: [...notices, ...settled.notices],
  }
}


/*
=========================================
TAP QUEST

What the round button on a quest does: finish
it, add one to a count, or start and pause
a timer. Only one timer runs at a time.
=========================================
*/

const setQuest = (game, questId, values) => ({
  ...game,
  quests: game.quests.map((quest) =>
    quest.id === questId ? { ...quest, ...values } : quest
  ),
})


function pauseTimer(quest, now) {
  return quest.timerStartedAt
    ? {
        ...quest,
        progress: getTimerSeconds(quest, now),
        progressDate: getDateKey(now),
        timerStartedAt: null,
      }
    : quest
}


export function addProgress(game, questId, amount, now = new Date()) {
  const quest = game.quests.find((item) => item.id === questId)

  if (
    !quest ||
    quest.goalType !== 'count' ||
    quest.completed ||
    !isScheduledOn(quest, now)
  ) {
    return { game, notices: [] }
  }

  const progress = Math.max(0, quest.progress + amount)

  if (progress >= quest.target) {
    return completeQuest(game, questId, now)
  }

  return {
    game:
      progress === quest.progress
        ? game
        : setQuest(game, questId, {
            progress,
            progressDate: getDateKey(now),
          }),
    notices: [],
  }
}


export function tapQuest(game, questId, now = new Date()) {
  const quest = game.quests.find((item) => item.id === questId)

  if (!quest || quest.completed || !isScheduledOn(quest, now)) {
    return { game, notices: [] }
  }

  if (quest.goalType === 'count') {
    return addProgress(game, questId, 1, now)
  }

  if (quest.goalType !== 'timer') {
    return completeQuest(game, questId, now)
  }

  const paused = {
    ...game,
    quests: game.quests.map((item) => pauseTimer(item, now)),
  }

  return {
    game: quest.timerStartedAt
      ? paused
      : setQuest(paused, questId, {
          timerStartedAt: now.toISOString(),
          progressDate: getDateKey(now),
        }),
    notices: [],
  }
}


/*
=========================================
FINISH TIMERS

Completes every timer whose time is up,
also when the app was closed meanwhile.
=========================================
*/

export function finishTimers(game, now = new Date()) {
  const notices = []

  for (const quest of game.quests) {
    const finish = getTimerFinish(quest)

    if (!finish || finish > now) {
      continue
    }

    const result = completeQuest(game, quest.id, now)

    /* It ran into a day the quest is not planned for. */

    game =
      result.game === game
        ? setQuest(game, quest.id, {
            progress: 0,
            progressDate: null,
            timerStartedAt: null,
          })
        : result.game

    if (result.notices.length > 0) {
      notices.push({
        type: 'level',
        text: '⏱️ Time is up: {title} is done!',
        vars: { title: quest.title },
      })
    }

    notices.push(...result.notices)
  }

  return { game, notices }
}


/*
=========================================
OPEN DAILY CHEST
=========================================
*/

export function openChest(game, roll, now = new Date()) {
  if (getChestState(game, now) !== 'ready') {
    return { game, notices: [] }
  }

  const { xp = 0, gold = 0, freeze = 0 } = getChestReward(game, roll)

  const opened = {
    ...game,
    chestOpenedOn: getDateKey(now),
    streakFreezes: game.streakFreezes + freeze,
  }

  const result = grantRewards(opened, xp, gold)

  return {
    game: result.game,
    notices: [
      {
        type: 'milestone',
        text: freeze
          ? '🎁 The chest had a streak freeze! ❄️'
          : xp
            ? '🎁 The chest had {n} XP!'
            : '🎁 The chest had {n} gold!',
        vars: { n: xp || gold },
      },
      ...getProgressNotices(game, result),
    ],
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
        text: '{icon} Campaign complete: {title}! +{xp} XP',
        vars: {
          icon: campaign.icon,
          title: campaign.title,
          xp: campaign.bonusXp,
        },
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
      text: '⚔️ Level up! You are now Level {n}!',
      vars: { n: game.level },
    })
  }

  if (unlocked.length > 0) {
    notices.push({
      type: 'achievement',
      text:
        unlocked.length > 1
          ? '🏅 Achievement unlocked: {icon} {title} (+{n} more)'
          : '🏅 Achievement unlocked: {icon} {title}',
      vars: {
        icon: unlocked[0].icon,
        title: { t: unlocked[0].title },
        n: unlocked.length - 1,
      },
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
    quests: [...game.quests, { ...QUEST_DEFAULTS, ...quest }],
  }
}


/*
Progress is kept while the goal still fits
it. A lower goal leaves the last step open,
so saving the form never finishes a quest.
*/

function keepProgress(quest, updated) {
  const goalType = updated.goalType ?? quest.goalType
  const target = updated.target ?? quest.target

  if (quest.completed) {
    return {
      progress: goalType === 'timer' ? target * 60 : target,
      progressDate: quest.progressDate,
      timerStartedAt: null,
    }
  }

  if (goalType !== quest.goalType) {
    return { progress: 0, progressDate: null, timerStartedAt: null }
  }

  if (goalType === 'timer' && target !== quest.target) {
    return { progress: 0, progressDate: null, timerStartedAt: null }
  }

  return {
    progress:
      goalType === 'count'
        ? Math.min(quest.progress, target - 1)
        : quest.progress,
    progressDate: quest.progressDate,
    timerStartedAt: quest.timerStartedAt,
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
          ...keepProgress(quest, updatedQuest),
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
