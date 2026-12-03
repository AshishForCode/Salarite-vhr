import { useEffect } from 'react'

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined
    const timerId = setTimeout(() => {
      onClose()
    }, 3500)
    return () => clearTimeout(timerId)
  }, [toast, onClose])

  if (!toast || !toast.message) return null

  const type = toast.type === 'error' ? 'error' : 'success'

  return (
    <div
      className={`toast toast-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        onClick={onClose}
        aria-label="Close notification"
      >
        ×
      </button>
    </div>
  )
}
