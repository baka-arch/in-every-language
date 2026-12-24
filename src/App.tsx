import { useEffect, useRef, useState } from 'react'
import {
  CircleHelp,
  Plus,
  Minus,
  Scan,
  RotateCcw,
  SkipForward,
  Mouse,
  Move,
  Sparkles,
  X,
  Heart,
  ZoomIn,
} from 'lucide-react'
import { start, type Tip, type Control } from './experience'
import './App.css'

function Sky() {
  return (
    <div className="sky">
      {Array.from({ length: 240 }, (_, i) => {
        const n = (p: number) => Math.abs(Math.sin(p * 157.63) * 215.35) % 1
        return (
          <i
            key={i}
            style={{
              left: n(i) * 100 + '%',
              top: n(i + 777) * 100 + '%',
              opacity: 0.13 + n(i + 13) * 0.64,
              width: 0.65 + 2 * n(i + 375) ** 4,
              animationDelay: -i * 0.34 + 's',
            }}
          />
        )
      })}
    </div>
  )
}
function Constellation() {
  return (
    <svg className="orbit" viewBox="0 0 800 700" fill="none">
      <defs>
        <linearGradient id="edge" x2="0" y2="1">
          <stop stopColor="#ecb466" stopOpacity="0" />
          <stop offset=".27" stopColor="#efba72" stopOpacity=".46" />
          <stop offset=".7" stopColor="#f6b566" stopOpacity=".32" />
          <stop offset="1" stopColor="#ffd394" stopOpacity="0" />
        </linearGradient>
        <path
          id="star"
          d="M0 -16 Q1 -1 10 0 Q1 1 0 16 Q-1 1 -10 0 Q-1 -1 0 -16"
          fill="#ffda99"
        />
      </defs>
      <g stroke="url(#edge)" strokeWidth=".7">
        <ellipse
          cx="400"
          cy="345"
          rx="294"
          ry="310"
          transform="rotate(-28 400 345)"
        />
        <ellipse
          cx="400"
          cy="345"
          rx="315"
          ry="290"
          transform="rotate(-36 400 345)"
          strokeDasharray="1 5"
        />
      </g>
      {[
        [108, 273, 0.9],
        [144, 190, 0.44],
        [669, 236, 0.6],
        [699, 387, 1],
        [191, 550, 0.54],
        [641, 523, 0.38],
        [223, 100, 0.37],
        [581, 102, 0.76],
        [84, 302, 0.29],
        [724, 366, 0.32],
      ].map(([x, y, k]) => (
        <use
          key={x}
          href="#star"
          transform={`translate(${x} ${y}) scale(${k})`}
        />
      ))}
    </svg>
  )
}
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    controls = useRef<ReturnType<typeof start> | null>(null),
    dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlay] = useState(
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
        !sessionStorage.getItem('seen'),
    ),
    [zoom, setZoom] = useState(1),
    [tip, setTip] = useState<Tip | null>(null)
  useEffect(() => {
    const api = start(
      canvas.current!,
      (play, z) => {
        setPlay(play)
        setZoom(z)
      },
      setTip,
    )
    controls.current = api
    return api.destroy
  }, [])
  const run = (action: Control) => controls.current?.run(action)
  const wide = !playing && zoom < 1.26
  return (
    <main className={playing ? 'intro' : wide ? 'wide' : 'near'}>
      <Sky />
      <Constellation />
      <canvas
        ref={canvas}
        aria-label="A portrait made of love letters in 60 languages"
      />
      <header>
        <div className="signature">
          <svg
            width="42"
            height="42"
            viewBox="0 0 44 44"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          >
            <path d="M23 37C17 27 0 22 6 12 10 5 19 10 21 19 24 6 37 1 38 11 39 20 22 34 15 39M22 21C19 14 12 10 9 15 6 21 18 28 23 37" />
          </svg>
          For you
        </div>
        <div className="actions">
          <button onClick={() => run(playing ? 'skip' : 'play')}>
            {playing ? <SkipForward /> : <RotateCcw />}
            {playing ? 'Skip intro' : 'Replay intro'}
          </button>
          <button
            className="help"
            aria-label="How to explore"
            onClick={() => dialog.current?.showModal()}
          >
            <CircleHelp />
          </button>
        </div>
      </header>
      {!playing && (
        <aside>
          {(
            [
              ['plus', 'Zoom in', Plus],
              ['minus', 'Zoom out', Minus],
              ['reset', 'Reset view', Scan],
            ] as const
          ).map(([a, label, Icon]) => (
            <button
              key={a}
              title={label}
              aria-label={label}
              onClick={() => run(a)}
            >
              <Icon />
            </button>
          ))}
        </aside>
      )}
      <footer>
        <h1>
          <span>
            I love you <em>in every language.</em>
          </span>
        </h1>
        <div className="hints">
          <span>
            <Mouse />
            Scroll to zoom
          </span>
          <span>
            <ZoomIn />
            Pinch to zoom
          </span>
          <span>
            <Move />
            Drag to pan
          </span>
          <span>
            <Sparkles />
            <b>Hover</b>
            <b>Tap</b> to discover
          </span>
        </div>
      </footer>
      {tip && (
        <div
          role="tooltip"
          key={tip.word.id}
          style={{
            left: Math.max(135, Math.min(innerWidth - 135, tip.x)),
            top: tip.y < 190 ? tip.y + 70 : tip.y - 17,
            transform: tip.y < 190 ? '' : 'translateY(-100%)',
          }}
        >
          {tip.word.data.message ? (
            <>
              <Heart />
              <em>{tip.word.data.message}</em>
            </>
          ) : (
            <>
              <strong
                dir={tip.word.data.direction}
                style={{ fontFamily: tip.word.data.family }}
              >
                {tip.word.data.text}
              </strong>
              <small>
                {tip.word.data.language}
                {tip.word.data.usage ? ' · ' + tip.word.data.usage : ''}
              </small>
              {tip.word.data.meaning}
            </>
          )}
        </div>
      )}
      <dialog ref={dialog}>
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <Sparkles />
        <h2>Look a little closer</h2>
        <p>
          Move a finger or your cursor across the portrait to light up the
          words. Pinch, scroll or double-tap to zoom, then drag to move.
        </p>
        <p>
          Hover or tap a phrase to see its meaning. Three rose-gold notes are
          tucked near your eyes and smile.
        </p>
        <button
          onClick={() => {
            dialog.current?.close()
            run('note')
          }}
        >
          <Heart />
          Find a hidden note
        </button>
      </dialog>
    </main>
  )
}
export default App
