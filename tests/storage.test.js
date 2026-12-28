import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createBackup, readBackup } from '../src/utils/backup'
import { createNewGame } from '../src/utils/game'

import {
  SAVE_VERSION,
  loadGame,
  migrateSave,
  saveGame,
} from '../src/utils/storage'


const now = new Date(2026, 11, 26, 10)

const oldSave = {
  quests: [
    { id: 1, icon: '🏃', title: 'Run', xp: 25, gold: 15, completed: true, isDaily: true },
    { id: 2, icon: '📚', title: 'Review', xp: 10, gold: 5, completed: true, isDaily: false, frequency: 'Weekly' },
  ],
  level: 3,
  xp: 20,
  gold: 90,
  currentStreak: 4,
  bestStreak: 6,
  lastCompletionDate: '2026-09-04',
  lastPlayedDate: '2026-09-04',
  history: [{ id: '2-x', questId: 2, date: '2026-09-02', xp: 10 }],
}


describe('save migration', () => {
  it('keeps the progress of an old save', () => {
    expect(migrateSave(oldSave, now)).toMatchObject({
      version: SAVE_VERSION,
      level: 3,
      xp: 20,
      gold: 90,
      currentStreak: 4,
      bestStreak: 6,
      unlockedAchievements: [],
      campaigns: [],
    })
  })

  it('recovers the day a quest was completed', () => {
    const { quests } = migrateSave(oldSave, now)

    expect(quests[0].lastCompletedDate).toBe('2026-09-04')
    expect(quests[1].lastCompletedDate).toBe('2026-09-02')
  })

  it('does not change a save that is already current', () => {
    const game = createNewGame(now)

    expect(migrateSave(game, now)).toEqual(game)
  })

  it('survives damaged values', () => {
    const game = migrateSave(
      {
        quests: [null, 7, { title: {}, xp: 'abc' }],
        history: 'nope',
        level: -2,
        gold: Infinity,
      },
      now
    )

    expect(game).toMatchObject({ level: 1, gold: 0, history: [] })
    expect(game.quests).toHaveLength(1)
    expect(game.quests[0]).toMatchObject({ title: 'Quest', xp: 0 })
  })
})


describe('browser storage', () => {
  let store

  beforeEach(() => {
    store = {}

    vi.stubGlobal('localStorage', {
      getItem: (key) => store[key] ?? null,
      setItem: (key, value) => {
        store[key] = value
      },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('returns what was saved', () => {
    const game = createNewGame(now)

    saveGame(game)

    expect(loadGame()).toEqual(game)
  })

  it('keeps a copy of an old save before upgrading', () => {
    store.habitquest_save = JSON.stringify(oldSave)
    loadGame()

    expect(store.habitquest_save_before_v3).toBe(
      JSON.stringify(oldSave)
    )
  })

  it('keeps a copy of a save it cannot read', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    store.habitquest_save = '{broken'

    expect(loadGame()).toBeNull()
    expect(store.habitquest_save_unreadable).toBe('{broken')
  })
})


describe('backup', () => {
  it('restores an exported game', () => {
    const game = createNewGame(now)

    expect(readBackup(createBackup(game, now), now)).toEqual(game)
  })

  it('rejects other files', () => {
    expect(() => readBackup('hello')).toThrow('not valid JSON')
    expect(() => readBackup('{"a":1}')).toThrow('not a HabitQuest')
    expect(() => readBackup('null')).toThrow('not a HabitQuest')
  })
})
