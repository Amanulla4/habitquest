import { useEffect } from 'react'

import './Notices.css'

import { useGame } from '../../context/GameContext'


const NOTICE_TIME = 4000
const UNDO_TIME = 8000


function Notice({ notice, onDismiss, onUndo }) {
  const time = notice.undoGame ? UNDO_TIME : NOTICE_TIME

  useEffect(() => {
    const timer = setTimeout(
      () => onDismiss(notice.id),
      time
    )

    return () => clearTimeout(timer)
  }, [notice.id, onDismiss, time])

  return (
    <div className={'notice notice-' + notice.type}>
      <span>{notice.text}</span>

      {notice.undoGame && (
        <button type="button" onClick={onUndo}>
          Undo
        </button>
      )}
    </div>
  )
}


function Notices() {
  const { notices, dismissNotice, undoQuest } = useGame()

  return (
    <div className="notices" role="status">
      {notices.map((notice) => (
        <Notice
          key={notice.id}
          notice={notice}
          onDismiss={dismissNotice}
          onUndo={undoQuest}
        />
      ))}
    </div>
  )
}


export default Notices
