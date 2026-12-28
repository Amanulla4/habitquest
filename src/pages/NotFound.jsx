import { Link } from 'react-router-dom'

import './NotFound.css'

import { useT } from '../context/GameContext'


function NotFound() {
  const t = useT()

  return (
    <div className="not-found-page">

      <div className="not-found-icon">
        🧭
      </div>

      <h1>
        {t('This path is not on the map')}
      </h1>

      <p>
        {t('The page you are looking for does not exist.')}
      </p>

      <Link
        to="/"
        className="not-found-link"
      >
        {t('Back to Home')}
      </Link>

    </div>
  )
}


export default NotFound
