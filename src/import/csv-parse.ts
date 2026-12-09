function detectDelimiter(headerLine: string): string {
  const semicolons = headerLine.split(';').length
  const commas = headerLine.split(',').length
  return semicolons > commas ? ';' : ','
}

/** Parses CSV text with quoted cells, "" escapes and CRLF; the delimiter (, or ;) is read from the header. */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^﻿/, '')
  const delimiter = detectDelimiter(source.split(/\r?\n/, 1)[0] ?? '')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let isQuoted = false
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (isQuoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"'
        index += 1
      } else if (char === '"') isQuoted = false
      else cell += char
    } else if (char === '"') isQuoted = true
    else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += char
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((cells) => cells.some((value) => value.trim() !== ''))
}

export interface CsvTable {
  /** Returns the cell for the first header that starts with one of the names (case-insensitive). */
  read: (row: string[], ...names: string[]) => string
  /** The full header text that matched, e.g. "Weight (kg)". */
  header: (...names: string[]) => string | undefined
  rows: string[][]
}

export function toCsvTable(text: string): CsvTable {
  const [headerRow = [], ...rows] = parseCsv(text)
  const headers = headerRow.map((header) => header.trim().toLowerCase())
  const findIndex = (names: string[]) =>
    headers.findIndex((header) => names.some((name) => header === name || header.startsWith(`${name} (`)))
  return {
    rows,
    read: (row, ...names) => {
      const index = findIndex(names)
      return index === -1 ? '' : (row[index] ?? '').trim()
    },
    header: (...names) => {
      const index = findIndex(names)
      return index === -1 ? undefined : headers[index]
    },
  }
}
