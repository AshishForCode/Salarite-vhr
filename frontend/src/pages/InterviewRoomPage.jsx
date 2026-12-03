import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { JITSI_BASE_URL, getInterview, updateInterviewStatus } from '../api'
import EmptyState from '../components/EmptyState'
import Navbar from '../components/Navbar'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, getRoleHome } from '../utils'

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function formatTimer(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0')
  const secs = String(seconds % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

export default function InterviewRoomPage({ user, onLogout, onNotify }) {
  const { id } = useParams()
  const [interview, setInterview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ending, setEnding] = useState(false)

  // Local placeholder UI state for Voice / Video / Chat simulations.
  const [isMuted, setIsMuted] = useState(false)
  const [isCameraOff, setIsCameraOff] = useState(false)
  const [useJitsiEmbed, setUseJitsiEmbed] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const [chatInput, setChatInput] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'System',
      text: 'Placeholder chat connected. Messages here stay in local browser state.',
    },
  ])

  useEffect(() => {
    let isMounted = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await getInterview(id)
        if (isMounted) setInterview(data)
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load interview.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [id])

  // Run a simulated call timer while the interview is still active.
  useEffect(() => {
    if (!interview || interview.status !== 'scheduled') return undefined
    const timerId = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(timerId)
  }, [interview])

  async function handleEndInterview() {
    if (!interview) return
    setEnding(true)
    setError('')
    try {
      const updated = await updateInterviewStatus(interview.id, 'completed')
      setInterview(updated)
      if (onNotify) onNotify('Interview marked as completed.', 'success')
    } catch (err) {
      const msg = err.message || 'Failed to mark interview as completed.'
      setError(msg)
      if (onNotify) onNotify(msg, 'error')
    } finally {
      setEnding(false)
    }
  }

  function handleSendChat(e) {
    e.preventDefault()
    if (!chatInput.trim()) return
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: user.name, text: chatInput.trim() },
    ])
    setChatInput('')
  }

  const backPath = user.role === 'hr' ? '/schedule' : getRoleHome(user.role)

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1>Interview Room #{id}</h1>
            <p className="muted">
              Simulated calling workspace for candidate screening.
            </p>
          </div>
          <Link to={backPath} className="btn-secondary">
            Back
          </Link>
        </div>

        <div className="placeholder-notice">
          <strong>Placeholder Calling Engine:</strong> Audio/video/chat controls below
          simulate the real-time interview experience without live media servers.
        </div>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <section className="card">
            <p className="muted">Loading interview room...</p>
          </section>
        ) : !interview ? (
          <section className="card">
            <EmptyState
              title="Interview not found"
              description="This room link may be invalid or the interview was removed."
              action={
                <Link to={backPath} className="btn-primary">
                  Return to Dashboard
                </Link>
              }
            />
          </section>
        ) : (
          <section className="card room-card">
            <div className="room-meta">
              <div>
                <h2 className="section-title">{interview.candidate_name}</h2>
                <p className="muted">
                  {interview.candidate_email} • Scheduled:{' '}
                  {formatDateTime(interview.scheduled_at)}
                </p>
              </div>
              <div className="room-badges">
                <span className="mode-badge">{interview.mode}</span>
                <StatusBadge status={interview.status} />
                <span className="timer-pill">{formatTimer(elapsedSeconds)}</span>
              </div>
            </div>

            {interview.mode === 'voice' && (
              <div className="voice-stage">
                <div className="avatar-circle">
                  {getInitials(interview.candidate_name)}
                </div>
                <h3>{interview.candidate_name}</h3>
                <p className="muted">
                  {interview.status === 'completed'
                    ? 'Voice call ended'
                    : isMuted
                      ? 'Microphone muted (placeholder)'
                      : 'Voice call active (placeholder)'}
                </p>
                <div className="room-controls">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsMuted((m) => !m)}
                    disabled={interview.status !== 'scheduled'}
                  >
                    {isMuted ? 'Unmute Mic' : 'Mute Mic'}
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleEndInterview}
                    disabled={ending || interview.status !== 'scheduled'}
                  >
                    {interview.status === 'completed'
                      ? 'Interview Completed'
                      : ending
                        ? 'Ending...'
                        : 'End Interview'}
                  </button>
                </div>
              </div>
            )}

            {interview.mode === 'video' && (
              <div className="video-stage">
                <div className="video-header-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setUseJitsiEmbed((v) => !v)}
                  >
                    {useJitsiEmbed
                      ? 'Show Placeholder Video Tiles'
                      : 'Embed Jitsi Meet (meet.jit.si)'}
                  </button>
                </div>

                {useJitsiEmbed ? (
                  <iframe
                    title={`Jitsi Meet salarite-${interview.id}`}
                    src={`${JITSI_BASE_URL}/salarite-${interview.id}`}
                    allow="camera; microphone; fullscreen; display-capture"
                    className="jitsi-frame"
                  />
                ) : (
                  <div className="video-grid">
                    <div className="video-tile">
                      <div className="avatar-circle">
                        {getInitials(interview.candidate_name)}
                      </div>
                      <strong>{interview.candidate_name} (Candidate)</strong>
                      <span className="muted">Placeholder video stream</span>
                    </div>

                    <div className="video-tile">
                      <div className="avatar-circle">{getInitials(user.name)}</div>
                      <strong>{user.name} (You)</strong>
                      <span className="muted">
                        {isCameraOff ? 'Camera off' : 'Camera on (placeholder)'} •{' '}
                        {isMuted ? 'Muted' : 'Mic active'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="room-controls">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsMuted((m) => !m)}
                    disabled={interview.status !== 'scheduled'}
                  >
                    {isMuted ? 'Unmute Mic' : 'Mute Mic'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsCameraOff((c) => !c)}
                    disabled={interview.status !== 'scheduled'}
                  >
                    {isCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleEndInterview}
                    disabled={ending || interview.status !== 'scheduled'}
                  >
                    {interview.status === 'completed'
                      ? 'Interview Completed'
                      : ending
                        ? 'Ending...'
                        : 'End Interview'}
                  </button>
                </div>
              </div>
            )}

            {interview.mode === 'chat' && (
              <div className="chat-stage">
                <div className="chat-messages">
                  {messages.map((msg) => (
                    <div key={msg.id} className="chat-bubble">
                      <strong>{msg.sender}: </strong>
                      <span>{msg.text}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendChat} className="chat-form">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type an interview question..."
                    disabled={interview.status !== 'scheduled'}
                  />
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={interview.status !== 'scheduled'}
                  >
                    Send
                  </button>
                </form>

                <div className="room-controls">
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleEndInterview}
                    disabled={ending || interview.status !== 'scheduled'}
                  >
                    {interview.status === 'completed'
                      ? 'Interview Completed'
                      : ending
                        ? 'Ending...'
                        : 'End Interview'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </>
  )
}
