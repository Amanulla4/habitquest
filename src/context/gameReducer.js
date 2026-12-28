import {
  addProgress,
  completeQuest,
  createCampaign,
  createQuest,
  deleteCampaign,
  deleteQuest,
  finishTimers,
  openChest,
  prepareGameForToday,
  tapQuest,
  updateCampaign,
  updateQuest,
} from '../utils/game'

import {
  buyFreeze,
  buyReward,
  chooseItem,
} from '../utils/shop'


/*
=========================================
APPLY ONE ACTION TO THE GAME

Every action carries the time it
happened, which keeps this pure.
=========================================
*/

function applyAction(game, action) {
  switch (action.type) {
    case 'complete-quest':
      return completeQuest(game, action.questId, action.now)

    case 'tap-quest':
      return tapQuest(game, action.questId, action.now)

    case 'add-progress':
      return addProgress(
        game, action.questId, action.amount, action.now
      )

    case 'open-chest':
      return openChest(game, action.roll, action.now)

    case 'save-reward': {
      const { reward } = action
      const exists = game.rewards.some(
        (item) => item.id === reward.id
      )

      return {
        game: {
          ...game,
          rewards: exists
            ? game.rewards.map((item) =>
                item.id === reward.id
                  ? { ...item, ...reward }
                  : item
              )
            : [...game.rewards, { ...reward, timesBought: 0 }],
        },
      }
    }

    case 'delete-reward':
      return {
        game: {
          ...game,
          rewards: game.rewards.filter(
            (item) => item.id !== action.rewardId
          ),
        },
      }

    case 'buy-reward':
      return { game: buyReward(game, action.rewardId) }

    case 'buy-freeze':
      return { game: buyFreeze(game) }

    case 'choose-item':
      return { game: chooseItem(game, action.kind, action.id) }

    case 'set-language':
      return { game: { ...game, language: action.language } }

    case 'create-quest':
      return { game: createQuest(game, action.quest) }

    case 'update-quest':
      return {
        game: updateQuest(game, action.quest, action.now),
      }

    case 'delete-quest':
      return { game: deleteQuest(game, action.questId) }

    case 'rename-player':
      return {
        game: action.playerName
          ? { ...game, playerName: action.playerName }
          : game,
      }

    case 'create-campaign':
      return createCampaign(game, action.campaign, action.now)

    case 'update-campaign':
      return updateCampaign(game, action.campaign, action.now)

    case 'delete-campaign':
      return { game: deleteCampaign(game, action.campaignId) }

    default:
      return { game }
  }
}


/*
=========================================
UNDO

The notice of the last finished quest or
purchase carries the game from before it. Any later
change to the game removes that notice, so
undo can never throw away newer progress.
=========================================
*/

const withoutUndo = (notices) =>
  notices.filter((notice) => !notice.undoGame)


function undoLast(state, action) {
  const last = state.notices.find((notice) => notice.undoGame)

  if (!last) {
    return state
  }

  return {
    ...state,
    game: prepareGameForToday(last.undoGame, action.now),

    /* Its streak, level and achievement messages go too. */
    notices: state.notices.filter(
      (notice) => notice.id < last.id
    ),
  }
}


/*
What an undo message says, or null when the
action cannot be undone.
*/

function getUndoText(action, before, after) {
  if (after === before) {
    return null
  }

  if (action.questId !== undefined) {
    const findQuest = (game) =>
      game.quests.find((quest) => quest.id === action.questId)

    return findQuest(after)?.completed && !findQuest(before).completed
      ? { text: '✅ {title}', vars: { title: findQuest(after).title } }
      : null
  }

  const spent = before.gold - after.gold

  if (action.type === 'buy-reward') {
    const reward = before.rewards.find(
      (item) => item.id === action.rewardId
    )

    return {
      text: '{icon} Enjoy it! -{n} 🪙',
      vars: { icon: reward.icon, n: spent },
    }
  }

  return spent > 0
    ? { text: '🛍️ Bought! -{n} 🪙', vars: { n: spent } }
    : null
}


/*
Tells the player when a freeze saved the
streak while they were away.
*/

export function getFreezeNotices(before, after) {
  const used = after.frozenDays.length - before.frozenDays.length

  return used > 0
    ? [{
        type: 'freeze',
        text: '❄️ A streak freeze saved your {n} day streak!',
        vars: { n: after.currentStreak },
      }]
    : []
}


export function gameReducer(state, action) {
  if (action.type === 'undo') {
    return undoLast(state, action)
  }

  if (action.type === 'dismiss-notice') {
    return {
      ...state,
      notices: state.notices.filter(
        (notice) => notice.id !== action.noticeId
      ),
    }
  }

  if (action.type === 'replace-game') {
    return {
      ...state,
      notices: withoutUndo(state.notices),
      game: prepareGameForToday(action.game, action.now),
    }
  }

  /*
  The day is checked before every action,
  so a tap just after midnight counts for
  the new day.
  */

  const prepared = prepareGameForToday(state.game, action.now)
  const timers = finishTimers(prepared, action.now)
  const today = timers.game
  const result = applyAction(today, action)

  const notices = [
    ...getFreezeNotices(state.game, prepared),
    ...timers.notices,
  ]

  const undo = getUndoText(action, today, result.game)

  if (undo) {
    notices.push({ type: 'undo', ...undo, undoGame: today })
  }

  notices.push(...(result.notices ?? []))

  if (result.game === state.game && notices.length === 0) {
    return state
  }

  return {
    game: result.game,
    notices: [
      ...(result.game === state.game
        ? state.notices
        : withoutUndo(state.notices)),
      ...notices.map((notice, index) => ({
        ...notice,
        id: state.nextNoticeId + index,
      })),
    ],
    nextNoticeId: state.nextNoticeId + notices.length,
  }
}
