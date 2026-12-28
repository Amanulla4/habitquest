import { describe, expect, it } from 'vitest'

import { dictionary } from '../src/i18n/dictionary'
import { translate } from '../src/i18n/translate'
import { ACHIEVEMENTS } from '../src/utils/achievements'
import { BOSSES, createBoss, getBoss } from '../src/utils/boss'
import { getChestReward, getChestState } from '../src/utils/chest'

import {
  addProgress,
  completeQuest,
  createNewGame,
  finishTimers,
  openChest,
  prepareGameForToday,
  tapQuest,
  updateQuest,
} from '../src/utils/game'

import { initialQuests, isScheduledOn } from '../src/utils/quests'

import {
  DEFAULT_REWARDS,
  THEMES,
  buyFreeze,
  buyReward,
  chooseItem,
} from '../src/utils/shop'

import { getHabitScores, getMonthDays } from '../src/utils/stats'
import { STREAK_MILESTONES } from '../src/utils/streak'


/* 28 December 2026 is a Monday. */
const day = (date, hour = 10, minute = 0) =>
  new Date(2026, 11, date, hour, minute)

const monday = day(28)


function withQuest(values, now = monday) {
  const game = createNewGame(now)

  return {
    ...game,
    quests: [{ ...game.quests[1], ...values }],
  }
}


describe('shop', () => {
  const rich = { ...createNewGame(monday), gold: 400 }

  it('takes the price of a reward, and only when it can be paid', () => {
    const bought = buyReward(rich, 'reward-3')

    expect(bought.gold).toBe(100)
    expect(bought.rewards[2].timesBought).toBe(1)
    expect(buyReward(bought, 'reward-3')).toBe(bought)
  })

  it('pays for a look once', () => {
    const fox = chooseItem(rich, 'avatar', 'fox')
    const back = chooseItem(
      chooseItem(fox, 'avatar', 'mage'), 'avatar', 'fox'
    )

    expect(fox.gold).toBe(300)
    expect(back.gold).toBe(300)
    expect(back.avatar).toBe('fox')
  })

  it('keeps level looks closed until that level', () => {
    expect(chooseItem(rich, 'theme', 'ocean')).toBe(rich)
    expect(
      chooseItem({ ...rich, level: 3 }, 'theme', 'ocean').theme
    ).toBe('ocean')
  })
})


describe('streak freeze', () => {
  const streak = (values) => ({
    ...createNewGame(day(22)),
    currentStreak: 5,
    lastCompletionDate: '2026-12-22',
    streakFreezes: 2,
    ...values,
  })

  it('stops at two', () => {
    const full = { ...streak(), gold: 500 }

    expect(buyFreeze(full)).toBe(full)
  })

  it('covers a missed day and lets the streak grow on', () => {
    const next = prepareGameForToday(streak(), day(24))

    expect(next.currentStreak).toBe(5)
    expect(next.streakFreezes).toBe(1)
    expect(next.frozenDays).toEqual(['2026-12-23'])
    expect(
      completeQuest(next, 2, day(24)).game.currentStreak
    ).toBe(6)
  })

  it('is not wasted when too many days were missed', () => {
    const next = prepareGameForToday(streak(), day(26))

    expect(next.currentStreak).toBe(0)
    expect(next.streakFreezes).toBe(2)
  })

  it('is not needed on days without quests', () => {
    const game = streak()
    const next = prepareGameForToday(
      {
        ...game,
        quests: [
          { ...game.quests[1], frequency: 'Custom', days: [2, 5] },
        ],
      },
      day(25)
    )

    expect(next.currentStreak).toBe(5)
    expect(next.streakFreezes).toBe(2)
  })
})


describe('custom days', () => {
  it('opens only on the chosen days', () => {
    const quest = { frequency: 'Custom', days: [1, 3] }

    expect(isScheduledOn(quest, day(28))).toBe(true)
    expect(isScheduledOn(quest, day(29))).toBe(false)
    expect(isScheduledOn(quest, day(30))).toBe(true)
  })
})


describe('count quests', () => {
  const start = withQuest({ goalType: 'count', target: 3 })
  const tap = (game) => tapQuest(game, 2, monday).game

  it('finishes and pays on the last tap', () => {
    const two = tap(tap(start))

    expect(two.quests[0]).toMatchObject({
      progress: 2, completed: false,
    })
    expect(two.gold).toBe(0)

    const done = tap(two)

    expect(done.quests[0].completed).toBe(true)
    expect(done.history).toHaveLength(1)
  })

  it('goes down again, but not below 0', () => {
    const minus = (game) => addProgress(game, 2, -1, monday).game

    expect(minus(tap(start)).quests[0].progress).toBe(0)
    expect(minus(start)).toBe(start)
  })

  it('starts from 0 the next day', () => {
    expect(
      prepareGameForToday(tap(start), day(29)).quests[0].progress
    ).toBe(0)
  })

  it('is not finished by lowering the goal', () => {
    const two = tap(tap(start))
    const { quests } = updateQuest(
      two, { ...two.quests[0], target: 2 }, monday
    )

    expect(quests[0]).toMatchObject({ progress: 1, completed: false })
  })
})


