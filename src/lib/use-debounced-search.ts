import { useEffect, useState, type FormEvent } from 'react'

/** Search text that applies itself shortly after typing stops, or at once on Enter. `setPage` goes back to page 1 when it changes. */
export function useDebouncedSearch(setPage: (page: number) => void) {
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    if (input.trim() === keyword) return
    const timer = setTimeout(() => { setKeyword(input.trim()); setPage(1) }, 300)
    return () => clearTimeout(timer)
  }, [input, keyword, setPage])

  function apply(value: string) {
    setInput(value)
    setKeyword(value.trim())
    setPage(1)
  }

  return {
    input,
    setInput,
    keyword,
    clear: () => apply(''),
    submit: (event: FormEvent) => { event.preventDefault(); apply(input) },
  }
}
