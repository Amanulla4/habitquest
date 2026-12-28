import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { useCloud } from '../../context/CloudContext'
import { useT } from '../../context/GameContext'
import { hasGoogleSignIn } from '../../cloud/client'


function getErrorText(error) {
  if (error?.status === 429) {
    return 'Too many emails right now. Please try again in an hour.'
  }

  return navigator.onLine
    ? 'That did not work. Check the address and try again.'
    : 'You are offline. Connect and try again.'
}


function SignIn() {
  const t = useT()
  const { signInWithEmail, signInWithGoogle } = useCloud()

  const [hasGoogle, setHasGoogle] = useState(false)
  const [email, setEmail] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [sentTo, setSentTo] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isOpen = true

    hasGoogleSignIn().then((result) => {
      if (isOpen) {
        setHasGoogle(result)
      }
    })

    return () => {
      isOpen = false
    }
  }, [])


  const start = async (signIn) => {
    setIsBusy(true)
    setError(null)

    try {
      await signIn()
    } catch (problem) {
      setError(getErrorText(problem))
    }

    setIsBusy(false)
  }


  return (
    <section className="settings-card">
      <h2>{t('Sign in')}</h2>

      <p>
        {t('Keep your progress safe, play on phone and laptop, get reminders and compete with friends. Everything on this device stays.')}
      </p>

      {hasGoogle && (
        <div className="settings-actions">
          <button
            type="button"
            className="primary-button wide"
            disabled={isBusy}
            onClick={() => start(signInWithGoogle)}
          >
            {t('Continue with Google')}
          </button>
        </div>
      )}

      {sentTo ? (
        <p className="settings-message" role="status">
          {t('Link sent to {email}. Open it on this device to sign in. Check spam too.', {
            email: sentTo,
          })}
        </p>
      ) : (
        <form
          className="settings-name"
          onSubmit={(event) => {
            event.preventDefault()
            start(async () => {
              await signInWithEmail(email.trim())
              setSentTo(email.trim())
            })
          }}
        >
          <input
            type="email"
            aria-label={t('Email')}
            placeholder={t('Email')}
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <button
            type="submit"
            className={hasGoogle ? 'secondary-button' : 'primary-button'}
            disabled={isBusy || !email.trim()}
          >
            {t('Send sign-in link')}
          </button>
        </form>
      )}

      {error && (
        <p className="settings-message error" role="alert">
          {t(error)}
        </p>
      )}

      <p>
        <Link to="/privacy" className="text-link">
          {t('What is stored? Read the privacy page')}
        </Link>
      </p>
    </section>
  )
}


export default SignIn
