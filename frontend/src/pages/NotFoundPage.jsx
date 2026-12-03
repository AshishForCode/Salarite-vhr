import { Link } from 'react-router-dom'
import { getRoleHome, getStoredUser } from '../utils'

export default function NotFoundPage() {
  const user = getStoredUser()
  const targetPath = user ? getRoleHome(user.role) : '/login'

  return (
    <main className="auth-container">
      <section className="card auth-card not-found-card">
        <p className="not-found-code">404</p>
        <h1>Page Not Found</h1>
        <p className="muted">
          The page you requested does not exist or may have moved.
        </p>
        <div className="not-found-actions">
          <Link to={targetPath} className="btn-primary">
            {user ? 'Back to Dashboard' : 'Go to Login'}
          </Link>
        </div>
      </section>
    </main>
  )
}
