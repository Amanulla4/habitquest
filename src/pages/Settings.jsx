import { useCallback, useRef, useState } from 'react'

import './Quests.css'
import './Settings.css'

import ConfirmDialog from '../components/common/ConfirmDialog'
import { useGame } from '../context/GameContext'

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
    renamePlayer,
    replaceGame,
    resetGame,
  } = useGame()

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
    setName(resetGame().playerName)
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
          <p className="eyebrow">YOUR GAME</p>

          <h1>Settings</h1>

          <p className="page-subtitle">
            Your progress is saved only in this browser.
          </p>
        </div>
      </div>


      {message && (
        <p
          className={'settings-message ' + message.type}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </p>
      )}


      <section className="settings-card">
        <h2>Player name</h2>

        <form className="settings-name" onSubmit={handleRename}>
          <input
            type="text"
            aria-label="Player name"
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
            Save
          </button>
        </form>
      </section>


      <section className="settings-card">
        <h2>Backup</h2>

        <p>
          Export a file to move your progress to another device,
          or to keep it safe if browser data is cleared.
        </p>

        <div className="settings-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={handleExport}
          >
            ⬇️ Export backup
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => fileInput.current.click()}
          >
            ⬆️ Import backup
          </button>

          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label="Backup file"
            onChange={handleFile}
            hidden
          />
        </div>
      </section>


      <section className="settings-card danger">
        <h2>Reset game</h2>

        <p>
          Deletes all quests, campaigns, history, XP and gold in
          this browser.
        </p>

        <div className="settings-actions">
          <button
            type="button"
            className="danger-button"
            onClick={() => setIsResetting(true)}
          >
            Reset everything
          </button>
        </div>
      </section>


      {pendingImport && (
        <ConfirmDialog
          icon="📦"
          title="Replace your current game?"
          message={
            'The backup has ' + pendingImport.playerName +
            ' at Level ' + pendingImport.level + ' with ' +
            pendingImport.quests.length + ' quests and ' +
            pendingImport.gold +
            ' gold. Your current progress will be replaced.'
          }
          confirmLabel="Replace"
          onConfirm={handleImport}
          onCancel={closeDialogs}
        />
      )}

      {isResetting && (
        <ConfirmDialog
          title="Reset everything?"
          message={
            'You will lose Level ' + game.level + ', ' +
            game.gold + ' gold and ' + game.history.length +
            ' history entries. This cannot be undone, so export a backup first if you may want them back.'
          }
          confirmLabel="Reset"
          onConfirm={handleReset}
          onCancel={closeDialogs}
        />
      )}

    </div>
  )
}


export default Settings
