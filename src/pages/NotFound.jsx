import { Link } from 'react-router-dom'

import './NotFound.css'


function NotFound() {
  return (
    <div className="not-found-page">

      <div className="not-found-icon">
        🧭
      </div>

      <h1>
        This path is not on the map
      </h1>

      <p>
        The page you are looking for does not
        exist. Head back home and pick up your
        next quest.
      </p>

      <Link
        to="/"
        className="not-found-link"
      >
        Back to Home
      </Link>

    </div>
  )
}


export default NotFound
