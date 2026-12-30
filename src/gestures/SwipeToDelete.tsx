import { Trash2, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

const DIRECTION_LOCK_PX = 8
const COMMIT_FRACTION = 0.4
const MAX_COMMIT_PX = 150
const FLICK_PX_PER_MS = 0.6
const FLICK_MIN_PX = 56
const LABEL_MIN_PX = 96
const SETTLE_MS = 180
const FALLBACK_WIDTH_PX = 320
const STUCK_RESET_MS = 2500

interface Drag {
  pointerId: number
  startX: number
  startY: number
  lastX: number
  lastTime: number
  velocity: number
  mode: 'undecided' | 'swiping' | 'ignored'
  isPastCommit: boolean
}

interface SwipeToDeleteProps {
  /** Runs once the row has been swiped away. Resolve `false` to bring the row back (e.g. a cancelled confirm). */
  onDelete: () => void | boolean | Promise<void | boolean>
  /** Word shown in the red area, e.g. "Delete". */
  label: string
  children: ReactNode
  /** Classes for the outer box: rounding, borders, background. */
  className?: string
  isDisabled?: boolean
  /** Icon in the revealed area. A bin unless the swipe does something milder, such as archiving. */
  icon?: LucideIcon
  as?: 'div' | 'li'
  role?: string
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * A row you drag left to delete. The space it leaves turns red as you go; past the tipping point it reads
 * "Delete" in full red, and letting go there removes the row. Always pair it with a button or menu that
 * deletes too, for people who don't swipe.
 */
export function SwipeToDelete({ onDelete, label, children, className, isDisabled = false, as: Tag = 'div', role, icon: Icon = Trash2 }: SwipeToDeleteProps) {
  const boxRef = useRef<HTMLDivElement & HTMLLIElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const revealRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const dragRef = useRef<Drag>(undefined)
  const didSwipeRef = useRef(false)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  function commitDistance(): number {
    const width = boxRef.current?.offsetWidth || FALLBACK_WIDTH_PX
    return Math.min(width * COMMIT_FRACTION, MAX_COMMIT_PX)
  }

  function paint(offsetPx: number, isAnimated: boolean) {
    const content = contentRef.current
    const reveal = revealRef.current
    if (!content || !reveal) return
    const distance = Math.max(0, -offsetPx)
    const progress = Math.min(1, distance / commitDistance())
    const transition = isAnimated && !prefersReducedMotion() ? `${SETTLE_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : ''
    content.style.transition = transition && `transform ${transition}`
    content.style.transform = distance === 0 ? '' : `translate3d(${-distance}px, 0, 0)`
    reveal.style.transition = transition && `width ${transition}, background-color ${transition}`
    reveal.style.width = `${distance}px`
    reveal.style.visibility = distance === 0 && !isAnimated ? 'hidden' : 'visible'
    reveal.style.backgroundColor = `color-mix(in srgb, var(--destructive) ${Math.round(progress * 100)}%, var(--muted))`
    reveal.dataset.armed = progress >= 1 ? 'true' : 'false'
    if (labelRef.current) labelRef.current.style.opacity = distance >= LABEL_MIN_PX ? String(0.5 + progress * 0.5) : '0'
  }

  function reset(isAnimated = true) {
    const box = boxRef.current
    if (box) {
      box.style.transition = ''
      box.style.height = ''
      box.style.opacity = ''
    }
    paint(0, isAnimated)
    if (isAnimated) setTimeout(() => isMountedRef.current && paint(0, false), SETTLE_MS)
  }

  function collapse() {
    const box = boxRef.current
    if (!box || prefersReducedMotion()) return
    box.style.height = `${box.offsetHeight}px`
    void box.offsetHeight
    box.style.transition = `height ${SETTLE_MS}ms ease-out, opacity ${SETTLE_MS}ms ease-out`
    box.style.height = '0px'
    box.style.opacity = '0'
  }

  async function commit() {
    const width = boxRef.current?.offsetWidth || FALLBACK_WIDTH_PX
    paint(-width, true)
    let isDeleted = true
    try {
      isDeleted = (await onDelete()) !== false
    } catch (error) {
      isDeleted = false
      console.error('Swipe delete failed', error)
    }
    if (!isMountedRef.current) return
    if (!isDeleted) return reset()
    collapse()
    setTimeout(() => isMountedRef.current && reset(false), STUCK_RESET_MS)
  }

  function handlePointerDown(event: PointerEvent) {
    didSwipeRef.current = false
    if (isDisabled || event.pointerType === 'mouse' || !event.isPrimary) return
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      mode: 'undecided',
      isPastCommit: false,
    }
  }

  function handlePointerMove(event: PointerEvent) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || drag.mode === 'ignored') return
    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY
    if (drag.mode === 'undecided') {
      if (Math.abs(deltaX) < DIRECTION_LOCK_PX && Math.abs(deltaY) < DIRECTION_LOCK_PX) return
      if (deltaX >= 0 || Math.abs(deltaX) <= Math.abs(deltaY)) {
        drag.mode = 'ignored'
        return
      }
      drag.mode = 'swiping'
      didSwipeRef.current = true
      boxRef.current?.setPointerCapture?.(event.pointerId)
      if (document.activeElement instanceof HTMLElement && boxRef.current?.contains(document.activeElement)) document.activeElement.blur()
    }
    const elapsed = event.timeStamp - drag.lastTime
    if (elapsed > 0) drag.velocity = (event.clientX - drag.lastX) / elapsed
    drag.lastX = event.clientX
    drag.lastTime = event.timeStamp
    const isPastCommit = -deltaX >= commitDistance()
    if (isPastCommit !== drag.isPastCommit) {
      drag.isPastCommit = isPastCommit
      haptic('light')
    }
    paint(Math.min(0, deltaX), false)
  }

  function handlePointerUp(event: PointerEvent) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = undefined
    if (drag.mode !== 'swiping') return
    const distance = drag.startX - event.clientX
    const isFlick = -drag.velocity >= FLICK_PX_PER_MS && distance >= FLICK_MIN_PX
    if (distance >= commitDistance() || isFlick) void commit()
    else reset()
  }

  function handlePointerCancel(event: PointerEvent) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = undefined
    if (drag.mode === 'swiping') reset()
  }

  function swallowClickAfterSwipe(event: MouseEvent) {
    if (!didSwipeRef.current) return
    didSwipeRef.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <Tag
      ref={boxRef}
      role={role}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onClickCapture={swallowClickAfterSwipe}
      className={cn('relative touch-pan-y overflow-hidden', className)}
    >
      <div
        ref={revealRef}
        aria-hidden="true"
        className="group/reveal invisible absolute inset-y-0 right-0 flex w-0 items-center justify-end gap-2 overflow-hidden pr-4 text-white"
      >
        <span ref={labelRef} className="whitespace-nowrap text-sm font-bold opacity-0 transition-opacity duration-150">
          {label}
        </span>
        <Icon className="size-5 shrink-0 transition-transform duration-150 group-data-[armed=true]/reveal:scale-125" />
      </div>
      <div ref={contentRef} className="relative will-change-transform">
        {children}
      </div>
    </Tag>
  )
}
