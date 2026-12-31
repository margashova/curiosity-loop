import { useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'

const LOOP = 'M77 24.5 C69 15.5 59 12 49 12 C27.5 12 12.5 29 12.5 50 C12.5 71.5 29 87 49.5 86.5 C69 86 80 71 76.5 59 C74.8 51.2 67.6 46.8 60.4 47.3 C52.8 47.9 47.5 53.5 47.5 61.5 C47.5 70 54.9 75.4 64.5 75.4 C73.1 75.4 82.5 71.5 90.5 64'

// Roughens edges so stamps look hand-drawn.
export function CrayonFilter() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <filter id="crayon-edge">
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="8" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3" />
      </filter>
    </svg>
  )
}

export function LoopMark({ size }) {
  return (
    <svg viewBox="6 4 91 91" width={size} height={size} aria-hidden="true">
      <path d={LOOP} fill="none" stroke="currentColor" strokeWidth="8.5" strokeLinecap="round" />
    </svg>
  )
}

export function Underline() {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 10" preserveAspectRatio="none">
      <path className="stroke" pathLength="1" d="M2 6 C20 2 34 9 50 5 C62 2 70 4 78 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Tick() {
  return (
    <svg className="mark" aria-hidden="true" width="30" height="26" viewBox="0 0 30 26">
      <path className="stroke" pathLength="1" d="M3 14 C7 17 9 20 11 23 C15 14 20 8 28 3" fill="none" stroke="var(--tick)" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  )
}

export function Cross() {
  return (
    <svg className="mark" aria-hidden="true" width="26" height="26" viewBox="0 0 26 26">
      <path className="stroke" pathLength="1" d="M4 4 C10 10 16 16 22 22 M22 3 C16 10 9 16 3 23" fill="none" stroke="var(--stamp)" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  )
}

export function Stamp({ correct, total, size, tilt }) {
  return (
    <div
      className={`stamp display ${size}`}
      role="img"
      aria-label={`${correct} of ${total} right`}
      style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined, filter: 'url(#crayon-edge)' }}
    >
      {correct}/{total}
    </div>
  )
}

const GROUNDS = {
  home: { pattern: 'ruled' },
  history: { pattern: 'squared', line: '#FFF3CF', width: 18 },
  question: { pattern: 'ruled' },
  score: { pattern: 'ruled', line: '#FFE3A0', width: 22 },
  topics: { pattern: 'ruled' },
}

// The page's paper. Drawn on .app, behind the content, whichever view asks for it.
export function Backdrop({ ground }) {
  const { pattern, line, width } = GROUNDS[ground]

  useLayoutEffect(() => {
    document.body.style.backgroundColor = `var(--ground-${ground})`
  }, [ground])

  const app = document.querySelector('.app')
  if (!app) return null
  return createPortal(
    <div key={ground} className={`backdrop ${pattern}`} aria-hidden="true">
      {line && (
        <svg viewBox="0 0 1280 860" preserveAspectRatio="xMidYMin slice">
          <defs>
            <filter id="crayon" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="d" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -8 5" result="g" />
              <feComposite in="d" in2="g" operator="in" />
            </filter>
          </defs>
          <path
            className="line" pathLength="1" filter="url(#crayon)" fill="none"
            stroke={line} strokeWidth={width} strokeLinecap="round"
            d="M-60 700 C 180 760 420 640 560 470 C 700 300 860 130 1010 190 C 1150 250 1090 470 930 450 C 760 428 800 170 1000 90 C 1120 42 1240 60 1360 130"
          />
        </svg>
      )}
    </div>,
    app
  )
}
