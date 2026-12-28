import { describe, expect, it } from 'vitest'

import { createNewGame } from '../src/utils/game'

import {
  getStreakBonus,
  settleMissedDays,
  updateStreak,
} from '../src/utils/streak'


const now = new Date(2026, 0, 1, 9)


describe('streak', () => {
  it('starts at 1', () => {
    expect(updateStreak(0, null, now)).toEqual({
      currentStreak: 1,
      lastCompletionDate: '2026-01-01',
    })
  })

  it('grows after yesterday, also across a new year', () => {
    expect(
      updateStreak(4, '2025-12-31', now).currentStreak
    ).toBe(5)
  })

  it('counts a day only once', () => {
    expect(
      updateStreak(4, '2026-01-01', now).currentStreak
    ).toBe(4)
  })

  it('starts again after a missed day', () => {
    expect(
      updateStreak(4, '2025-12-30', now).currentStreak
    ).toBe(1)
  })

  it('ends the streak after a missed day', () => {
    const settle = (lastCompletionDate) =>
      settleMissedDays(
        { ...createNewGame(now), currentStreak: 4, lastCompletionDate },
        now
      ).currentStreak

    expect(settle('2025-12-31')).toBe(4)
    expect(settle('2025-12-30')).toBe(0)
  })

  it('raises the bonus with the streak', () => {
    expect([1, 3, 7, 14, 30].map(getStreakBonus)).toEqual([
      1, 1.1, 1.25, 1.35, 1.5,
    ])
  })
})
