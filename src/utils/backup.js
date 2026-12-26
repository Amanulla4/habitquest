import { getDateKey } from './date'
import { migrateSave } from './storage'


const APP_ID = 'habitquest'


export function getBackupFileName(now = new Date()) {
  return 'habitquest-backup-' + getDateKey(now) + '.json'
}


export function createBackup(game, now = new Date()) {
  return JSON.stringify(
    {
      app: APP_ID,
      exportedAt: now.toISOString(),
      game,
    },
    null,
    2
  )
}


/*
=========================================
READ BACKUP

Accepts an exported file, or the raw save
itself. Throws an Error whose message can
be shown to the player.
=========================================
*/

export function readBackup(text, now = new Date()) {
  let data

  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }

  const game = data?.app === APP_ID ? data.game : data

  if (!game || !Array.isArray(game.quests)) {
    throw new Error('This file is not a HabitQuest backup.')
  }

  return migrateSave(game, now)
}
