import { isSame, mergeGames } from './merge'
import { migrateSave } from '../utils/storage'


const META_KEY = 'habitquest_sync'
const REPLACED_KEY = 'habitquest_save_replaced'
const MAX_ROUNDS = 5


/*
=========================================
SYNC STATE

{ userId, revision, base }: the newest
revision this device has seen, and the
game that belongs to it.
=========================================
*/

function readMeta(userId) {
  try {
    const meta = JSON.parse(localStorage.getItem(META_KEY))

    return meta?.userId === userId ? meta : null
  } catch {
    return null
  }
}


function writeMeta(meta) {
  localStorage.setItem(META_KEY, JSON.stringify(meta))
}


export function clearMeta() {
  localStorage.removeItem(META_KEY)
}


/* A new game nobody has played yet can be replaced without asking. */

function isUntouched(game) {
  return (
    game.history.length === 0 &&
    game.campaigns.length === 0 &&
    game.quests.every(
      (quest) => typeof quest.id === 'number' && quest.id <= 4
    )
  )
}


async function run(request) {
  const { data, error } = await request

  if (error) {
    throw error
  }

  return data
}


const fetchSave = (client, columns) =>
  run(client.from('saves').select(columns).maybeSingle())


async function push({ client, userId, isCurrent }, game, revision) {
  const result = await run(
    client.rpc('push_save', { p_game: game, p_revision: revision })
  )

  if (result.saved && isCurrent()) {
    writeMeta({ userId, revision: result.revision, base: game })
  }

  return result.saved
}


/*
=========================================
SYNC ONCE

getGame reads the game on this device and
setGame replaces it. Returns { choice }
when this device and the account both have
their own progress, so the player decides.
=========================================
*/

export async function syncGame({
  client, userId, isCurrent, getGame, setGame,
}) {
  const player = { client, userId, isCurrent }

  for (let round = 0; round < MAX_ROUNDS && isCurrent(); round++) {
    const meta = readMeta(userId)
    const local = getGame()

    if (!meta) {
      const save = await fetchSave(client, 'game, revision')

      if (!isCurrent()) {
        return {}
      }

      if (!save) {
        if (await push(player, local, 0)) {
          return {}
        }

        continue
      }

      const remote = migrateSave(save.game)

      if (!isUntouched(getGame())) {
        return { choice: { game: remote, revision: save.revision } }
      }

      keepRemote(userId, { game: remote, revision: save.revision }, setGame)
      continue
    }

    const newest = await fetchSave(client, 'revision')
    const revision = newest?.revision ?? 0

    if (revision !== meta.revision && newest) {
      const save = await fetchSave(client, 'game, revision')

      if (save && isCurrent()) {
        const remote = migrateSave(save.game)
        const merged = mergeGames(meta.base, getGame(), remote)

        writeMeta({ userId, revision: save.revision, base: remote })
        setGame(merged)
      }

      continue
    }

    if (newest && isSame(getGame(), meta.base)) {
      return {}
    }

    if (await push(player, getGame(), revision)) {
      if (isSame(getGame(), readMeta(userId)?.base)) {
        return {}
      }
    }
  }

  return {}
}


/*
=========================================
ANSWER TO THE CHOICE

The game that is not kept stays in this
browser as a safety copy.
=========================================
*/

function storeReplaced(game) {
  try {
    localStorage.setItem(REPLACED_KEY, JSON.stringify(game))
  } catch (error) {
    console.error('Failed to keep a safety copy:', error)
  }
}


function keepRemote(userId, { game, revision }, setGame) {
  writeMeta({ userId, revision, base: game })
  setGame(game)
}


export function chooseAccountGame(userId, choice, localGame, setGame) {
  storeReplaced(localGame)
  keepRemote(userId, choice, setGame)
}


/* An empty base would add both games up, so the account's game is the base. */

export function chooseDeviceGame(userId, choice) {
  storeReplaced(choice.game)
  writeMeta({ userId, revision: choice.revision, base: choice.game })
}
