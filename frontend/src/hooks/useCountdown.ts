import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Countdown driven by a server-provided end time, not a client-side
 * decrement loop — so a page refresh or clock drift cannot extend the
 * candidate's time. `onExpire` fires once when the deadline passes.
 */
export function useCountdown(serverEndTimeIso: string | null, onExpire: () => void) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0)
  const expiredRef = useRef(false)

  const compute = useCallback(() => {
    if (!serverEndTimeIso) return 0
    const end = new Date(serverEndTimeIso).getTime()
    const now = Date.now()
    return Math.max(0, Math.floor((end - now) / 1000))
  }, [serverEndTimeIso])

  useEffect(() => {
    expiredRef.current = false
    setSecondsRemaining(compute())

    const interval = setInterval(() => {
      const remaining = compute()
      setSecondsRemaining(remaining)
      if (remaining <= 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpire()
      }
    }, 1000)

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverEndTimeIso])

  const minutes = Math.floor(secondsRemaining / 60)
  const seconds = secondsRemaining % 60
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  return { secondsRemaining, formatted }
}
