import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mergeGames } from '../src/cloud/merge'

import {
  chooseAccountGame,
  chooseDeviceGame,
  syncGame,
} from '../src/cloud/sync'

import {
  completeQuest,
  createNewGame,
  createQuest,
  deleteQuest,
  tapQuest,
} from '../src/utils/game'


const now = new Date(2026, 11, 28, 10)
const base = createNewGame(now)
const finish = (game, id) => completeQuest(game, id, now).game

const getTotalXp = ({ xp, level }) =>
  xp + 100 * (level - 1) + 25 * (level - 1) * (level - 2)


describe('merging two devices', () => {
  it('takes the only side that changed', () => {
    const played = finish(base, 2)

    expect(mergeGames(base, base, played)).toBe(played)
    expect(mergeGames(base, played, base)).toBe(played)
  })

  it('adds up different quests', () => {
    /* Both start after the first quest, so no achievement is shared. */
    const start = finish(base, 3)
    const phone = finish(start, 2)
    const laptop = finish(start, 1)
    const merged = mergeGames(start, phone, laptop)
    const both = finish(phone, 1)

    expect(merged.gold).toBe(both.gold)
    expect(getTotalXp(merged)).toBe(getTotalXp(both))
    expect(merged.history).toHaveLength(3)
    expect(merged.boss.damage).toBe(both.boss.damage)
    expect(merged.currentStreak).toBe(1)
    expect(
      merged.quests.filter((quest) => quest.completed)
    ).toHaveLength(3)
  })

  it('pays the same quest once', () => {
    const start = finish(base, 3)
    const once = finish(start, 2)
    const later = completeQuest(
      start, 2, new Date(2026, 11, 28, 11)
    ).game
    const merged = mergeGames(start, once, later)

    expect(merged.gold).toBe(once.gold)
    expect(getTotalXp(merged)).toBe(getTotalXp(once))
    expect(merged.history).toHaveLength(2)
  })

  it('keeps new quests of both and lets deleted ones go', () => {
    const quest = (id) => ({ id, title: 'Quest ' + id, frequency: 'Daily' })
    const merged = mergeGames(
      base,
      deleteQuest(createQuest(base, quest('a')), 4),
      createQuest(base, quest('b'))
    )

    expect(merged.quests.map(({ id }) => id).sort()).toEqual(
      [1, 2, 3, 'a', 'b'].sort()
    )
  })

  it('keeps the further count', () => {
    const tap = (game) => tapQuest(game, 4, now).game
    const merged = mergeGames(base, tap(tap(tap(base))), tap(base))

    expect(merged.quests[3].progress).toBe(3)
  })
})


/* A server that behaves like push_save, and a device with its own storage. */

function createServer() {
  const server = { row: null }

  server.client = {
    from: () => ({
      select: () => ({
        maybeSingle: async () => ({
          data: server.row && structuredClone(server.row),
        }),
      }),
    }),
    rpc: async (_, { p_game, p_revision }) => {
      if ((server.row?.revision ?? 0) !== p_revision) {
        return { data: { saved: false } }
      }

      server.row = {
        game: structuredClone(p_game), revision: p_revision + 1,
      }

      return { data: { saved: true, revision: p_revision + 1 } }
    },
  }

  return server
}


describe('syncing with the server', () => {
  let store

  beforeEach(() => {
    store = {}
    vi.stubGlobal('localStorage', {
      getItem: (key) => store[key] ?? null,
      setItem: (key, value) => {
        store[key] = value
      },
      removeItem: (key) => {
        delete store[key]
      },
    })
  })

  afterEach(() => vi.unstubAllGlobals())

  const createDevice = (server, game) => {
    const device = { game, store: {} }

    device.setGame = (next) => {
      device.game = next
    }

    device.sync = async () => {
      store = device.store

      return syncGame({
        client: server.client,
        userId: 'me',
        isCurrent: () => true,
        getGame: () => device.game,
        setGame: device.setGame,
      })
    }

    return device
  }

  it('brings two devices to the same game', async () => {
    const server = createServer()
    const phone = createDevice(server, finish(base, 3))
    const laptop = createDevice(server, createNewGame(now))

    await phone.sync()
    await laptop.sync()
    expect(laptop.game).toEqual(phone.game)

    phone.game = finish(phone.game, 1)
    laptop.game = finish(laptop.game, 2)
    await phone.sync()
    await laptop.sync()
    await phone.sync()

    expect(phone.game).toEqual(laptop.game)
    expect(phone.game.history).toHaveLength(3)
    expect(server.row.game).toEqual(phone.game)

    const { revision } = server.row

    await phone.sync()
    await laptop.sync()
    expect(server.row.revision).toBe(revision)
  })

  it('asks before replacing progress of a new device', async () => {
    const server = createServer()
    const phone = createDevice(server, finish(base, 3))
    const laptop = createDevice(server, finish(base, 1))

    await phone.sync()

    const { choice } = await laptop.sync()

    expect(choice.game).toEqual(phone.game)
    expect(server.row.game).toEqual(phone.game)

    const mine = laptop.game

    chooseDeviceGame('me', choice)
    await laptop.sync()
    expect(server.row.game).toEqual(mine)

    /* The other answer, on a third device. */
    const tablet = createDevice(server, finish(base, 2))
    const asked = await tablet.sync()

    chooseAccountGame('me', asked.choice, tablet.game, tablet.setGame)
    expect(tablet.game).toEqual(mine)
    expect(tablet.store.habitquest_save_replaced).toBeTruthy()
  })
})
