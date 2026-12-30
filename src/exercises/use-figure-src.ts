import { useEffect, useState } from 'react'
import { readStoredTheme } from '@/theme/use-theme'
import { repainted, type MuscleColors } from './figure-colors'
import { figurePaintOf, figureUrl } from './figure-url'

/** Repainted figures as image addresses, by file and colour: a figure shown twice is fetched and painted once. */
const painted = new Map<string, string>()
const loading = new Map<string, Promise<string>>()

const keyOf = (url: string, paint: MuscleColors) => `${url} ${paint.primary}`

/** The file's text in the theme's colours, as an address an `<img>` can show. The plain file when it cannot be read. */
function paintFigure(url: string, paint: MuscleColors): Promise<string> {
  const key = keyOf(url, paint)
  const running = loading.get(key)
  if (running) return running
  const run = fetch(url)
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error(`Figure ${url}: ${response.status}`))))
    .then((svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(repainted(svg, paint))}`)
    // Offline without the file, or a broken answer: the built green is better than no drawing.
    .catch(() => url)
    .then((src) => {
      if (src !== url) painted.set(key, src)
      loading.delete(key)
      return src
    })
  loading.set(key, run)
  return run
}

/**
 * What to put in the `src` of the figure of an exercise. The files are built in the default theme's
 * green and shown as they are there. In a theme with another accent the file is read and its muscle
 * colours swapped, so the figure matches the muscle map; until that is done the answer is `undefined`
 * and the caller keeps the room free.
 */
export function useFigureSrc(exerciseId: string): string | undefined {
  const theme = readStoredTheme()
  const url = figureUrl(exerciseId)
  const paint = figurePaintOf(theme)
  const key = paint ? keyOf(url, paint) : url
  const [loaded, setLoaded] = useState<{ key: string; src: string }>()

  useEffect(() => {
    if (!paint || painted.has(key)) return
    let isCurrent = true
    void paintFigure(url, paint).then((src) => {
      if (isCurrent) setLoaded({ key, src })
    })
    return () => {
      isCurrent = false
    }
  }, [key, url, paint])

  if (!paint) return url
  return painted.get(key) ?? (loaded?.key === key ? loaded.src : undefined)
}

/** Forgets every repainted figure: for tests. */
export function clearPaintedFigures(): void {
  painted.clear()
  loading.clear()
}
