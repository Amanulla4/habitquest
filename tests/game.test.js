import { describe, expect, it } from 'vitest'

import { gameReducer } from '../src/context/gameReducer'

import {
  NEW_QUEST_REWARDS_PER_DAY,
  completeQuest,
  createCampaign,
  createNewGame,
  createQuest,
  deleteQuest,
  prepareGameForToday,
  updateCampaign,
} from '../src/utils/game'


/* 26 December 2026 is a Saturday. */
const saturday = new Date(2026, 11, 26, 10)
const sunday = new Date(2026, 11, 27, 10)
const monday = new Date(2026, 11, 28, 10)


function getTotalXp(game) {
  let total = game.xp

  for (let level = 1; level < game.level; level++) {
    total += 100 + (level - 1) * 50
  }

  return total
}


function withFrequency(frequency) {
  const game = createNewGame(saturday)

  return {
    ...game,
    quests: [{ ...game.quests[1], frequency }],
  }
}


describe('new game', () => {
  it('starts from zero with every quest open', () => {
    const game = createNewGame(saturday)

    expect(getTotalXp(game)).toBe(0)
    expect(game.gold).toBe(0)
    expect(game.quests.some((quest) => quest.completed)).toBe(false)
  })
})


describe('completing a quest', () => {
  it('works for a brand new player and pays once', () => {
    const start = createNewGame(saturday)
    const first = completeQuest(start, 2, saturday)

    /* 25 quest XP + 25 for the First Step achievement */
    expect(getTotalXp(first.game) - getTotalXp(start)).toBe(50)
    expect(first.game.unlockedAchievements).toEqual(['first-step'])
    expect(first.game.currentStreak).toBe(1)
    expect(first.game.history).toHaveLength(1)

    const second = completeQuest(first.game, 2, saturday)

    expect(second.game).toBe(first.game)
  })

  it('ignores a quest that is not scheduled today', () => {
    const game = withFrequency('Weekdays')

    expect(completeQuest(game, 2, saturday).game).toBe(game)
  })
})


describe('daily reset', () => {
  it('changes nothing on the same day', () => {
    const game = createNewGame(saturday)

    expect(prepareGameForToday(game, saturday)).toBe(game)
  })

  it('opens daily quests the next day and keeps progress', () => {
    const { game } = completeQuest(
      withFrequency('Daily'), 2, saturday
    )
    const next = prepareGameForToday(game, sunday)

    expect(next.quests[0].completed).toBe(false)
    expect(next.gold).toBe(game.gold)
    expect(next.currentStreak).toBe(1)
  })

  it('opens weekly quests only on the next Monday', () => {
    const { game } = completeQuest(
      withFrequency('Weekly'), 2, saturday
    )
    const onSunday = prepareGameForToday(game, sunday)
    const onMonday = prepareGameForToday(onSunday, monday)

    expect(onSunday.quests[0].completed).toBe(true)
    expect(onMonday.quests[0].completed).toBe(false)
  })

  it('opens weekday quests again', () => {
    const { game } = completeQuest(
      withFrequency('Weekdays'), 2, monday
    )
    const tuesday = new Date(2026, 11, 29, 10)

    expect(game.quests[0].completed).toBe(true)
    expect(
      prepareGameForToday(game, tuesday).quests[0].completed
    ).toBe(false)
  })

  it('ends a broken streak but keeps the best one', () => {
    const { game } = completeQuest(
      createNewGame(saturday), 2, saturday
    )
    const next = prepareGameForToday(game, monday)

    expect(next.currentStreak).toBe(0)
    expect(next.bestStreak).toBe(1)
  })
})


