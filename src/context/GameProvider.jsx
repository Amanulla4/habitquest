import {
  useEffect,
  useMemo,
  useReducer,
} from 'react'

import { GameContext } from './GameContext'
import { gameReducer } from './gameReducer'

import {
  createNewGame,
  prepareGameForToday,
} from '../utils/game'

import {
  clearSafetyCopies,
  loadGame,
  saveGame,
  subscribeToSaves,
} from '../utils/storage'


const DAY_CHECK_INTERVAL = 30000


function createInitialState() {
  const savedGame = loadGame()

  return {
    game: savedGame
      ? prepareGameForToday(savedGame)
      : createNewGame(),
    notices: [],
    nextNoticeId: 1,
  }
}


function GameProvider({ children }) {
  const [state, dispatch] = useReducer(
    gameReducer,
    null,
    createInitialState
  )


  /*
  AUTO SAVE
  */

  useEffect(() => {
    saveGame(state.game)
  }, [state.game])


  /*
  DAILY RESET WHILE THE APP STAYS OPEN
  */

  useEffect(() => {
    const checkDay = () =>
      dispatch({ type: 'check-day', now: new Date() })

    const timer = setInterval(checkDay, DAY_CHECK_INTERVAL)

    document.addEventListener('visibilitychange', checkDay)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', checkDay)
    }
  }, [])


  /*
  KEEP OPEN TABS IN SYNC
  */

  useEffect(
    () =>
      subscribeToSaves(() => {
        const game = loadGame()

        if (game) {
          dispatch({
            type: 'replace-game',
            game,
            now: new Date(),
          })
        }
      }),
    []
  )


  const actions = useMemo(() => {
    const send = (type, payload) =>
      dispatch({ type, now: new Date(), ...payload })

    return {
      completeQuest: (questId) =>
        send('complete-quest', { questId }),
      undoQuest: () => send('undo-quest'),
      createQuest: (quest) => send('create-quest', { quest }),
      updateQuest: (quest) => send('update-quest', { quest }),
      deleteQuest: (questId) =>
        send('delete-quest', { questId }),
      createCampaign: (campaign) =>
        send('create-campaign', { campaign }),
      updateCampaign: (campaign) =>
        send('update-campaign', { campaign }),
      deleteCampaign: (campaignId) =>
        send('delete-campaign', { campaignId }),
      renamePlayer: (playerName) =>
        send('rename-player', { playerName }),
      replaceGame: (game) => send('replace-game', { game }),
      resetGame: () => {
        const game = createNewGame()

        clearSafetyCopies()
        send('replace-game', { game })

        return game
      },
      dismissNotice: (noticeId) =>
        send('dismiss-notice', { noticeId }),
    }
  }, [])


  const value = useMemo(
    () => ({
      game: state.game,
      notices: state.notices,
      ...actions,
    }),
    [state.game, state.notices, actions]
  )


  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  )
}


export default GameProvider
