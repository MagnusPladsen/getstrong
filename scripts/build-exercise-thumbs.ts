import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import seed from '../src/exercises/exercise-seed.json'
import type { FreeExerciseDbEntry } from './build-exercise-seed'

const SOURCE_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
const IMAGE_BASE_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'
const OUTPUT_DIR = new URL('../public/exercise-thumbs/', import.meta.url).pathname
const INDEX_PATH = new URL('../src/exercises/exercise-thumbs.json', import.meta.url).pathname
const SIZE_PX = '128'
/** Seed exercises whose photo lives under another free-exercise-db id. */
const IMAGE_ALIASES: Record<string, string> = {
  gs_Assisted_Pull_Up_Machine: 'Band_Assisted_Pull-Up',
  gs_Bulgarian_Split_Squat: 'Split_Squat_with_Dumbbells',
  gs_Machine_Lateral_Raise: 'Seated_Side_Lateral_Raise',
}
/** Seed exercises whose first photo is a misleading start position; the frame index to use instead. */
const IMAGE_FRAMES: Record<string, number> = {
  Plank: 1,
}
const JPEG_QUALITY = '55'

function runSips(args: string[]): string {
  const result = Bun.spawnSync(['sips', ...args], { stdout: 'pipe', stderr: 'pipe' })
  if (result.exitCode !== 0) throw new Error(`sips failed: ${result.stderr.toString()}`)
  return result.stdout.toString()
}

/** Scales the shorter side to the thumb size so the square crop never needs padding. */
function getResampleFlag(imagePath: string): string {
  const output = runSips(['-g', 'pixelWidth', '-g', 'pixelHeight', imagePath])
  const width = Number(/pixelWidth: (\d+)/.exec(output)?.[1])
  const height = Number(/pixelHeight: (\d+)/.exec(output)?.[1])
  return width < height ? '--resampleWidth' : '--resampleHeight'
}

async function buildThumb(imagePath: string, id: string, workDir: string): Promise<void> {
  const response = await fetch(IMAGE_BASE_URL + imagePath)
  if (!response.ok) throw new Error(`Image ${imagePath} returned ${response.status}`)
  const sourcePath = join(workDir, `${id}.jpg`)
  writeFileSync(sourcePath, new Uint8Array(await response.arrayBuffer()))
  const outputPath = join(OUTPUT_DIR, `${id}.jpg`)
  runSips([getResampleFlag(sourcePath), SIZE_PX, sourcePath, '--out', outputPath])
  runSips(['--cropToHeightWidth', SIZE_PX, SIZE_PX, outputPath])
  runSips(['-s', 'format', 'jpeg', '-s', 'formatOptions', JPEG_QUALITY, outputPath])
}

async function main(): Promise<void> {
  const source = (await (await fetch(SOURCE_URL)).json()) as FreeExerciseDbEntry[]
  const imagesById = new Map(source.map((entry) => [entry.id, entry.images]))
  rmSync(OUTPUT_DIR, { recursive: true, force: true })
  mkdirSync(OUTPUT_DIR, { recursive: true })
  const workDir = mkdtempSync(join(tmpdir(), 'getstrong-thumbs-'))
  const built: string[] = []
  for (const { id } of seed) {
    const imagePath = imagesById.get(IMAGE_ALIASES[id] ?? id)?.[IMAGE_FRAMES[id] ?? 0]
    if (!imagePath) continue
    await buildThumb(imagePath, id, workDir)
    built.push(id)
  }
  rmSync(workDir, { recursive: true, force: true })
  writeFileSync(INDEX_PATH, `${JSON.stringify(built.sort(), null, 2)}\n`)
  console.log(`Built ${built.length} of ${seed.length} thumbnails`)
}

await main()
