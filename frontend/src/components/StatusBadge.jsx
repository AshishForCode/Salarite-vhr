const STATUS_LABELS = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  scheduled: 'Scheduled',
  cancelled: 'Cancelled',
}

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] || status
  return <span className={`status-badge status-${status}`}>{label}</span>
}
