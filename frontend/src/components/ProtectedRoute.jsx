import { Navigate } from 'react-router-dom'
import { getRoleHome, getStoredUser } from '../utils'

export default function ProtectedRoute({ allowedRoles, children }) {
  const user = getStoredUser()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Keep each role inside its own workspace if someone visits another role's URL.
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHome(user.role)} replace />
  }

  return children
}
