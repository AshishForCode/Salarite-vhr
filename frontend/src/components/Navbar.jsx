import { Link, useNavigate } from 'react-router-dom'
import { clearStoredUser, getRoleHome } from '../utils'

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate()
  const homePath = getRoleHome(user.role)

  function handleLogout() {
    clearStoredUser()
    if (onLogout) onLogout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <div className="navbar-left">
        <Link to={homePath} className="brand">
          Salarite VHR
        </Link>
        <nav className="nav-links">
          <Link to={homePath}>Dashboard</Link>
          {user.role === 'hr' && <Link to="/schedule">Schedule Interview</Link>}
        </nav>
      </div>

      <div className="navbar-right">
        <span className="user-name">{user.name}</span>
        <span className={`role-badge role-${user.role}`}>{user.role}</span>
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  )
}
