'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTheme } from 'next-themes'
import { ControlIcon } from '@/components/ui/control-icon'

function shouldSkipViewTransition() {
  if (typeof document.startViewTransition !== 'function') return true
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
  return false
}

function getTransitionOrigin(
  event: React.MouseEvent<HTMLButtonElement>,
  button: HTMLButtonElement,
) {
  const vv = window.visualViewport
  const viewportW = vv?.width ?? window.innerWidth
  const viewportH = vv?.height ?? window.innerHeight
  const offsetX = vv?.offsetLeft ?? 0
  const offsetY = vv?.offsetTop ?? 0

  // Pointer coords reflect where the user tapped; adjust for mobile browser chrome
  let cx = event.clientX - offsetX
  let cy = event.clientY - offsetY

  if (!Number.isFinite(cx) || !Number.isFinite(cy) || (cx === 0 && cy === 0)) {
    const { top, left, width, height } = button.getBoundingClientRect()
    cx = left + width / 2 - offsetX
    cy = top + height / 2 - offsetY
  }

  return {
    cxPct: (cx / viewportW) * 100,
    cyPct: (cy / viewportH) * 100,
  }
}

/**
 * Theme toggle using the View Transitions API: the other theme opens as a
 * circle from the button. `cell` is an icon in the navbar, `row` a labelled
 * row in its menu.
 */
export function AnimatedThemeToggle({ variant }: { variant: 'cell' | 'row' }) {
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { setMounted(true) }, [])

  const toggleTheme = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    const button = buttonRef.current
    if (!button) return

    const isDark = resolvedTheme === 'dark'
    const { cxPct, cyPct } = getTransitionOrigin(event, button)

    const applyTheme = () => {
      document.documentElement.classList.toggle('dark')
      setTheme(isDark ? 'light' : 'dark')
    }

    if (shouldSkipViewTransition()) {
      applyTheme()
      return
    }

    const root = document.documentElement
    root.dataset.themeVt = 'active'
    root.style.setProperty('--vt-duration', '500ms')
    root.style.setProperty('--vt-cx', `${cxPct}%`)
    root.style.setProperty('--vt-cy', `${cyPct}%`)

    const cleanup = () => {
      delete root.dataset.themeVt
      root.style.removeProperty('--vt-duration')
      root.style.removeProperty('--vt-cx')
      root.style.removeProperty('--vt-cy')
    }

    const transition = document.startViewTransition(() => {
      flushSync(applyTheme)
    })

    transition.finished.finally(cleanup)
  }, [resolvedTheme, setTheme])

  // The theme is only known in the browser. Until then the button keeps its
  // place but is not shown, so nothing shifts and no wrong label is read out.
  const isDark = mounted && resolvedTheme === 'dark'

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggleTheme}
      className={`theme-${variant}`}
      style={mounted ? undefined : { visibility: 'hidden' }}
    >
      <ControlIcon name={isDark ? 'sun' : 'moon'} />
      <span className={variant === 'cell' ? 'sr-only' : undefined}>
        {isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      </span>
    </button>
  )
}
