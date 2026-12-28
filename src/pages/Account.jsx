import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import './Quests.css'
import './Settings.css'
import './Account.css'

import ConfirmDialog from '../components/common/ConfirmDialog'
import ReminderCard from '../components/account/ReminderCard'
import SignIn from '../components/account/SignIn'

import { useCloud } from '../context/CloudContext'
import { useT } from '../context/GameContext'


const STATUS_TEXT = {
  syncing: '🔄 Syncing...',
  synced: '✅ Your progress is saved in your account.',
  offline: '📴 Offline. Changes are sent when you are back online.',
  error: '⚠️ Could not sync. Your progress is safe on this device.',
  choose: '🔄 Waiting for your choice.',
}


function Account() {
  const t = useT()
  const { user, status, sync, signOut, deleteAccount } = useCloud()

  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState(null)
  const close = useCallback(() => setIsDeleting(false), [])


  const handleDelete = async () => {
    close()
    setError(null)

    try {
      await deleteAccount()
    } catch (problem) {
      console.error('Failed to delete the account:', problem)
      setError('The account was not deleted. Please try again.')
    }
  }


  return (
    <div className="settings-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">{t('ONLINE')}</p>
          <h1>{t('Account')}</h1>
          <p className="page-subtitle">
            {t('Optional. HabitQuest also works without an account.')}
          </p>
        </div>
      </div>

      {status === 'loading' && (
        <section className="settings-card">
          <p>{t('Loading...')}</p>
        </section>
      )}

      {!user && status !== 'loading' && <SignIn />}

      {user && (
        <>
          <section className="settings-card">
            <h2>{user.email}</h2>

            <p role="status">{t(STATUS_TEXT[status] ?? '')}</p>

            <div className="settings-actions">
              <Link to="/friends" className="secondary-button">
                {t('👥 Friends')}
              </Link>

              <button
                type="button"
                className="secondary-button"
                disabled={status === 'syncing'}
                onClick={sync}
              >
                {t('Sync now')}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={signOut}
              >
                {t('Sign out')}
              </button>
            </div>
          </section>

          <ReminderCard />

          <section className="settings-card danger">
            <h2>{t('Delete my account')}</h2>

            <p>
              {t('Removes your email, saved progress, friends and reminders from the server. The game on this device stays.')}
            </p>

            <div className="settings-actions">
              <button
                type="button"
                className="danger-button"
                onClick={() => setIsDeleting(true)}
              >
                {t('Delete my account')}
              </button>
            </div>

            {error && (
              <p className="settings-message error" role="alert">
                {t(error)}
              </p>
            )}
          </section>

          <Link to="/privacy" className="text-link">
            {t('Privacy')}
          </Link>
        </>
      )}

      {isDeleting && (
        <ConfirmDialog
          title={t('Delete your account?')}
          message={t('This cannot be undone. Other devices keep their own copy of the game.')}
          confirmLabel={t('Delete')}
          onConfirm={handleDelete}
          onCancel={close}
        />
      )}

    </div>
  )
}


export default Account
