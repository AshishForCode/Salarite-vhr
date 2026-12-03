import { useEffect, useState } from 'react'
import { WS_URL } from '../api'

// Shared live-sync hook: opens a WebSocket and keeps a 5s polling fallback.
export default function useLiveSync(onRefresh, pollMs = 5000) {
  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    let isMounted = true

    const ws = new WebSocket(WS_URL)
    ws.onopen = () => {
      if (isMounted) setIsLive(true)
    }
    ws.onmessage = () => {
      if (isMounted) onRefresh()
    }
    ws.onclose = () => {
      if (isMounted) setIsLive(false)
    }
    ws.onerror = () => {
      if (isMounted) setIsLive(false)
    }

    const intervalId = setInterval(() => {
      if (isMounted) onRefresh()
    }, pollMs)

    return () => {
      isMounted = false
      clearInterval(intervalId)
      ws.close()
    }
  }, [onRefresh, pollMs])

  return isLive
}
