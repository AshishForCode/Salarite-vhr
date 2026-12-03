import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { login, pingHealth } from '../api'
import { getRoleHome, getStoredUser, setStoredUser } from '../utils'

export default function LoginPage({ onLogin, onNotify }) {
  const navigate = useNavigate()
  const existingUser = getStoredUser()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [slowWakeNotice, setSlowWakeNotice] = useState(false)

  // Silently wake up the Render free-tier backend as soon as /login opens.
  useEffect(() => {
    if (!existingUser) {
      pingHealth().catch(() => {})
    }
  }, [existingUser])

  // Skip the login screen if a valid user session is already saved.
  if (existingUser) {
    return <Navigate to={getRoleHome(existingUser.role)} replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    setSlowWakeNotice(false)

    // Reassure reviewers if a sleeping Render free-tier backend takes >3s to wake up.
    const wakeTimer = setTimeout(() => {
      setSlowWakeNotice(true)
    }, 3000)

    try {
      const user = await login(email, password)
      setStoredUser(user)
      if (onLogin) onLogin(user)
      if (onNotify) onNotify(`Welcome back, ${user.name}!`, 'success')
      navigate(getRoleHome(user.role), { replace: true })
    } catch (err) {
      const message = err.message || 'Login failed'
      setError(message)
      if (onNotify) onNotify(message, 'error')
    } finally {
      clearTimeout(wakeTimer)
      setSlowWakeNotice(false)
      setLoading(false)
    }
  }

  function fillDemo(demoEmail) {
    setEmail(demoEmail)
    setPassword('demo123')
    setError('')
  }

  return (
    <main className="auth-container">
      <section className="card auth-card">
        <h1>Salarite Virtual HR + ATS</h1>
        <p className="muted">Sign in to open your Employer or Virtual HR dashboard.</p>

        <form onSubmit={handleSubmit} className="stack">
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="employer@demo.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="demo123"
              required
            />
          </label>

          {error && <p className="error-text">{error}</p>}
          {slowWakeNotice && (
            <p className="wake-hint">
              Waking up backend server (free-tier cold start can take ~30s)...
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <p className="muted">Quick demo accounts (password: demo123):</p>
          <div className="demo-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fillDemo('employer@demo.com')}
            >
              Use Employer Demo
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fillDemo('hr@demo.com')}
            >
              Use Virtual HR Demo
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
