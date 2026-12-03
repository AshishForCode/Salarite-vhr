import EmptyState from './EmptyState'
import ProgressBar from './ProgressBar'
import StatusBadge from './StatusBadge'

export default function TaskList({ tasks, users }) {
  const userById = Object.fromEntries(users.map((u) => [u.id, u.name]))

  return (
    <section className="card">
      <div className="section-header">
        <h2 className="section-title">Assigned Tasks</h2>
        <span className="muted">{tasks.length} total</span>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          description="Assign a task using the form above to get started."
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
              {tasks.map((task) => (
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
