import { useCallback, useEffect, useRef, useState } from 'react'

// Runs an async function and tracks loading / error / data.
// With `refreshMs` it re-runs quietly in the background (auto-refresh polling),
// without flashing the loading state or throwing away data already on screen.
export function useAsync(fn, deps = [], { refreshMs } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const fnRef = useRef(fn)
  const latest = useRef(0)

  useEffect(() => {
    fnRef.current = fn
  })

  const run = useCallback(async (silent) => {
    const id = ++latest.current
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fnRef.current()
      if (id === latest.current) setState({ data, error: null, loading: false })
    } catch (error) {
      if (id !== latest.current) return
      setState((s) => (silent && s.data ? s : { data: null, error, loading: false }))
    }
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    run(false)
    return () => {
      latest.current += 1
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    if (!refreshMs) return undefined
    const timer = setInterval(() => run(true), refreshMs)
    return () => clearInterval(timer)
  }, [refreshMs, run])

  const reload = useCallback(() => run(false), [run])
  return { ...state, reload }
}
