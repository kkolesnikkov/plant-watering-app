import { useEffect, useMemo, useRef, useState } from 'react'

type DriftingImage = {
  src: string
  x: number
  y: number
  phase: number
  speedX: number
  speedY: number
  ampX: number
  ampY: number
}

type Props = {
  images: string[]
}

export function DriftingGallery({ images }: Props) {
  const [pos, setPos] = useState(0)
  const rafRef = useRef(0)

  const items: DriftingImage[] = useMemo(() => {
    return images.map((src) => {
      const phase = Math.random() * Math.PI * 2
      return {
        src,
        x: Math.random() * 90 + 5,
        y: Math.random() * 90 + 5,
        phase,
        speedX: (Math.random() - 0.5) * 2,
        speedY: (Math.random() - 0.5) * 2,
        ampX: 30 + Math.random() * 40,
        ampY: 20 + Math.random() * 30,
      }
    })
  }, [images])

  useEffect(() => {
    let t = performance.now()

    function tick() {
      const now = performance.now()
      const elapsed = now - t
      t = now
      setPos((p) => p + elapsed)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  return (
    <div className="drift-gallery">
      {items.map((item, i) => {
        const s = pos * 0.001 // seconds
        const drift = Math.sin(s * item.speedX + item.phase) * item.ampX
        const driftY = Math.cos(s * item.speedY + item.phase) * item.ampY

        return (
          <div
            key={i}
            className="drift-gallery__item"
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              transform: `translate(calc(-50% + ${drift}px), calc(-50% + ${driftY}px))`,
            }}
          >
            <img src={item.src} alt="" />
          </div>
        )
      })}
    </div>
  )
}
