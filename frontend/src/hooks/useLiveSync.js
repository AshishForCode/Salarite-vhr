import { useEffect, useState } from 'react'
import { WS_URL } from '../api'

// Shared live-sync hook: keeps a WebSocket alive with heartbeats + auto-reconnect
// and maintains a 5s polling fallback so dashboards never go stale.
export default function useLiveSync(onRefresh, pollMs = 5000) {
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    let isMounted = true
    let ws = null
    let reconnectTimer = null
    let heartbeatTimer = null

    function connect() {
      if (!isMounted) return
      ws = new WebSocket(WS_URL)

      ws.onopen = () => {
        if (!isMounted) return
        setIsLive(true)
        // Send a lightweight ping every 25s so Render's proxy doesn't drop idle sockets.
        heartbeatTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('ping')
          }
        }, 25000)
      }

      ws.onmessage = () => {
        if (isMounted) onRefresh()
      }

      ws.onclose = () => {
        clearInterval(heartbeatTimer)
        if (!isMounted) return
        setIsLive(false)
        reconnectTimer = setTimeout(connect, 3000)
      }

      ws.onerror = () => {
        if (isMounted) setIsLive(false)
      }
    }

    connect()

    const pollInterval = setInterval(() => {
      if (isMounted) onRefresh()
    }, pollMs)

    return () => {
      isMounted = false
      clearInterval(pollInterval)
      clearInterval(heartbeatTimer)
      clearTimeout(reconnectTimer)
      if (ws) ws.close()
    }
  }, [onRefresh, pollMs])

  return isLive
}
