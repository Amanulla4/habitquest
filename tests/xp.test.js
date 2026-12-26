import { describe, expect, it } from 'vitest'

import {
  addXp,
  calculateLevel,
  getLevelTitle,
  getXpRequired,
} from '../src/utils/xp'


describe('xp', () => {
  it('asks for 50 more XP on every level', () => {
    expect([1, 2, 3].map(getXpRequired)).toEqual([100, 150, 200])
  })

  it('levels up exactly at the limit', () => {
    expect(addXp(90, 1, 9)).toMatchObject({ level: 1, xp: 99 })

    expect(addXp(90, 1, 10)).toMatchObject({
      level: 2,
      xp: 0,
      leveledUp: true,
    })
  })

  it('can pass several levels at once', () => {
    expect(calculateLevel(260)).toMatchObject({ level: 3, xp: 10 })
  })

  it('gives a title for every level', () => {
    expect(getLevelTitle(1)).toBe('Novice')
    expect(getLevelTitle(4)).toBe('Apprentice')
    expect(getLevelTitle(99)).toBe('Legendary')
  })
})
