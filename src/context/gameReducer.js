import {
  completeQuest,
  createCampaign,
  createQuest,
  deleteCampaign,
  deleteQuest,
  prepareGameForToday,
  updateCampaign,
  updateQuest,
} from '../utils/game'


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

The notice of the last completed quest
carries the game from before it. Any later
change to the game removes that notice, so
undo can never throw away newer progress.
=========================================
*/

const withoutUndo = (notices) =>
  notices.filter((notice) => !notice.undoGame)


function undoLastQuest(state, action) {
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


export function gameReducer(state, action) {
  if (action.type === 'undo-quest') {
    return undoLastQuest(state, action)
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

  const today = prepareGameForToday(state.game, action.now)
  const result = applyAction(today, action)
  const notices = [...(result.notices ?? [])]

  if (action.type === 'complete-quest' && result.game !== today) {
    const quest = today.quests.find(
      (item) => item.id === action.questId
    )

    notices.unshift({
      type: 'undo',
      text: '✅ ' + quest.title,
      undoGame: today,
    })
  }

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
