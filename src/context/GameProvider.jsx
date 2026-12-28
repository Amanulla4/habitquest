import {
  useEffect,
  useMemo,
  useReducer,
} from 'react'

import { GameContext } from './GameContext'
import { gameReducer, getFreezeNotices } from './gameReducer'
import { translate } from '../i18n/translate'

import {
  createNewGame,
  prepareGameForToday,
} from '../utils/game'

import { getTimerFinish } from '../utils/quests'

import {
  clearSafetyCopies,
  loadGame,
  saveGame,
  subscribeToSaves,
} from '../utils/storage'


const DAY_CHECK_INTERVAL = 30000


function createInitialState() {
  const savedGame = loadGame()

  if (!savedGame) {
    return { game: createNewGame(), notices: [], nextNoticeId: 1 }
  }

  const game = prepareGameForToday(savedGame)

  return {
    game,
    notices: getFreezeNotices(savedGame, game).map((notice) => ({
      ...notice,
      id: 0,
    })),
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
  RUNNING TIMER: finish it on time. The day check does the work,
  and also catches timers that ended while the app was closed.
  */

  const { quests } = state.game

  useEffect(() => {
    const finishTimes = quests
      .filter((quest) => quest.timerStartedAt)
      .map((quest) => getTimerFinish(quest).getTime())

    if (finishTimes.length === 0) {
      return undefined
    }

    const timer = setTimeout(
      () => dispatch({ type: 'check-day', now: new Date() }),
      Math.max(0, Math.min(...finishTimes) - Date.now()) + 50
    )

    return () => clearTimeout(timer)
  }, [quests])


  /*
  LANGUAGE AND THEME
  */

  const { language, theme } = state.game

  const t = useMemo(
    () => (text, vars) => translate(language, text, vars),
    [language]
  )

  useEffect(() => {
    document.documentElement.lang =
      language === 'hinglish' ? 'hi-Latn' : language
    document.documentElement.dataset.theme = theme
  }, [language, theme])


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
      tapQuest: (questId) => send('tap-quest', { questId }),
      addProgress: (questId, amount) =>
        send('add-progress', { questId, amount }),
      undo: () => send('undo'),
      openChest: () => send('open-chest', { roll: Math.random() }),
      saveReward: (reward) => send('save-reward', { reward }),
      deleteReward: (rewardId) =>
        send('delete-reward', { rewardId }),
      buyReward: (rewardId) => send('buy-reward', { rewardId }),
      buyFreeze: () => send('buy-freeze'),
      chooseItem: (kind, id) => send('choose-item', { kind, id }),
      setLanguage: (language) =>
        send('set-language', { language }),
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
      resetGame: (language) => {
        const game = { ...createNewGame(), language }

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
      t,
      ...actions,
    }),
    [state.game, state.notices, t, actions]
  )


  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  )
}


export default GameProvider
