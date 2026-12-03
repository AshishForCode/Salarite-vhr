import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTasks, updateTask } from '../api'
import EmptyState from '../components/EmptyState'
import Navbar from '../components/Navbar'
import ProgressBar from '../components/ProgressBar'
import StatusBadge from '../components/StatusBadge'
import useLiveSync from '../hooks/useLiveSync'

function buildOptimisticTask(task, patch) {
  const next = { ...task, ...patch }
  if (patch.status === 'completed' && patch.progress === undefined) {
    next.progress = 100
  } else if (patch.progress === 100 && patch.status === undefined) {
    next.status = 'completed'
  } else if (
    patch.progress !== undefined &&
    patch.progress > 0 &&
    patch.progress < 100 &&
    patch.status === undefined &&
    task.status === 'pending'
  ) {
    next.status = 'in_progress'
  }
  return next
}

export default function HrDashboard({ user, onLogout, onNotify }) {
  const [tasks, setTasks] = useState([])
  const [draftProgress, setDraftProgress] = useState({})
  const [savingTaskId, setSavingTaskId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadMyTasks = useCallback(async () => {
    const allTasks = await getTasks()
    // Only show tasks assigned to the currently logged-in Virtual HR user.
    const mine = allTasks.filter((t) => t.assigned_to === user.id)
    setTasks(mine)
    setDraftProgress((prev) => {
      const next = { ...prev }
      for (const t of mine) {
        if (next[t.id] === undefined) next[t.id] = t.progress
      }
      return next
    })
  }, [user.id])

  const refreshSilently = useCallback(async () => {
    try {
      await loadMyTasks()
    } catch {
      // Ignore transient background refresh failures; user actions surface explicit errors.
    }
  }, [loadMyTasks])

  const isLive = useLiveSync(refreshSilently)

  useEffect(() => {
    let isMounted = true

    async function init() {
      setLoading(true)
      setError('')
      try {
        await loadMyTasks()
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load assigned tasks.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    init()
    return () => {
      isMounted = false
    }
  }, [loadMyTasks])

  async function applyOptimisticUpdate(task, patch) {
    const previousTask = { ...task }
    const optimisticTask = buildOptimisticTask(task, patch)

    setError('')
    setSavingTaskId(task.id)
    // Apply the new state immediately so the UI feels instant before the API responds.
    setTasks((prev) => prev.map((t) => (t.id === task.id ? optimisticTask : t)))
    setDraftProgress((prev) => ({ ...prev, [task.id]: optimisticTask.progress }))

    try {
      const saved = await updateTask(task.id, patch)
      setTasks((prev) => prev.map((t) => (t.id === task.id ? saved : t)))
      setDraftProgress((prev) => ({ ...prev, [task.id]: saved.progress }))
      if (onNotify) {
        onNotify(`Updated "${saved.title}" to ${saved.progress}%`, 'success')
      }
    } catch (err) {
      // Restore the exact pre-edit snapshot if the server rejects or fails the PATCH.
      setTasks((prev) => prev.map((t) => (t.id === task.id ? previousTask : t)))
      setDraftProgress((prev) => ({ ...prev, [task.id]: previousTask.progress }))
      const rollbackMsg = `Failed to update "${task.title}": ${err.message || 'Request failed'}. Rolled back changes.`
      setError(rollbackMsg)
      if (onNotify) onNotify(rollbackMsg, 'error')
    } finally {
      setSavingTaskId(null)
    }
  }

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1>Virtual HR Dashboard</h1>
            <p className="muted">
              Update progress on your assigned tasks and schedule candidate interviews.
            </p>
          </div>
          <div className="header-actions">
            <div className={`live-pill ${isLive ? 'live-on' : 'live-off'}`}>
              <span className="live-dot" />
              {isLive ? 'Live' : 'Polling (5s)'}
            </div>
            <Link to="/schedule" className="btn-primary">
              + Schedule Interview
            </Link>
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setError('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <section className="card">
            <p className="muted">Loading your assigned tasks...</p>
          </section>
        ) : tasks.length === 0 ? (
          <section className="card">
            <EmptyState
              title="No tasks yet"
              description="Tasks assigned to you by the Employer will appear here automatically."
            />
          </section>
        ) : (
          <div className="hr-task-list">
            {tasks.map((task) => {
              const sliderValue =
                draftProgress[task.id] !== undefined
                  ? draftProgress[task.id]
                  : task.progress
              const isSaving = savingTaskId === task.id

              return (
                <article key={task.id} className="card hr-task-card">
                  <div className="hr-task-top">
                    <div>
                      <div className="hr-task-title-row">
                        <h2 className="section-title">{task.title}</h2>
                        <span className={`priority-badge priority-${task.priority}`}>
                          {task.priority}
                        </span>
                        <StatusBadge status={task.status} />
                      </div>
                      {task.description && (
                        <p className="muted">{task.description}</p>
                      )}
                    </div>
                    <span className="muted">
                      Due: {task.due_date || 'No due date'}
                    </span>
                  </div>

                  <div className="hr-progress-row">
                    <span className="field-inline-label">Saved progress:</span>
                    <ProgressBar progress={task.progress} />
                  </div>

                  <div className="hr-controls">
                    <label className="inline-control">
                      <span>Status</span>
                      <select
                        value={task.status}
                        disabled={isSaving}
                        onChange={(e) =>
                          applyOptimisticUpdate(task, { status: e.target.value })
                        }
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </label>

                    <div className="slider-control">
                      <label htmlFor={`slider-${task.id}`}>
                        Progress: <strong>{sliderValue}%</strong>
                      </label>
                      <input
                        id={`slider-${task.id}`}
                        type="range"
                        min="0"
                        max="100"
                        value={sliderValue}
                        disabled={isSaving}
                        onChange={(e) =>
                          setDraftProgress((prev) => ({
                            ...prev,
                            [task.id]: Number(e.target.value),
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={isSaving}
                        onClick={() =>
                          applyOptimisticUpdate(task, { progress: sliderValue })
                        }
                      >
                        {isSaving ? 'Saving...' : 'Save'}
                      </button>
                    </div>

                    <div className="hr-quick-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={isSaving || task.progress >= 100}
                        onClick={() =>
                          applyOptimisticUpdate(task, {
                            progress: Math.min(100, task.progress + 25),
                          })
                        }
                      >
                        +25%
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={isSaving || task.status === 'completed'}
                        onClick={() =>
                          applyOptimisticUpdate(task, {
                            status: 'completed',
                            progress: 100,
                          })
                        }
                      >
                        Mark Completed
                      </button>
                      <Link
                        to={`/schedule?task_id=${task.id}`}
                        className="btn-secondary"
                      >
                        Schedule Interview
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </>
  )
}
