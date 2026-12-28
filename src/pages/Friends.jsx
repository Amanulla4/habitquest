import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import './Quests.css'
import './Settings.css'
import './Account.css'

import ConfirmDialog from '../components/common/ConfirmDialog'
import { useCloud } from '../context/CloudContext'
import { useT } from '../context/GameContext'
import { getAvatarIcon } from '../utils/shop'


const ADD_RESULT = {
  added: { type: 'success', text: 'Friend added!' },
  'not-found': {
    type: 'error',
    text: 'No player has this code. Check it and try again.',
  },
  'own-code': { type: 'error', text: 'This is your own code.' },
  'no-profile': {
    type: 'error',
    text: 'Your progress is not synced yet. Try again in a moment.',
  },
  full: { type: 'error', text: 'The friend list is full (100).' },
}

const FAILED = {
  type: 'error',
  text: 'That did not work. Check your internet and try again.',
}

const formatCode = (code) => code.slice(0, 5) + '-' + code.slice(5)

const MEDALS = ['🥇', '🥈', '🥉']


function Friends() {
  const t = useT()
  const { user, status, call, readOwn } = useCloud()

  const [params, setParams] = useSearchParams()
  const invite = params.get('code') ?? ''

  const [profile, setProfile] = useState(null)
  const [players, setPlayers] = useState([])
  const [code, setCode] = useState(invite)
  const [message, setMessage] = useState(null)
  const [removing, setRemoving] = useState(null)

  const close = useCallback(() => setRemoving(null), [])
  const userId = user?.id


  const load = useCallback(
    () =>
      Promise.all([
        readOwn('profiles'),
        call('get_leaderboard'),
      ]).then(([mine, list]) => {
        setProfile(mine)
        setPlayers(list)
      }),
    [call, readOwn]
  )

  /* Loads again after each sync, so the own score is up to date. */

  useEffect(() => {
    if (!userId || status !== 'synced') {
      return
    }

    load().catch(() => setMessage(FAILED))
  }, [userId, status, load])


  const handleAdd = async (event) => {
    event.preventDefault()
    setMessage(null)

    try {
      const result = await call('add_friend', { p_code: code })

      setMessage(ADD_RESULT[result])

      if (result === 'added') {
        setCode('')
        setParams({}, { replace: true })
        await load()
      }
    } catch {
      setMessage(FAILED)
    }
  }


  const handleRemove = async () => {
    close()

    try {
      await call('remove_friend', { p_friend: removing.id })
      await load()
    } catch {
      setMessage(FAILED)
    }
  }


  const handleInvite = async () => {
    const url =
      window.location.origin + '/friends?code=' + profile.friend_code

    try {
      if (navigator.share) {
        await navigator.share({
          text: t('Join me on HabitQuest! My friend code: {code}', {
            code: formatCode(profile.friend_code),
          }),
          url,
        })
      } else {
        await navigator.clipboard.writeText(url)
        setMessage({ type: 'success', text: 'Invite link copied.' })
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setMessage(FAILED)
      }
    }
  }


  return (
    <div className="settings-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">{t('THIS WEEK')}</p>
          <h1>{t('Friends')}</h1>
          <p className="page-subtitle">
            {t('Most XP from quests by Sunday night wins.')}
          </p>
        </div>
      </div>


      {!user && status !== 'loading' && (
        <section className="settings-card">
          <h2>{t('Play with friends')}</h2>
          <p>
            {t(
              invite
                ? 'You have an invite! Sign in, then open the invite link again to add your friend.'
                : 'Sign in to get your friend code and see the weekly ranking.'
            )}
          </p>
          <div className="settings-actions">
            <Link to="/account" className="primary-button">
              {t('Sign in')}
            </Link>
          </div>
        </section>
      )}


      {user && (
        <>
          <ol className="leaderboard">
            {players.map((player, index) => (
              <li
                key={player.id}
                className={player.is_me ? 'me' : undefined}
              >
                <b>{MEDALS[index] ?? index + 1}</b>
                <span className="leader-avatar">
                  {getAvatarIcon(player)}
                </span>

                <div>
                  <strong>
                    {player.name}
                    {player.is_me && ' (' + t('you') + ')'}
                  </strong>
                  <small>
                    {t('Level {n}', { n: player.level })} · 🔥{' '}
                    {player.streak}
                  </small>
                </div>

                <em>{player.weekly_xp} XP</em>

                {!player.is_me && (
                  <button
                    type="button"
                    className="quest-delete"
                    onClick={() => setRemoving(player)}
                    aria-label={t('Remove {name}', {
                      name: player.name,
                    })}
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ol>


          <section className="settings-card">
            <h2>{t('Add a friend')}</h2>

            <form className="settings-name" onSubmit={handleAdd}>
              <input
                type="text"
                aria-label={t('Friend code')}
                placeholder={t('Friend code')}
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={20}
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />

              <button
                type="submit"
                className="primary-button"
                disabled={!code.trim()}
              >
                {t('Add')}
              </button>
            </form>

            {message && (
              <p
                className={'settings-message ' + message.type}
                role={message.type === 'error' ? 'alert' : 'status'}
              >
                {t(message.text)}
              </p>
            )}
          </section>


          {profile && (
            <section className="settings-card">
              <h2>{t('Your friend code')}</h2>

              <p className="friend-code">
                {formatCode(profile.friend_code)}
              </p>

              <p>
                {t('Anyone with this code can add you and see your name, level, streak and weekly XP. They never see your quests.')}
              </p>

              <div className="settings-actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={handleInvite}
                >
                  {t('📤 Invite a friend')}
                </button>
              </div>
            </section>
          )}
        </>
      )}


      {removing && (
        <ConfirmDialog
          icon="👋"
          title={t('Remove {name}?', { name: removing.name })}
          message={t('You will no longer see each other in the ranking.')}
          confirmLabel={t('Remove')}
          onConfirm={handleRemove}
          onCancel={close}
        />
      )}

    </div>
  )
}


export default Friends
