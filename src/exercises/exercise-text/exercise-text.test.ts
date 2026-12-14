import seed from '../exercise-seed.json'
import en1 from './en/part-1.json'
import en2 from './en/part-2.json'
import en3 from './en/part-3.json'
import nb1 from './nb/part-1.json'
import nb2 from './nb/part-2.json'
import nb3 from './nb/part-3.json'
import pl1 from './pl/part-1.json'
import pl2 from './pl/part-2.json'
import pl3 from './pl/part-3.json'

const LOCALES = {
  en: { ...en1, ...en2, ...en3 },
  nb: { ...nb1, ...nb2, ...nb3 },
  pl: { ...pl1, ...pl2, ...pl3 },
} as Record<string, Record<string, { name: string; instructions: string[] }>>

test.each(Object.keys(LOCALES))('should name and explain every built-in exercise in %s', (locale) => {
  const texts = LOCALES[locale]
  for (const exercise of seed) {
    const text = texts[exercise.id]
    expect(text, exercise.id).toBeDefined()
    expect(text.name.trim(), exercise.id).not.toBe('')
    expect(text.instructions.length, exercise.id).toBeGreaterThan(0)
    expect(text.instructions.join(' '), exercise.id).not.toContain('—')
  }
})
