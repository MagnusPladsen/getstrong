import { useEffect, useRef } from 'react'

/** Keeps a CSS variable on <html> equal to the element's height, so fixed bars can stack and pages can pad for them. */
export function usePublishedHeight<T extends HTMLElement>(variableName: string) {
  const elementRef = useRef<T>(null)
  useEffect(() => {
    const root = document.documentElement
    const element = elementRef.current
    const publishHeight = () => root.style.setProperty(variableName, `${element?.offsetHeight ?? 0}px`)
    publishHeight()
    const observer = typeof ResizeObserver === 'undefined' || !element ? undefined : new ResizeObserver(publishHeight)
    if (element) observer?.observe(element)
    return () => {
      observer?.disconnect()
      root.style.removeProperty(variableName)
    }
  }, [variableName])
  return elementRef
}
