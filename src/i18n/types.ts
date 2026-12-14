/** A message that changes with a number; Polish also uses `few` and `many`. */
export interface PluralForms {
  zero?: string
  one?: string
  two?: string
  few?: string
  many?: string
  other: string
}

type Leaf = string | PluralForms

/** Same shape as the English messages, with every text widened so other languages can fill it in. */
export type Widen<T> = T extends string
  ? string
  : T extends { other: string }
    ? PluralForms
    : { [K in keyof T]: Widen<T[K]> }

type IsLeaf<T> = T extends string ? true : T extends { other: string } ? true : false

/** Every dotted key that points at a message, e.g. `home.greeting.morning`. */
export type MessageKey<T, Prefix extends string = ''> = {
  [K in keyof T & string]: IsLeaf<T[K]> extends true ? `${Prefix}${K}` : MessageKey<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type MessageParams = Readonly<Record<string, string | number>>
export type { Leaf }
