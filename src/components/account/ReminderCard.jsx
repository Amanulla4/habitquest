import { useEffect, useState } from 'react'

import { useCloud } from '../../context/CloudContext'
import { useT } from '../../context/GameContext'
import { getClient } from '../../cloud/client'

import {
  getPushSupport,
  isDeviceOn,
  turnOffDevice,
  turnOnDevice,
} from '../../cloud/push'


const SUPPORT_TEXT = {
  blocked: 'Notifications are blocked for HabitQuest. Allow them in your browser settings, then come back.',
  'needs-install': 'On iPhone, first tap Share, then Add to Home Screen, and open HabitQuest from there.',
  unsupported: 'This browser cannot show notifications.',
}


function ReminderCard() {
  const t = useT()
  const { call, readOwn } = useCloud()

  const [time, setTime] = useState('20:00')
  const [isOn, setIsOn] = useState(false)
  const [isBusy, setIsBusy] = useState(true)
  const [message, setMessage] = useState(null)

  const support = getPushSupport()

  useEffect(() => {
    let isOpen = true

    Promise.all([readOwn('reminders'), isDeviceOn()])
      .then(([reminder, device]) => {
        if (isOpen && reminder) {
          setTime(reminder.remind_at.slice(0, 5))
          setIsOn(reminder.enabled && device)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isOpen) {
          setIsBusy(false)
        }
      })

    return () => {
      isOpen = false
    }
  }, [readOwn])


  const save = async (enabled) => {
    setIsBusy(true)
    setMessage(null)

    try {
      const client = await getClient()

      if (enabled && !(await turnOnDevice(client))) {
        setMessage({ type: 'error', text: SUPPORT_TEXT.blocked })
        setIsBusy(false)
        return
      }

      await call('set_reminder', {
        p_enabled: enabled,
        p_time: time,
        p_timezone:
          Intl.DateTimeFormat().resolvedOptions().timeZone,
      })

      if (!enabled) {
        await turnOffDevice(client)
      }

      setIsOn(enabled)
      setMessage({
        type: 'success',
        text: enabled
          ? 'Reminder is on. You only get it when quests are still open.'
          : 'Reminder is off.',
      })
    } catch (error) {
      console.error('Failed to save the reminder:', error)
      setMessage({
        type: 'error',
        text: 'That did not work. Please try again.',
      })
    }

    setIsBusy(false)
  }


  return (
    <section className="settings-card">
      <h2>{t('Daily reminder')}</h2>

      {support !== 'ready' ? (
        <p>{t(SUPPORT_TEXT[support])}</p>
      ) : (
        <>
          <p>
            {t('A notification at this time, only when quests are still open.')}
          </p>

          <div className="settings-actions">
            <input
              type="time"
              className="time-input"
              aria-label={t('Reminder time')}
              value={time}
              required
              onChange={(event) => setTime(event.target.value)}
            />

            <button
              type="button"
              className="primary-button"
              disabled={isBusy || !time}
              onClick={() => save(true)}
            >
              {t(isOn ? 'Save time' : 'Turn on')}
            </button>

            {isOn && (
              <button
                type="button"
                className="secondary-button"
                disabled={isBusy}
                onClick={() => save(false)}
              >
                {t('Turn off')}
              </button>
            )}
          </div>
        </>
      )}

      {message && (
        <p
          className={'settings-message ' + message.type}
          role={message.type === 'error' ? 'alert' : 'status'}
        >
          {t(message.text)}
        </p>
      )}
    </section>
  )
}


export default ReminderCard
