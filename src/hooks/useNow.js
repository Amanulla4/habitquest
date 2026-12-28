import { useEffect, useState } from 'react'


/* The current time, updated every second while active. */

export function useNow(isActive) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!isActive) {
      return undefined
    }

    const update = () => setNow(new Date())
    const first = setTimeout(update, 0)
    const timer = setInterval(update, 1000)

    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [isActive])

  return now
}
