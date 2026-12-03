import { useState } from 'react'
import EmptyState from './EmptyState'
import ProgressBar from './ProgressBar'
import StatusBadge from './StatusBadge'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
]

export default function TaskList({ tasks, users }) {
  const [activeFilter, setActiveFilter] = useState('all')
  const userById = Object.fromEntries(users.map((u) => [u.id, u.name]))

  const filteredTasks =
    activeFilter === 'all'
      ? tasks
      : tasks.filter((t) => t.status === activeFilter)

  return (
    <section className="card">
      <div className="section-header">
        <h2 className="section-title">Assigned Tasks</h2>
        <span className="muted">{filteredTasks.length} shown</span>
      </div>

      <div className="filter-tabs" role="tablist" aria-label="Filter tasks by status">
        {FILTERS.map((f) => {
          const count =
            f.key === 'all'
              ? tasks.length
              : tasks.filter((t) => t.status === f.key).length
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={activeFilter === f.key}
              className={`filter-tab ${activeFilter === f.key ? 'filter-tab-active' : ''}`}
              onClick={() => setActiveFilter(f.key)}
            >
              {f.label} ({count})
            </button>
          )
        })}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          title={activeFilter === 'all' ? 'No tasks yet' : 'No matching tasks'}
          description={
            activeFilter === 'all'
              ? 'Assign a task using the form above to get started.'
              : 'Try switching the status filter above.'
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Assignee</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <div className="task-title">{task.title}</div>
                    {task.description && (
                      <div className="task-desc">{task.description}</div>
                    )}
                  </td>
                  <td>{userById[task.assigned_to] || 'Unassigned'}</td>
                  <td>
                    <span className={`priority-badge priority-${task.priority}`}>
                      {task.priority}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={task.status} />
                  </td>
                  <td>
                    <ProgressBar progress={task.progress} />
                  </td>
                  <td>{task.due_date || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
