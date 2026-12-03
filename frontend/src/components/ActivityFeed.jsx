import { formatDateTime } from '../utils'
import EmptyState from './EmptyState'

export default function ActivityFeed({ activities }) {
  return (
    <section className="card">
      <h2 className="section-title">Live Activity Feed</h2>
      {activities.length === 0 ? (
        <EmptyState
          title="No activity yet"
          description="Task updates and scheduled interviews will stream here."
        />
      ) : (
        <ul className="activity-list">
          {activities.map((item) => (
            <li key={item.id} className="activity-item">
              <p className="activity-msg">{item.message}</p>
              <span className="activity-time">{formatDateTime(item.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
