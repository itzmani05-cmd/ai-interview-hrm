import { useEffect, useRef } from 'react'

/**
 * Best-effort browser-level proctoring signal.
 *
 * IMPORTANT / honest limitation: standard browser JavaScript cannot reliably
 * detect Alt+Tab to a non-browser app, a second monitor/device, or OS-level
 * split screen. This hook detects what the Fullscreen, Page Visibility and
 * window focus/blur APIs can actually see: the tab losing visibility/focus
 * or the browser exiting fullscreen. For environments that need stronger
 * guarantees, a managed-device Electron kiosk build would be required —
 * that is out of scope for this web build.
 */
export function useViolationMonitor(active: boolean, onViolation: (type: string) => void) {
  const lastTriggerRef = useRef(0)

  useEffect(() => {
    if (!active) return

    const trigger = (type: string) => {
      const now = Date.now()
      // Debounce: the various listeners can fire together for one real event.
      if (now - lastTriggerRef.current < 1500) return
      lastTriggerRef.current = now
      onViolation(type)
    }

    const handleVisibilityChange = () => {
      if (document.hidden) trigger('TAB_HIDDEN')
    }
    const handleBlur = () => trigger('WINDOW_BLUR')
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) trigger('FULLSCREEN_EXIT')
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [active, onViolation])
}

/**
 * Puts the whole page in full screen, so it lasts across route changes. Browsers only allow this
 * from a click. If it is refused or unsupported (iPhones), the assessment goes ahead without it.
 */
export async function requestFullscreen() {
  if (document.fullscreenElement) return
  try {
    await document.documentElement.requestFullscreen?.()
  } catch {
    // Refused by the browser or the user.
  }
}

export async function exitFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) {
    await document.exitFullscreen()
  }
}
