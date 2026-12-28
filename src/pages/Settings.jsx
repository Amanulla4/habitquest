import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import './Quests.css'
import './Settings.css'
import './Account.css'

import ConfirmDialog from '../components/common/ConfirmDialog'
import { useCloud } from '../context/CloudContext'
import { useGame } from '../context/GameContext'

import { LANGUAGES } from '../i18n/translate'

import {
  createBackup,
  getBackupFileName,
  readBackup,
} from '../utils/backup'


const MAX_FILE_SIZE = 10 * 1024 * 1024


function downloadFile(name, text) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'application/json' })
  )

  const link = document.createElement('a')

  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}


function Settings() {
  const {
    game,
    t,
    setLanguage,
    renamePlayer,
    replaceGame,
    resetGame,
  } = useGame()

  const { user } = useCloud()

  const fileInput = useRef(null)

  const [name, setName] = useState(game.playerName)
  const [message, setMessage] = useState(null)
  const [pendingImport, setPendingImport] = useState(null)
  const [isResetting, setIsResetting] = useState(false)

  const closeDialogs = useCallback(() => {
    setPendingImport(null)
    setIsResetting(false)
  }, [])

  const cleanName = name.trim()


  const handleRename = (event) => {
    event.preventDefault()
    renamePlayer(cleanName)
    setName(cleanName)
    setMessage({ type: 'success', text: 'Name saved.' })
  }


  const handleExport = () => {
    downloadFile(getBackupFileName(), createBackup(game))
    setMessage({
      type: 'success',
      text: 'Backup downloaded. Keep the file somewhere safe.',
    })
  }


  const handleFile = async (event) => {
    const file = event.target.files[0]

    /* Lets the same file be chosen again. */
    event.target.value = ''

    if (!file) {
      return
    }

    setMessage(null)

    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new Error('This file is too large to be a backup.')
      }

      setPendingImport(readBackup(await file.text()))
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    }
  }


  const handleImport = () => {
    replaceGame(pendingImport)
    setName(pendingImport.playerName)
    setMessage({ type: 'success', text: 'Backup restored.' })
    closeDialogs()
  }


  const handleReset = () => {
    setName(resetGame(game.language).playerName)
    setMessage({
      type: 'success',
      text: 'Everything was reset. A new adventure begins.',
    })
    closeDialogs()
  }


  return (
    <div className="settings-page">

      <div className="page-header">
        <div>
          <p className="eyebrow">{t('YOUR GAME')}</p>

          <h1>{t('Settings')}</h1>

          <p className="page-subtitle">
            {t(
              user
                ? 'Your progress is saved here and in your account.'
                : 'Your progress is saved only in this browser.'
            )}
          </p>
        </div>
      </div>


      {message && (
        <p
          className={'settings-message ' + message.type}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {t(message.text)}
        </p>
      )}


      <section className="settings-card">
        <h2>{t('Account')}</h2>

        <p>
          {user?.email ??
            t('Sign in to sync your devices, get reminders and play with friends.')}
        </p>

        <div className="settings-actions">
          <Link to="/account" className="primary-button">
            {t(user ? 'Open account' : 'Sign in')}
          </Link>
        </div>
      </section>


      <section className="settings-card">
        <h2>{t('Language')}</h2>

        <div
          className="settings-actions"
          role="group"
          aria-label={t('Language')}
        >
          {LANGUAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                'secondary-button' +
                (game.language === item.id ? ' selected' : '')
              }
              aria-pressed={game.language === item.id}
              onClick={() => setLanguage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>


      <section className="settings-card">
        <h2>{t('Player name')}</h2>

        <form className="settings-name" onSubmit={handleRename}>
          <input
            type="text"
            aria-label={t('Player name')}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={24}
            autoComplete="off"
          />

          <button
            type="submit"
            className="primary-button"
            disabled={
              !cleanName || cleanName === game.playerName
            }
          >
            {t('Save')}
          </button>
        </form>
      </section>


      <section className="settings-card">
        <h2>{t('Backup')}</h2>

        <p>
          {t('Export a file to move your progress to another device, or to keep it safe if browser data is cleared.')}
        </p>

        <div className="settings-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={handleExport}
          >
            {t('⬇️ Export backup')}
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => fileInput.current.click()}
          >
            {t('⬆️ Import backup')}
          </button>

          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label={t('Backup file')}
            onChange={handleFile}
            hidden
          />
        </div>
      </section>


      <section className="settings-card danger">
        <h2>{t('Reset game')}</h2>

        <p>
          {t(
            user
              ? 'Deletes all quests, campaigns, history, XP and gold, also in your account.'
              : 'Deletes all quests, campaigns, history, XP and gold in this browser.'
          )}
        </p>

        <div className="settings-actions">
          <button
            type="button"
            className="danger-button"
            onClick={() => setIsResetting(true)}
          >
            {t('Reset everything')}
          </button>
        </div>
      </section>


      {pendingImport && (
        <ConfirmDialog
          icon="📦"
          title={t('Replace your current game?')}
          message={t(
            'The backup has {name} at Level {level} with {quests} quests and {gold} gold. Your current progress will be replaced.',
            {
              name: pendingImport.playerName,
              level: pendingImport.level,
              quests: pendingImport.quests.length,
              gold: pendingImport.gold,
            }
          )}
          confirmLabel={t('Replace')}
          onConfirm={handleImport}
          onCancel={closeDialogs}
        />
      )}

      {isResetting && (
        <ConfirmDialog
          title={t('Reset everything?')}
          message={t(
            'You will lose Level {level}, {gold} gold and {history} history entries. This cannot be undone, so export a backup first if you may want them back.',
            {
              level: game.level,
              gold: game.gold,
              history: game.history.length,
            }
          )}
          confirmLabel={t('Reset')}
          onConfirm={handleReset}
          onCancel={closeDialogs}
        />
      )}

    </div>
  )
}


export default Settings
