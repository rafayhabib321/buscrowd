import { useEffect, useRef, useState } from 'react'

// A number that counts up to its value (and from the old value when it changes).
// Text such as "…" while loading is shown as it is.
export default function CountUp({ value, duration = 700 }) {
  const numeric = typeof value === 'number'
  const [shown, setShown] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    if (!numeric) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const begin = from.current
    const total = reduce ? 1 : duration
    let frame
    const step = (time) => {
      const k = Math.min(1, (time - start) / total)
      const eased = 1 - (1 - k) ** 3
      const next = Math.round(begin + (value - begin) * eased)
      from.current = next
      setShown(next)
      if (k < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, numeric, duration])

  return <>{numeric ? shown : value}</>
}
