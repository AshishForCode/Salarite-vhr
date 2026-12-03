export default function ProgressBar({ progress }) {
  const safeProgress = Math.max(0, Math.min(100, Number(progress) || 0))

  return (
    <div className="progress-cell">
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${safeProgress}%` }} />
      </div>
      <span className="progress-pct">{safeProgress}%</span>
    </div>
  )
}
