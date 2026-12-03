import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createInterview, getInterviews, getTasks } from '../api'
import EmptyState from '../components/EmptyState'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../utils'

const MODES = [
  {
    value: 'voice',
    label: 'Voice Call',
    desc: 'Audio screening call placeholder',
    icon: '📞',
  },
  {
    value: 'video',
    label: 'Video Call',
    desc: 'Video room with optional Jitsi embed',
    icon: '🎥',
  },
  {
    value: 'chat',
    label: 'Live Chat',
    desc: 'Text-based screening chat box',
    icon: '💬',
  },
]

export default function SchedulePage({ user, onLogout, onNotify }) {
  const [searchParams] = useSearchParams()
  const preselectedTaskId = searchParams.get('task_id') || ''

  const [candidateName, setCandidateName] = useState('')
  const [candidateEmail, setCandidateEmail] = useState('')
  const [mode, setMode] = useState('video')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [taskId, setTaskId] = useState(preselectedTaskId)

  const [tasks, setTasks] = useState([])
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdInterview, setCreatedInterview] = useState(null)

  const loadData = useCallback(async () => {
    const [tasksData, interviewsData] = await Promise.all([
      getTasks(),
      getInterviews(),
    ])
    setTasks(tasksData)
    setInterviews(interviewsData)
  }, [])

  useEffect(() => {
    let isMounted = true

    async function init() {
      setLoading(true)
      try {
        await loadData()
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load schedule data.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    init()
    return () => {
      isMounted = false
    }
  }, [loadData])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setCreatedInterview(null)

    if (!candidateName.trim() || !candidateEmail.trim()) {
      setError('Candidate name and email are required.')
      return
    }
    if (!date || !time) {
      setError('Please pick both a date and time.')
      return
    }

    const scheduledDate = new Date(`${date}T${time}`)
    if (Number.isNaN(scheduledDate.getTime())) {
      setError('Please enter a valid date and time.')
      return
    }

    setSubmitting(true)
    try {
      const created = await createInterview({
        candidate_name: candidateName.trim(),
        candidate_email: candidateEmail.trim(),
        mode,
        scheduled_at: scheduledDate.toISOString(),
        task_id: taskId ? Number(taskId) : null,
        created_by: user.id,
      })

      setCreatedInterview(created)
      setCandidateName('')
      setCandidateEmail('')
      setDate('')
      setTime('')
      if (onNotify) {
        onNotify(`Scheduled ${created.mode} interview for ${created.candidate_name}`, 'success')
      }
      await loadData()
    } catch (err) {
      const msg = err.message || 'Failed to schedule interview.'
      setError(msg)
      if (onNotify) onNotify(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const taskTitleById = Object.fromEntries(tasks.map((t) => [t.id, t.title]))

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1>Schedule Interview</h1>
            <p className="muted">
              Set up a Voice, Video, or Chat interview and generate a room link.
            </p>
          </div>
          <Link to="/hr" className="btn-secondary">
            Back to HR Dashboard
          </Link>
        </div>

        <section className="card">
          <h2 className="section-title">New Interview</h2>
          <form onSubmit={handleSubmit} className="stack" noValidate>
            <div className="form-grid">
              <label className="field">
                <span>Candidate Name *</span>
                <input
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                />
              </label>

              <label className="field">
                <span>Candidate Email *</span>
                <input
                  type="email"
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  placeholder="ananya@example.com"
                />
              </label>
            </div>

            <div className="field">
              <span>Interview Mode *</span>
              <div className="mode-card-grid">
                {MODES.map((m) => (
                  <label
                    key={m.value}
                    className={`mode-card ${mode === m.value ? 'mode-card-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="interviewMode"
                      value={m.value}
                      checked={mode === m.value}
                      onChange={() => setMode(m.value)}
                    />
                    <span className="mode-card-icon" aria-hidden="true">
                      {m.icon}
                    </span>
                    <div>
                      <div className="mode-card-title">{m.label}</div>
                      <div className="mode-card-desc">{m.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="form-grid-3">
              <label className="field">
                <span>Date *</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              <label className="field">
                <span>Time *</span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>

              <label className="field">
                <span>Linked Task (Optional)</span>
                <select value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                  <option value="">None</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.id} — {t.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error && <p className="error-text">{error}</p>}

            {createdInterview && (
              <div className="success-banner">
                <span>
                  Interview scheduled for{' '}
                  <strong>{createdInterview.candidate_name}</strong>! Room link:{' '}
                  <code>{createdInterview.room_link}</code>
                </span>
                <Link to={createdInterview.room_link} className="btn-primary">
                  Open Room
                </Link>
              </div>
            )}

            <div>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Scheduling...' : 'Schedule Interview'}
              </button>
            </div>
          </form>
        </section>

        <section className="card section-spacer">
          <div className="section-header">
            <h2 className="section-title">Upcoming & Recent Interviews</h2>
            <span className="muted">{interviews.length} total</span>
          </div>

          {loading ? (
            <p className="muted">Loading interviews...</p>
          ) : interviews.length === 0 ? (
            <EmptyState
              title="No interviews scheduled yet"
              description="Schedule a Voice, Video, or Chat screening above to generate a room link."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Mode</th>
                    <th>Scheduled Time</th>
                    <th>Linked Task</th>
                    <th>Status</th>
                    <th>Room</th>
                  </tr>
                </thead>
                <tbody>
                  {interviews.map((iv) => (
                    <tr key={iv.id}>
                      <td>
                        <div className="task-title">{iv.candidate_name}</div>
                        <div className="task-desc">{iv.candidate_email}</div>
                      </td>
                      <td>
                        <span className="mode-badge">{iv.mode}</span>
                      </td>
                      <td>{formatDateTime(iv.scheduled_at)}</td>
                      <td>
                        {iv.task_id ? taskTitleById[iv.task_id] || `Task #${iv.task_id}` : '—'}
                      </td>
                      <td>
                        <StatusBadge status={iv.status} />
                      </td>
                      <td>
                        <Link
                          to={iv.room_link || `/room/${iv.id}`}
                          className="btn-secondary"
                        >
                          Join
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  )
}
