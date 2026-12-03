import { useState } from 'react'
import { createTask } from '../api'

export default function TaskForm({ hrUsers, employerId, onTaskCreated, onNotify }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [dueDate, setDueDate] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Derive the effective assignee instead of syncing via useEffect to avoid extra renders.
  const effectiveAssignedTo =
    assignedTo || (hrUsers.length > 0 ? String(hrUsers[0].id) : '')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('Task title is required.')
      return
    }
    if (!effectiveAssignedTo) {
      setError('Please select a Virtual HR assignee.')
      return
    }

    setSubmitting(true)
    try {
      await createTask({
        title: title.trim(),
        description: description.trim(),
        priority,
        due_date: dueDate || null,
        created_by: employerId,
        assigned_to: Number(effectiveAssignedTo),
      })

      setTitle('')
      setDescription('')
      setPriority('medium')
      setDueDate('')
      if (onNotify) onNotify('Task assigned to Virtual HR.', 'success')
      if (onTaskCreated) onTaskCreated()
    } catch (err) {
      const message = err.message || 'Failed to create task.'
      setError(message)
      if (onNotify) onNotify(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="card">
      <h2 className="section-title">Assign New Task</h2>
      <form onSubmit={handleSubmit} className="stack" noValidate>
        <div className="form-grid">
          <label className="field">
            <span>Task Title *</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Screen 15 React resumes"
            />
          </label>

          <label className="field">
            <span>Assign To (Virtual HR) *</span>
            <select
              value={effectiveAssignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              {hrUsers.length === 0 && <option value="">No HR users found</option>}
              {hrUsers.map((hr) => (
                <option key={hr.id} value={hr.id}>
                  {hr.name} ({hr.email})
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Description</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Instructions or target shortlist count..."
          />
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Priority</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label className="field">
            <span>Due Date</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
        </div>

        {error && <p className="error-text">{error}</p>}

        <div>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Assigning...' : 'Assign Task'}
          </button>
        </div>
      </form>
    </section>
  )
}
