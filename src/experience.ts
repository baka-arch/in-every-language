import { assemble, renderer, type Word, type View } from './portrait'
type Point = { x: number; y: number }
export type Tip = Point & { word: Word }
export type Control = 'reset' | 'plus' | 'minus' | 'play' | 'skip' | 'note'
const limit = (n: number, l: number, r: number) => Math.max(l, Math.min(r, n))
const smooth = (n: number) => {
  n = limit(n, 0, 1)
  return n * n * (3 - 2 * n)
}
let pending: ReturnType<typeof assemble>
export function start(
  c: HTMLCanvasElement,
  status: (playing: boolean, zoom: number) => void,
  show: (tip: Tip | null) => void,
) {
  const events = new AbortController(),
    on = { signal: events.signal }
  let frame = 0
  let command = (_action: Control) => {}
  pending ??= assemble()
  pending.then((scene) => {
    if (events.signal.aborted) return
    const paint = renderer(c, scene)
    c.dataset.count = String(scene.words.length)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let play = !reduced && !sessionStorage.getItem('seen'),
      elapsed = 0
    let ratio = 1,
      fit = 1,
      cy = 0,
      z = 1,
      goal = 1
    let center = { x: 425, y: 666 },
      anchor = { x: 0, y: 0 },
      speed = { x: 0, y: 0 }
    let view: View = { ...center, s: 1 },
      dirty = true
    const width = () => c.clientWidth,
      height = () => c.clientHeight
    const point = (x: number, y: number) => ({
      x: view.x + ((x - width() / 2) * (c.width / width())) / view.s,
      y: view.y + ((y - height() / 2) * (c.width / width())) / view.s,
    })
    function resize() {
      ratio = Math.min(
        Math.max(devicePixelRatio, 1.85),
        3,
        Math.sqrt(4800000 / (width() * height())),
      )
      c.width = Math.round(width() * ratio)
      c.height = Math.round(height() * ratio)
      fit = Math.min(
        width() / 800,
        (height() * (width() <= 700 ? 0.61 : 0.756)) / 858,
      )
      cy = height() * (width() <= 700 ? 0.435 : 0.424)
      dirty = true
      show(null)
      id = 0
    }
    window.addEventListener('resize', resize, on)
    const touches = new Map<number, Point>()
    let cursor = { x: -1e4, y: -1e4 },
      heat = 0,
      until = 0,
      hover = false,
      id = 0,
      lastTap = 0,
      tapPos = cursor,
      down = cursor,
      drag = false,
      lastMove = 0
    resize()
    let note = 0
    function clear() {
      id = 0
      show(null)
      dirty = true
    }
    function discover() {
      const p = point(cursor.x, cursor.y)
      const word = scene.words.find(
        (w) =>
          p.x >= w.x &&
          p.x <= w.x + w.w &&
          p.y >= w.y - 0.22 &&
          p.y <= w.y + w.h + 0.22,
      )
      if ((word?.id ?? 0) === id) return
      if (!word) {
        clear()
        return
      }
      id = word.id
      dirty = true
      show({
        word,
        x:
          ((word.x + word.w / 2 - view.x) * view.s) / (c.width / width()) +
          width() / 2,
        y: ((word.y - view.y) * view.s) / (c.width / width()) + height() / 2,
      })
    }
    function stop() {
      play = false
      elapsed = 15
      lastTap = 0
      sessionStorage.setItem('seen', '1')
      z = goal = 1
      center = { x: 425, y: 666 }
      speed = { x: 0, y: 0 }
      clear()
      status(false, z)
    }
    function zoom(target: number, x = width() / 2, y = height() / 2) {
      if (play) stop()
      goal = limit(target, 1, Math.max(65, 36 / fit))
      anchor = { x, y }
      speed = { x: 0, y: 0 }
      clear()
    }
    function pan(dx: number, dy: number) {
      center.x -= dx / (z * fit)
      center.y -= dy / (z * fit)
      dirty = true
    }
    command = (action) => {
      if (action === 'play') {
        stop()
        play = true
        elapsed = 0
        status(true, 1)
      } else if (action === 'skip' || action === 'reset') stop()
      else if (action === 'note') {
        const list = scene.words.filter((w) => w.data.message)
        const w = list[note++ % list.length]
        stop()
        z = goal = Math.min(34 / fit, (width() * 0.71) / w.w / fit)
        center = { x: w.x + w.w / 2, y: w.y + w.h / 2 }
        cursor = { x: width() / 2, y: cy - (w.h / 2) * z * fit }
        until = performance.now() + 1400
        id = w.id
        show({ ...cursor, word: w })
      } else zoom(goal * (action === 'plus' ? 2.4 : 1 / 2.4), width() / 2, cy)
    }
    function glow(e: PointerEvent) {
      dirty = true
      cursor = { x: e.clientX, y: e.clientY }
      hover = e.pointerType === 'mouse'
      until = performance.now() + 670
    }
    const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
    const mid = (a: Point, b: Point) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    })
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        zoom(
          goal *
            Math.exp(
              -limit(
                e.deltaY * (e.deltaMode ? 16 : 1) * (e.ctrlKey ? 0.01 : 0.0025),
                -0.95,
                0.95,
              ),
            ),
          e.clientX,
          e.clientY,
        )
      },
      { ...on, passive: false },
    )
    c.addEventListener(
      'pointerdown',
      (e) => {
        if (play) return
        c.setPointerCapture(e.pointerId)
        glow(e)
        clear()
        speed = { x: 0, y: 0 }
        down = cursor
        touches.set(e.pointerId, cursor)
        drag = touches.size > 1
        lastMove = e.timeStamp
      },
      on,
    )
    c.addEventListener(
      'pointermove',
      (e) => {
        if (play) return
        glow(e)
        const old = touches.get(e.pointerId)
        if (!old) {
          if (hover && z * fit > 4.5 && z === goal) discover()
          return
        }
        if (dist(cursor, down) > 4) drag = true
        const other = [...touches.entries()].find(
          ([k]) => k !== e.pointerId,
        )?.[1]
        touches.set(e.pointerId, cursor)
        if (other) {
          const a = mid(old, other),
            b = mid(cursor, other)
          const next = limit(
            (z * dist(cursor, other)) / Math.max(1, dist(old, other)),
            1,
            Math.max(65, 36 / fit),
          )
          pan(
            ((b.x - a.x) * z) / next - (a.x - width() / 2) * (1 - z / next),
            ((b.y - a.y) * z) / next - (a.y - cy) * (1 - z / next),
          )
          goal = z = next
          speed = { x: 0, y: 0 }
        } else if (drag) {
          const dx = cursor.x - old.x,
            dy = cursor.y - old.y
          pan(dx, dy)
          const dt = Math.max(9, e.timeStamp - lastMove)
          speed = { x: dx / dt, y: dy / dt }
          goal = z
        }
        lastMove = e.timeStamp
      },
      on,
    )
    c.addEventListener(
      'pointerup',
      (e) => {
        if (!touches.delete(e.pointerId)) return
        if (e.timeStamp - lastMove > 65 || reduced) speed = { x: 0, y: 0 }
        if (!drag) {
          if (
            lastTap &&
            e.timeStamp - lastTap < 410 &&
            dist(tapPos, cursor) < 30
          ) {
            zoom(z * fit > 12 ? 1 : 14 / fit, cursor.x, cursor.y)
            lastTap = 0
          } else {
            lastTap = e.timeStamp
            tapPos = cursor
            if (z * fit > 4.5) discover()
          }
        }
      },
      on,
    )
    c.addEventListener(
      'pointercancel',
      (e) => {
        touches.delete(e.pointerId)
        speed = { x: 0, y: 0 }
      },
      on,
    )
    c.addEventListener(
      'pointerleave',
      (e) => {
        hover = false
        if (e.pointerType === 'mouse') clear()
      },
      on,
    )
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' || e.key === '0') stop()
        if (e.key === '+' || e.key === '=') command('plus')
        if (e.key === '-') command('minus')
      },
      on,
    )
    let previous = performance.now(),
      lastZoom = 0
    status(play, z)
    function tick(now: number) {
      const dt = Math.max(0, now - previous)
      previous = now
      if (play) {
        elapsed += dt / 1000
        const q = smooth((elapsed - 1) / 13)
        z = Math.pow(Math.min(48, width() / 29) / fit, 1 - q)
        center = {
          x: 308 + 117 * smooth((q - 0.31) / 0.69),
          y: 575 + 91 * smooth((q - 0.32) / 0.68),
        }
        dirty = true
        if (elapsed >= 14) stop()
      } else if (z !== goal) {
        const next =
          Math.abs(z - goal) < 0.002 || reduced
            ? goal
            : z + (goal - z) * (1 - Math.exp(-dt / 88))
        pan(
          -(anchor.x - width() / 2) * (1 - z / next),
          -(anchor.y - cy) * (1 - z / next),
        )
        z = next
      }
      if (!touches.size && Math.hypot(speed.x, speed.y) > 0.014) {
        const f = Math.exp(-dt / 130)
        speed.x *= f
        speed.y *= f
        pan(speed.x * dt, speed.y * dt)
      }
      if (!play) {
        const dx = 398 * (1 - 1 / z),
          dy = 427 * (1 - 1 / z)
        center.x = limit(center.x, 425 - dx, 425 + dx)
        center.y = limit(center.y, 666 - dy, 666 + dy)
        if (lastZoom !== z) {
          status(false, z)
          lastZoom = z
        }
      }
      const target = !play && (hover || now < until) ? 1 : 0
      if (heat !== target) {
        heat += (target - heat) * (1 - Math.exp(-dt / (target ? 68 : 300)))
        if (Math.abs(heat - target) < 0.005) heat = target
        dirty = true
      }
      if (dirty) {
        // Large lettering needs fewer physical pixels than the miniature portrait.
        const density = z * fit > 6 ? Math.min(ratio, 1.45) : ratio
        const targetWidth = Math.round(width() * density)
        if (c.width !== targetWidth) {
          c.width = targetWidth
          c.height = Math.round(height() * density)
        }
        view = {
          x: center.x,
          y: center.y + (height() / 2 - cy) / fit / z,
          s: z * fit * density,
        }
        const p = point(cursor.x, cursor.y)
        paint(view, p.x, p.y, heat, id, play ? elapsed / 6 : 1)
        dirty = false
        c.dataset.zoom = z.toFixed(2)
      }
      frame = requestAnimationFrame(tick)
    }
    document.addEventListener(
      'visibilitychange',
      () => {
        cancelAnimationFrame(frame)
        if (!document.hidden) {
          previous = performance.now()
          frame = requestAnimationFrame(tick)
        }
      },
      on,
    )
    frame = requestAnimationFrame(tick)
  })
  return {
    run: (action: Control) => command(action),
    destroy: () => {
      events.abort()
      cancelAnimationFrame(frame)
    },
  }
}
