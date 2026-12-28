import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { CloudContext } from './CloudContext'
import { useGame } from './GameContext'
import { getClient, mayHaveSession } from '../cloud/client'
import { turnOffDevice } from '../cloud/push'

import {
  chooseAccountGame,
  chooseDeviceGame,
  clearMeta,
  syncGame,
} from '../cloud/sync'


const PUSH_DELAY = 2500


/*
=========================================
ACCOUNT

The game always works from this device.
With an account it is also copied to the
server, a moment after each change, and
newer progress is fetched when the app
opens or comes back to the front.

status: loading, out, syncing, synced,
offline, error or choose
=========================================
*/

function CloudProvider({ children }) {
  const { game, replaceGame } = useGame()

  const [user, setUser] = useState(null)
  const [choice, setChoice] = useState(null)

  const [status, setStatus] = useState(() =>
    mayHaveSession() ? 'loading' : 'out'
  )

  const gameRef = useRef(game)
  const userRef = useRef(null)
  const isRunning = useRef(false)
  const runAgain = useRef(false)

  useEffect(() => {
    gameRef.current = game
  }, [game])


  const setGame = useCallback(
    (next) => {
      gameRef.current = next
      replaceGame(next)
    },
    [replaceGame]
  )


  const sync = useCallback(async () => {
    if (!userRef.current) {
      return
    }

    if (isRunning.current) {
      runAgain.current = true
      return
    }

    isRunning.current = true

    do {
      const userId = userRef.current

      /* Signing out in the middle must not bring a game in. */
      const isCurrent = () => userRef.current === userId

      runAgain.current = false
      setStatus('syncing')

      try {
        const { choice: open = null } = await syncGame({
          client: await getClient(),
          userId,
          isCurrent,
          getGame: () => gameRef.current,
          setGame,
        })

        if (isCurrent()) {
          setChoice(open)
          setStatus(open ? 'choose' : 'synced')
        }
      } catch (error) {
        console.error('Failed to sync:', error)

        if (isCurrent()) {
          setStatus(navigator.onLine ? 'error' : 'offline')
        }
      }
    } while (runAgain.current && userRef.current)

    isRunning.current = false
  }, [setGame])


  /*
  SESSION
  */

  const changeUser = useCallback(
    (next) => {
      if ((next?.id ?? null) === userRef.current) {
        return
      }

      userRef.current = next?.id ?? null
      setUser(next)
      setChoice(null)

      if (next) {
        sync()
      } else {
        setStatus('out')
      }
    },
    [sync]
  )

  const isListening = useRef(false)

  const connect = useCallback(async () => {
    const client = await getClient()

    if (!isListening.current) {
      isListening.current = true

      client.auth.onAuthStateChange((event, session) => {
        /* Supabase must finish this event before it is used again. */
        setTimeout(() => changeUser(session?.user ?? null), 0)

        if (event === 'INITIAL_SESSION' && !session) {
          setStatus('out')
        }
      })
    }

    return client
  }, [changeUser])

  useEffect(() => {
    if (mayHaveSession()) {
      connect().catch(() => setStatus('offline'))
    }
  }, [connect])


  /*
  WHEN TO SYNC
  */

  useEffect(() => {
    if (!user) {
      return undefined
    }

    const timer = setTimeout(sync, PUSH_DELAY)

    return () => clearTimeout(timer)
  }, [game, user, sync])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        sync()
      }
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', sync)

    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', sync)
    }
  }, [sync])


  const actions = useMemo(() => {
    const check = ({ data, error }) => {
      if (error) {
        throw error
      }

      return data
    }

    /* The game stays on this device. */

    const leave = () => {
      clearMeta()
      changeUser(null)
    }

    return {
      sync,

      signInWithEmail: async (email) => {
        const client = await connect()

        check(
          await client.auth.signInWithOtp({
            email,
            options: {
              emailRedirectTo: window.location.origin + '/account',
            },
          })
        )
      },

      signInWithGoogle: async () => {
        const client = await connect()

        check(
          await client.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: window.location.origin + '/account',
            },
          })
        )
      },

      signOut: async () => {
        const client = await getClient()

        await turnOffDevice(client).catch(() => {})
        await client.auth.signOut({ scope: 'local' })
        leave()
      },

      deleteAccount: async () => {
        const client = await getClient()

        await turnOffDevice(client).catch(() => {})
        check(await client.rpc('delete_account'))
        await client.auth.signOut({ scope: 'local' })
        leave()
      },

      call: async (name, values) =>
        check(await (await getClient()).rpc(name, values)),

      readOwn: async (table) =>
        check(
          await (await getClient())
            .from(table).select('*').maybeSingle()
        ),
    }
  }, [connect, changeUser, sync])


  const answerChoice = useCallback(
    (keep) => {
      if (keep === 'account') {
        chooseAccountGame(user.id, choice, gameRef.current, setGame)
      } else {
        chooseDeviceGame(user.id, choice)
      }

      setChoice(null)
      sync()
    },
    [user, choice, setGame, sync]
  )


  const value = useMemo(
    () => ({ user, status, choice, answerChoice, ...actions }),
    [user, status, choice, answerChoice, actions]
  )


  return (
    <CloudContext.Provider value={value}>
      {children}
    </CloudContext.Provider>
  )
}


export default CloudProvider
