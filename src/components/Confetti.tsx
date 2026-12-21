import { useEffect, useRef } from 'react'

const COLORS = ['#ffd23f', '#ff5a4e', '#2fbf5b', '#ffffff', '#ff8a3d', '#17324d']

/** Confetti bij het klaar-scherm. Uit bij `prefers-reduced-motion`. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = devicePixelRatio
    const w = (canvas.width = innerWidth * dpr)
    const h = (canvas.height = innerHeight * dpr)
    const pieces = Array.from({ length: 160 }, () => ({
      x: Math.random() * w,
      y: -Math.random() * h * 0.5,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 5,
      r: Math.random() * 6.3,
      s: (6 + Math.random() * 8) * dpr,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
    }))
    let frame = 0
    let raf = 0
    const step = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of pieces) {
        p.x += p.vx
        p.y += p.vy * dpr
        p.r += 0.1
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.r)
        ctx.fillStyle = p.c
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2)
        ctx.restore()
      }
      if (++frame < 200) raf = requestAnimationFrame(step)
      else ctx.clearRect(0, 0, w, h)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-10 h-full w-full" aria-hidden="true" />
}
