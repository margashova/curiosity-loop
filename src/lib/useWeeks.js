import { useCallback, useEffect, useState } from 'react'
import { fetchWeeks } from './weeks'

export function useWeeks(limit) {
  const [state, setState] = useState({ weeks: [], loading: true, error: null })

  const load = useCallback(() => {
    setState(prev => ({ ...prev, loading: true, error: null }))
    fetchWeeks({ limit })
      .then(weeks => setState({ weeks, loading: false, error: null }))
      .catch(error => setState({ weeks: [], loading: false, error: error.message }))
  }, [limit])

  useEffect(load, [load])
  return { ...state, reload: load }
}
