import { useEffect, useRef, useState } from 'react'
import { db, newId } from '@/db/db'
import type { Template } from '@/db/types'
import { dropLoneSupersets } from '@/session/superset'
import { updateTemplate } from './template-repo'

export type TemplateEntry = Template['exercises'][number]

/** One exercise of a template with an id that stays the same while the row moves around the list. */
export interface TemplateRow {
  key: string
  entry: TemplateEntry
}

/** A removed row and what is needed to put it back where it was. */
export interface RemovedRow {
  row: TemplateRow
  index: number
  supersetPartnerKeys: string[]
}

export interface TemplateRows {
  rows: TemplateRow[]
  /** Changes entries in place. The update must keep their number and order. */
  updateEntries: (update: (entries: TemplateEntry[]) => TemplateEntry[]) => void
  append: (entry: TemplateEntry) => void
  move: (fromIndex: number, toIndex: number) => void
  remove: (key: string) => RemovedRow | undefined
  restore: (removed: RemovedRow) => void
}

function keyRows(entries: TemplateEntry[], previous: TemplateRow[]): TemplateRow[] {
  const spare = [...previous]
  return entries.map((entry) => {
    const at = spare.findIndex((row) => row.entry.exerciseId === entry.exerciseId)
    return { key: at === -1 ? newId() : spare.splice(at, 1)[0].key, entry }
  })
}

function entriesOf(rows: TemplateRow[]): TemplateEntry[] {
  return rows.map((row) => row.entry)
}

function withEntries(rows: TemplateRow[], entries: TemplateEntry[]): TemplateRow[] {
  return rows.map((row, index) => ({ key: row.key, entry: entries[index] ?? row.entry }))
}

/** A superset is a run of neighbours. An exercise moved away from its partners leaves the superset. */
function dropSplitSupersets(entries: TemplateEntry[]): TemplateEntry[] {
  return entries.map((entry, index) => {
    const { supersetId, ...rest } = entry
    if (!supersetId) return entry
    const hasPartnerBeside = entries[index - 1]?.supersetId === supersetId || entries[index + 1]?.supersetId === supersetId
    return hasPartnerBeside ? entry : rest
  })
}

/**
 * The template's exercises as rows with stable keys. Changes show at once and save in the background,
 * so reordering and Undo never wait for the database.
 */
export function useTemplateRows(template: Template): TemplateRows {
  const [rows, setRows] = useState(() => keyRows(template.exercises, []))
  const rowsRef = useRef(rows)
  const pendingWrites = useRef(0)
  const saved = JSON.stringify(template.exercises)

  // Picks up changes made elsewhere, e.g. synced in from another device.
  useEffect(() => {
    if (pendingWrites.current > 0 || saved === JSON.stringify(entriesOf(rowsRef.current))) return
    const next = keyRows(JSON.parse(saved) as TemplateEntry[], rowsRef.current)
    rowsRef.current = next
    setRows(next)
  }, [saved])

  function commit(next: TemplateRow[]) {
    const tidied = withEntries(next, dropLoneSupersets(entriesOf(next)))
    rowsRef.current = tidied
    setRows(tidied)
    pendingWrites.current += 1
    void updateTemplate(db, template.id, { exercises: entriesOf(tidied) }).finally(() => {
      pendingWrites.current -= 1
    })
  }

  return {
    rows,
    updateEntries: (update) => commit(withEntries(rowsRef.current, update(entriesOf(rowsRef.current)))),
    append: (entry) => commit([...rowsRef.current, { key: newId(), entry }]),
    move: (fromIndex, toIndex) => {
      const next = [...rowsRef.current]
      const [moved] = next.splice(fromIndex, 1)
      if (!moved) return
      next.splice(toIndex, 0, moved)
      commit(withEntries(next, dropSplitSupersets(entriesOf(next))))
    },
    remove: (key) => {
      const current = rowsRef.current
      const index = current.findIndex((row) => row.key === key)
      const row = current[index]
      if (!row) return undefined
      const supersetId = row.entry.supersetId
      const supersetPartnerKeys = supersetId
        ? current.filter((other) => other.key !== key && other.entry.supersetId === supersetId).map((other) => other.key)
        : []
      commit(current.filter((other) => other.key !== key))
      return { row, index, supersetPartnerKeys }
    },
    restore: ({ row, index, supersetPartnerKeys }) => {
      const supersetId = row.entry.supersetId
      const next = rowsRef.current
        .filter((other) => other.key !== row.key)
        .map((other) =>
          supersetId && supersetPartnerKeys.includes(other.key) && !other.entry.supersetId ? { ...other, entry: { ...other.entry, supersetId } } : other,
        )
      next.splice(Math.min(index, next.length), 0, row)
      commit(withEntries(next, dropSplitSupersets(entriesOf(next))))
    },
  }
}
