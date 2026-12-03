import { useCallback, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Toast from './components/Toast'
import EmployerDashboard from './pages/EmployerDashboard'
import HrDashboard from './pages/HrDashboard'
import InterviewRoomPage from './pages/InterviewRoomPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import SchedulePage from './pages/SchedulePage'
import { getRoleHome, getStoredUser } from './utils'

export default function App() {
  const [user, setUser] = useState(() => getStoredUser())
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type })
  }, [])

  const clearToast = useCallback(() => {
    setToast(null)
  }, [])

  function handleLogin(loggedInUser) {
    setUser(loggedInUser)
  }

  function handleLogout() {
    setUser(null)
    showToast('Signed out.', 'success')
  }

  return (
    <BrowserRouter>
      <Toast toast={toast} onClose={clearToast} />
      <Routes>
        <Route
          path="/"
          element={
            <Navigate to={user ? getRoleHome(user.role) : '/login'} replace />
          }
        />

        <Route
          path="/login"
          element={<LoginPage onLogin={handleLogin} onNotify={showToast} />}
        />

        <Route
          path="/employer"
          element={
            <ProtectedRoute allowedRoles={['employer']}>
              <EmployerDashboard
                user={user || getStoredUser()}
                onLogout={handleLogout}
                onNotify={showToast}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/hr"
          element={
            <ProtectedRoute allowedRoles={['hr']}>
              <HrDashboard
                user={user || getStoredUser()}
                onLogout={handleLogout}
                onNotify={showToast}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/schedule"
          element={
            <ProtectedRoute allowedRoles={['hr']}>
              <SchedulePage
                user={user || getStoredUser()}
                onLogout={handleLogout}
                onNotify={showToast}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/room/:id"
          element={
            <ProtectedRoute allowedRoles={['employer', 'hr']}>
              <InterviewRoomPage
                user={user || getStoredUser()}
                onLogout={handleLogout}
                onNotify={showToast}
              />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