describe('campaigns', () => {
  const campaign = {
    id: 'c1',
    icon: '🏰',
    title: 'Two days',
    targetDays: 2,
    bonusXp: 30,
    questIds: [2, 4],
    completedDays: [],
    completedAt: null,
  }

  const start = () =>
    createCampaign(createNewGame(saturday), campaign, saturday).game

  const finishDay = (game, now) =>
    completeQuest(
      completeQuest(
        prepareGameForToday(game, now), 2, now
      ).game,
      4,
      now
    ).game

  it('counts a day only when all linked quests are done', () => {
    const half = completeQuest(start(), 2, saturday).game

    expect(half.campaigns[0].completedDays).toEqual([])

    expect(
      completeQuest(half, 4, saturday).game.campaigns[0]
        .completedDays
    ).toEqual(['2026-12-26'])
  })

  it('pays the bonus exactly once', () => {
    const dayOne = finishDay(start(), saturday)
    const almost = completeQuest(
      prepareGameForToday(dayOne, sunday), 2, sunday
    ).game
    const finished = completeQuest(almost, 4, sunday).game

    expect(getTotalXp(finished) - getTotalXp(almost)).toBe(10 + 30)
    expect(finished.campaigns[0].completedAt).toBeTruthy()

    const edited = updateCampaign(
      finished, { ...campaign, targetDays: 2 }, sunday
    ).game
    const later = finishDay(edited, monday)

    expect(later.campaigns[0]).toEqual(finished.campaigns[0])
  })

  it('unlinks a deleted quest', () => {
    expect(
      deleteQuest(start(), 2).campaigns[0].questIds
    ).toEqual([4])
  })
})


describe('new quest reward limit', () => {
  const newQuest = (id, now) => ({
    id,
    title: 'Quest ' + id,
    frequency: 'Daily',
    xp: 10,
    gold: 5,
    completed: false,
    createdAt: now.toISOString(),
  })

  const farm = (game, times, now) => {
    let next = game

    for (let index = 0; index < times; index++) {
      const id = 'new-' + index

      next = createQuest(next, newQuest(id, now))
      next = completeQuest(next, id, now).game
      next = deleteQuest(next, id)
    }

    return next
  }

  it('stops paying for create, complete and delete', () => {
    const atLimit = farm(
      createNewGame(saturday), NEW_QUEST_REWARDS_PER_DAY, saturday
    )
    const extra = createQuest(atLimit, newQuest('extra', saturday))
    const { game, notices } = completeQuest(extra, 'extra', saturday)

    expect(getTotalXp(game)).toBe(getTotalXp(atLimit))
    expect(game.gold).toBe(atLimit.gold)
    expect(game.quests.at(-1).completed).toBe(true)
    expect(notices[0].type).toBe('limit')

    /* Unpaid quests do not count for Quest Warrior (10). */
    expect(
      farm(createNewGame(saturday), 12, saturday)
        .unlockedAchievements
    ).not.toContain('quest-warrior')
  })

  it('still pays older quests, and the new one tomorrow', () => {
    const atLimit = farm(
      createNewGame(saturday), NEW_QUEST_REWARDS_PER_DAY, saturday
    )

    expect(
      completeQuest(atLimit, 2, saturday).game.gold
    ).toBe(atLimit.gold + 15)

    const waiting = createQuest(atLimit, newQuest('extra', saturday))

    expect(
      completeQuest(waiting, 'extra', sunday).game.gold
    ).toBe(waiting.gold + 5)
  })
})


describe('undo', () => {
  const start = {
    game: createNewGame(saturday),
    notices: [],
    nextNoticeId: 1,
  }
  const complete = (state, questId) =>
    gameReducer(state, {
      type: 'complete-quest', questId, now: saturday,
    })
  const undo = (state) =>
    gameReducer(state, { type: 'undo-quest', now: saturday })

  it('takes back everything the last quest changed', () => {
    const undone = undo(complete(start, 2))

    expect(undone.game).toEqual(start.game)
    expect(undone.notices).toEqual([])
  })

  it('only reaches back one quest', () => {
    const one = complete(start, 2)
    const undone = undo(complete(one, 3))

    expect(undone.game).toEqual(one.game)
    expect(undo(undone)).toBe(undone)
  })

  it('is gone after another change', () => {
    const renamed = gameReducer(complete(start, 2), {
      type: 'rename-player', playerName: 'Hero', now: saturday,
    })

    expect(undo(renamed)).toBe(renamed)
  })
})