describe('timer quests', () => {
  const start = withQuest({ goalType: 'timer', target: 30 }, day(28))

  it('keeps the time over a pause', () => {
    const running = tapQuest(start, 2, day(28, 10, 0)).game
    const paused = tapQuest(running, 2, day(28, 10, 20)).game

    expect(paused.quests[0].progress).toBe(20 * 60)

    const again = tapQuest(paused, 2, day(28, 12, 0)).game

    expect(finishTimers(again, day(28, 12, 9)).game).toBe(again)
    expect(
      finishTimers(again, day(28, 12, 10)).game.quests[0].completed
    ).toBe(true)
  })

  it('counts for the new day when it ends after midnight', () => {
    const running = tapQuest(start, 2, day(28, 23, 50)).game
    const morning = day(29, 8)
    const { game } = finishTimers(
      prepareGameForToday(running, morning), morning
    )

    expect(game.quests[0].lastCompletedDate).toBe('2026-12-29')
  })

  it('does not pay today for a timer that ended yesterday', () => {
    const running = tapQuest(start, 2, day(28, 10)).game
    const next = prepareGameForToday(running, day(29, 8))

    expect(next.quests[0]).toMatchObject({
      completed: false, timerStartedAt: null, progress: 0,
    })
  })
})


describe('weekly boss', () => {
  it('takes damage and pays once', () => {
    const start = withQuest({ xp: 25 })
    const weak = {
      ...start,
      boss: { ...createBoss(start.quests, monday), maxHealth: 20 },
    }
    const { game } = completeQuest(weak, 2, monday)

    expect(game.boss).toMatchObject({ damage: 20, defeated: true })
    expect(game.bossesDefeated).toBe(1)

    /* 15 quest + 10 First Step + 100 boss */
    expect(game.gold).toBe(125)
  })

  it('is a new one every Monday', () => {
    const sunday = createNewGame(day(27))
    const next = prepareGameForToday(sunday, monday)

    expect(next.boss.week).toBe('2026-12-28')
    expect(getBoss(next.boss.week)).not.toBe(getBoss(sunday.boss.week))
  })

  it('has less health when the week is almost over', () => {
    const { quests } = createNewGame(monday)

    expect(createBoss(quests, monday).maxHealth).toBe(460)
    expect(createBoss(quests, day(27)).maxHealth).toBe(70)
  })
})


describe('daily chest', () => {
  it('opens once, after all quests of the day', () => {
    const start = withQuest({})

    expect(openChest(start, 0, monday).game).toBe(start)

    const done = completeQuest(start, 2, monday).game
    const opened = openChest(done, 0, monday).game

    expect(opened.gold).toBe(done.gold + 10)
    expect(getChestState(opened, monday)).toBe('opened')
    expect(openChest(opened, 0, monday).game).toBe(opened)
  })

  it('never gives more freezes than a player can hold', () => {
    expect(getChestReward({ streakFreezes: 0 }, 0.99)).toEqual({ freeze: 1 })
    expect(getChestReward({ streakFreezes: 2 }, 0.99)).toEqual({ gold: 100 })
  })
})


describe('statistics', () => {
  it('starts December 2026 on a Tuesday', () => {
    const days = getMonthDays(2026, 11, createNewGame(monday), monday)

    expect(days[0]).toBe(null)
    expect(days[1]).toMatchObject({ key: '2026-12-01', count: 0 })
    expect(days).toHaveLength(32)
  })

  it('compares done days with planned days', () => {
    const start = withQuest({ createdAt: day(24).toISOString() })
    const history = ['2026-12-24', '2026-12-26'].map((date) => ({
      questId: 2, date,
    }))

    /* 24 to 27 December. Today is still open. */
    expect(
      getHabitScores({ ...start, history }, monday)[0]
    ).toMatchObject({ done: 2, chances: 4, percent: 50 })
  })
})


describe('languages', () => {
  it('keeps every placeholder', () => {
    const names = (text) => (text.match(/\{\w+\}/g) ?? []).sort()

    for (const [english, versions] of Object.entries(dictionary)) {
      for (const version of versions) {
        expect(names(version), english).toEqual(names(english))
      }
    }
  })

  it('has every name from the game lists', () => {
    const texts = [
      ...ACHIEVEMENTS.flatMap((item) => [item.title, item.description]),
      ...BOSSES.map((item) => item.name),
      ...DEFAULT_REWARDS.map((item) => item.title),
      ...STREAK_MILESTONES.map((item) => item.title),
      ...THEMES.map((item) => item.name),
      ...initialQuests.flatMap((item) => [item.title, item.subtitle]),
    ]

    expect(texts.filter((text) => !dictionary[text])).toEqual([])
  })

  it('fills in values and falls back to English', () => {
    expect(translate('hi', 'Level {n}', { n: 3 })).toBe('लेवल 3')
    expect(translate('hi', 'My own quest')).toBe('My own quest')
  })
})
