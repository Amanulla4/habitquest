import { getXpRequired, calculateLevel } from '../utils/xp'
import { MAX_FREEZES } from '../utils/shop'


/*
=========================================
MERGE

base is the last game both sides agreed
on. What only one side changed is taken
from that side. When both changed the same
thing, gold and XP are added up, and the
newest state of a quest or streak wins.
=========================================
*/

export function isSame(a, b) {
  if (a === b) {
    return true
  }

  if (
    typeof a !== 'object' || typeof b !== 'object' ||
    a === null || b === null ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    return false
  }

  const keys = Object.keys(a)

  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && isSame(a[key], b[key]))
  )
}


/* The side that changed. When both did, both() decides. */

function pick(base, local, remote, both = () => local) {
  if (isSame(local, base) || isSame(local, remote)) {
    return remote
  }

  return isSame(remote, base) ? local : both()
}


function mergeFields(base, local, remote) {
  const merged = {}

  for (const key of Object.keys({ ...remote, ...local })) {
    merged[key] = pick(base?.[key], local[key], remote[key])
  }

  return merged
}


/* An item that one side deleted stays deleted, unless the other side changed it. */

function mergeList(base, local, remote, mergeItem) {
  const byId = (list) => new Map(list.map((item) => [item.id, item]))
  const bases = byId(base)
  const locals = byId(local)
  const remotes = byId(remote)

  return [...new Set([...remotes.keys(), ...locals.keys()])]
    .map((id) =>
      pick(bases.get(id), locals.get(id), remotes.get(id), () => {
        const mine = locals.get(id)
        const theirs = remotes.get(id)

        return mine && theirs
          ? mergeItem(bases.get(id), mine, theirs)
          : (mine ?? theirs)
      })
    )
    .filter(Boolean)
}


function mergeSet(base, local, remote) {
  return [...new Set([...remote, ...local])].filter(
    (item) =>
      !base.includes(item) ||
      (local.includes(item) && remote.includes(item))
  )
}


/* The state of a quest moves as one piece. */

const getState = (quest) => ({
  completed: quest.completed,
  lastCompletedDate: quest.lastCompletedDate,
  progress: quest.progress,
  progressDate: quest.progressDate,
  timerStartedAt: quest.timerStartedAt,
})


function getNewerState(local, remote) {
  const rank = (state) => [
    [state.lastCompletedDate ?? '', state.progressDate ?? '']
      .sort()
      .at(-1),
    Number(state.completed),
    state.progress,
  ]

  const mine = rank(local)
  const theirs = rank(remote)

  for (let index = 0; index < mine.length; index++) {
    if (mine[index] !== theirs[index]) {
      return mine[index] > theirs[index] ? local : remote
    }
  }

  return local
}


function mergeQuest(base, local, remote) {
  const mine = getState(local)
  const theirs = getState(remote)

  return {
    ...mergeFields(base, local, remote),
    ...pick(base && getState(base), mine, theirs, () =>
      getNewerState(mine, theirs)
    ),
  }
}


function mergeCampaign(base, local, remote) {
  return {
    ...mergeFields(base, local, remote),
    completedDays: mergeSet(
      base?.completedDays ?? [],
      local.completedDays,
      remote.completedDays
    ).sort(),
    completedAt: local.completedAt ?? remote.completedAt,
  }
}


function mergeReward(base, local, remote) {
  return {
    ...mergeFields(base, local, remote),
    timesBought:
      local.timesBought +
      remote.timesBought -
      (base?.timesBought ?? 0),
  }
}


function getTotalXp(game) {
  let total = game.xp

  for (let level = 1; level < game.level; level++) {
    total += getXpRequired(level)
  }

  return total
}


export function mergeGames(base, local, remote) {
  if (isSame(local, base)) {
    return remote
  }

  if (isSame(remote, base)) {
    return local
  }

  /*
  The same quest finished on both devices
  on one day counts, and pays, only once.
  */

  const known = new Set(base.history.map((entry) => entry.id))
  const theirs = new Set(remote.history.map((entry) => entry.id))

  const twice = local.history.filter(
    (entry) => theirs.has(entry.id) && !known.has(entry.id)
  )

  const double = (key) =>
    twice.reduce((total, entry) => total + entry[key], 0)

  const add = (read, extra = 0) =>
    Math.max(0, read(local) + read(remote) - read(base) - extra)

  const streak = pick(
    [base.lastCompletionDate, base.currentStreak],
    [local.lastCompletionDate, local.currentStreak],
    [remote.lastCompletionDate, remote.currentStreak],
    () => {
      const mine = local.lastCompletionDate ?? ''
      const other = remote.lastCompletionDate ?? ''

      if (mine === other) {
        return [
          local.lastCompletionDate,
          Math.max(local.currentStreak, remote.currentStreak),
        ]
      }

      const newer = mine > other ? local : remote

      return [newer.lastCompletionDate, newer.currentStreak]
    }
  )

  const boss = pick(base.boss, local.boss, remote.boss, () => {
    if (local.boss?.week !== remote.boss?.week) {
      return (local.boss?.week ?? '') > (remote.boss?.week ?? '')
        ? local.boss
        : remote.boss
    }

    const before =
      base.boss?.week === local.boss.week ? base.boss.damage : 0

    const damage = Math.min(
      remote.boss.maxHealth,
      Math.max(
        0,
        local.boss.damage + remote.boss.damage - before - double('xp')
      )
    )

    /* At 1 health the next quest beats it and pays the reward. */

    const defeated = local.boss.defeated || remote.boss.defeated

    return {
      ...remote.boss,
      damage: defeated
        ? remote.boss.maxHealth
        : Math.min(damage, remote.boss.maxHealth - 1),
      defeated,
    }
  })

  const progress = calculateLevel(add(getTotalXp, double('xp')))

  const latest = (key) =>
    [local[key] ?? '', remote[key] ?? ''].sort().at(-1) || null

  return {
    ...mergeFields(base, local, remote),
    xp: progress.xp,
    level: progress.level,
    gold: add((game) => game.gold, double('gold')),
    currentStreak: streak[1],
    lastCompletionDate: streak[0],
    bestStreak: Math.max(
      local.bestStreak, remote.bestStreak, streak[1]
    ),
    streakFreezes: Math.min(
      MAX_FREEZES, add((game) => game.streakFreezes)
    ),
    bossesDefeated: add((game) => game.bossesDefeated),
    boss,
    chestOpenedOn: latest('chestOpenedOn'),
    lastPlayedDate: latest('lastPlayedDate'),
    quests: mergeList(
      base.quests, local.quests, remote.quests, mergeQuest
    ),
    campaigns: mergeList(
      base.campaigns, local.campaigns, remote.campaigns,
      mergeCampaign
    ),
    rewards: mergeList(
      base.rewards, local.rewards, remote.rewards, mergeReward
    ),
    history: mergeList(
      base.history, local.history, remote.history,
      (_, mine) => mine
    ).sort((a, b) =>
      (b.completedAt ?? b.date).localeCompare(a.completedAt ?? a.date)
    ),
    unlockedAchievements: mergeSet(
      base.unlockedAchievements,
      local.unlockedAchievements,
      remote.unlockedAchievements
    ),
    ownedItems: mergeSet(
      base.ownedItems, local.ownedItems, remote.ownedItems
    ),
    frozenDays: mergeSet(
      base.frozenDays, local.frozenDays, remote.frozenDays
    ).sort(),
  }
}
