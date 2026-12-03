import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActivities, getInterviews, getTasks, getUsers } from '../api'
import ActivityFeed from '../components/ActivityFeed'
import EmptyState from '../components/EmptyState'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import useLiveSync from '../hooks/useLiveSync'
import { formatDateTime } from '../utils'

export default function EmployerDashboard({ user, onLogout, onNotify }) {
  const [tasks, setTasks] = useState([])
  const [activities, setActivities] = useState([])
  const [interviews, setInterviews] = useState([])
  const [hrUsers, setHrUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboardData = useCallback(async () => {
    const [tasksData, activitiesData, interviewsData, usersData] = await Promise.all([
      getTasks(),
      getActivities(),
      getInterviews('scheduled'),
      getUsers('hr'),
    ])
    setTasks(tasksData)
    setActivities(activitiesData)
    setInterviews(interviewsData)
    setHrUsers(usersData)
  }, [])

  const refreshSilently = useCallback(async () => {
    try {
      await fetchDashboardData()
      setError('')
    } catch (err) {
      setError(err.message || 'Live refresh failed.')
    }
  }, [fetchDashboardData])

  const isLive = useLiveSync(refreshSilently)

  useEffect(() => {
    let isMounted = true

    async function loadInitial() {
      setLoading(true)
      setError('')
      try {
        await fetchDashboardData()
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load dashboard data.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadInitial()
    return () => {
      isMounted = false
    }
  }, [fetchDashboardData])

  const totalCount = tasks.length
  const pendingCount = tasks.filter((t) => t.status === 'pending').length
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length
  const completedCount = tasks.filter((t) => t.status === 'completed').length

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1>Employer Dashboard</h1>
            <p className="muted">
              Assign tasks to Virtual HR and monitor progress live.
            </p>
          </div>
          <div className={`live-pill ${isLive ? 'live-on' : 'live-off'}`}>
            <span className="live-dot" />
            {isLive ? 'Live' : 'Polling (5s)'}
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button
              type="button"
              className="btn-secondary"
              onClick={refreshSilently}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <section className="card">
            <p className="muted">Loading employer dashboard...</p>
          </section>
        ) : (
          <>
            <section className="summary-grid">
              <div className="summary-card">
                <span className="summary-label">Total</span>
                <strong className="summary-value">{totalCount}</strong>
              </div>
              <div className="summary-card">
                <span className="summary-label">Pending</span>
                <strong className="summary-value">{pendingCount}</strong>
              </div>
              <div className="summary-card">
                <span className="summary-label">In Progress</span>
                <strong className="summary-value">{inProgressCount}</strong>
              </div>
              <div className="summary-card">
                <span className="summary-label">Completed</span>
                <strong className="summary-value">{completedCount}</strong>
              </div>
            </section>

            <div className="dashboard-grid">
              <div className="dashboard-main">
                <TaskForm
                  hrUsers={hrUsers}
                  employerId={user.id}
                  onTaskCreated={() => fetchDashboardData().catch(() => {})}
                  onNotify={onNotify}
                />
                <TaskList tasks={tasks} users={hrUsers} />
              </div>

              <aside className="dashboard-sidebar">
                <section className="card">
                  <div className="section-header">
                    <h2 className="section-title">Upcoming Interviews</h2>
                    <span className="muted">{interviews.length}</span>
                  </div>
                  {interviews.length === 0 ? (
                    <EmptyState
                      title="No interviews scheduled"
                      description="Scheduled HR screening calls will appear here."
                    />
                  ) : (
                    <ul className="interview-mini-list">
                      {interviews.map((iv) => (
                        <li key={iv.id} className="interview-mini-item">
                          <div className="interview-mini-top">
                            <strong>{iv.candidate_name}</strong>
                            <span className="mode-badge">{iv.mode}</span>
                          </div>
                          <div className="muted">{formatDateTime(iv.scheduled_at)}</div>
                          <div className="interview-mini-footer">
                            <StatusBadge status={iv.status} />
                            <Link
                              to={iv.room_link || `/room/${iv.id}`}
                              className="link-btn"
                            >
                              View Room
                            </Link>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <ActivityFeed activities={activities} />
              </aside>
            </div>
          </>
        )}
      </main>
    </>
  )
}
