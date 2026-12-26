import { useEffect } from 'react'

import './Notices.css'

import { useGame } from '../../context/GameContext'


const NOTICE_TIME = 4000


function Notice({ notice, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(
      () => onDismiss(notice.id),
      NOTICE_TIME
    )

    return () => clearTimeout(timer)
  }, [notice.id, onDismiss])

  return (
    <div className={'notice notice-' + notice.type}>
      {notice.text}
    </div>
  )
}


function Notices() {
  const { notices, dismissNotice } = useGame()

  return (
    <div className="notices" role="status">
      {notices.map((notice) => (
        <Notice
          key={notice.id}
          notice={notice}
          onDismiss={dismissNotice}
        />
      ))}
    </div>
  )
}


export default Notices
