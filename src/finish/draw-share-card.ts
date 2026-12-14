import { intlLocale, t } from '@/i18n/translate'
import type { ShareCardContent } from './share-card'

/** Instagram and TikTok story size. */
const WIDTH = 1080
const HEIGHT = 1920
const MARGIN = 96
const APP_URL = 'getstrong.pladsen.dev'

interface CardColors {
  bg: string
  surface: string
  text: string
  muted: string
  accent: string
  onAccent: string
}

/** The theme the person picked, so the card looks like their app. */
function readThemeColors(): CardColors {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback
  return {
    bg: read('--gs-bg', '#0A0A0A'),
    surface: read('--gs-surface', '#171717'),
    text: read('--gs-text', '#FAFAFA'),
    muted: read('--gs-muted', '#A3A3A3'),
    accent: read('--gs-accent', '#A3E635'),
    onAccent: read('--gs-on-accent', '#0A0A0A'),
  }
}

function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text
  let fitted = text
  while (fitted.length > 1 && context.measureText(`${fitted}…`).width > maxWidth) fitted = fitted.slice(0, -1)
  return `${fitted}…`
}

const STAT_FONT_SIZES = [60, 54, 48, 42, 36]

function setFittingFont(context: CanvasRenderingContext2D, text: string, maxWidth: number): void {
  for (const size of STAT_FONT_SIZES) {
    context.font = `700 ${size}px "Space Grotesk", sans-serif`
    if (context.measureText(text).width <= maxWidth) return
  }
}

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, color: string): void {
  context.fillStyle = color
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
  context.fill()
}

function drawHeader(context: CanvasRenderingContext2D, content: ShareCardContent, colors: CardColors): number {
  context.fillStyle = colors.accent
  context.font = '700 44px "Space Grotesk", sans-serif'
  context.fillText(t('finish.shareCard.kicker').toLocaleUpperCase(intlLocale()), MARGIN, 220)
  context.fillStyle = colors.text
  context.font = '700 112px "Space Grotesk", sans-serif'
  context.fillText(fitText(context, content.title, WIDTH - MARGIN * 2), MARGIN, 350)
  context.fillStyle = colors.muted
  context.font = '500 44px Inter, sans-serif'
  context.fillText(content.date, MARGIN, 425)
  return 500
}

function drawStats(context: CanvasRenderingContext2D, content: ShareCardContent, colors: CardColors, top: number): number {
  const gap = 24
  const width = (WIDTH - MARGIN * 2 - gap * (content.stats.length - 1)) / content.stats.length
  content.stats.forEach((stat, index) => {
    const x = MARGIN + index * (width + gap)
    roundedRect(context, x, top, width, 220, 36, colors.surface)
    context.fillStyle = colors.muted
    context.font = '600 34px Inter, sans-serif'
    context.fillText(stat.label.toLocaleUpperCase(intlLocale()), x + 36, top + 76)
    context.fillStyle = colors.text
    setFittingFont(context, stat.value, width - 72)
    context.fillText(fitText(context, stat.value, width - 72), x + 36, top + 168)
  })
  return top + 220 + 48
}

function drawRecords(context: CanvasRenderingContext2D, content: ShareCardContent, colors: CardColors, top: number): number {
  if (content.records.length === 0) return top
  const label = t('finish.shareCard.records', { count: content.records.length })
  roundedRect(context, MARGIN, top, WIDTH - MARGIN * 2, 200, 36, colors.accent)
  context.fillStyle = colors.onAccent
  context.font = '700 52px "Space Grotesk", sans-serif'
  context.fillText(label, MARGIN + 40, top + 86)
  context.font = '500 40px Inter, sans-serif'
  context.fillText(fitText(context, content.records.join(', '), WIDTH - MARGIN * 2 - 80), MARGIN + 40, top + 152)
  return top + 200 + 48
}

function drawExercises(context: CanvasRenderingContext2D, content: ShareCardContent, colors: CardColors, top: number): void {
  context.font = '500 46px Inter, sans-serif'
  const lines = content.moreExercises > 0 ? [...content.exercises, t('finish.shareCard.more', { count: content.moreExercises })] : content.exercises
  lines.forEach((line, index) => {
    const y = top + 40 + index * 92
    context.fillStyle = colors.accent
    context.beginPath()
    context.arc(MARGIN + 12, y - 16, 10, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = index === content.exercises.length ? colors.muted : colors.text
    context.fillText(fitText(context, line, WIDTH - MARGIN * 2 - 48), MARGIN + 48, y)
  })
}

function drawFooter(context: CanvasRenderingContext2D, colors: CardColors): void {
  context.fillStyle = colors.text
  context.font = '700 56px "Space Grotesk", sans-serif'
  context.fillText('GetStrong', MARGIN, HEIGHT - 150)
  context.fillStyle = colors.muted
  context.font = '500 38px Inter, sans-serif'
  context.fillText(APP_URL, MARGIN, HEIGHT - 92)
}

/** Draws the story-sized share image and returns it as a PNG. */
export async function renderShareCard(content: ShareCardContent): Promise<Blob> {
  await Promise.all([document.fonts.load('700 112px "Space Grotesk"'), document.fonts.load('500 46px Inter')]).catch(() => undefined)
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error(t('finish.cannotDraw'))
  const colors = readThemeColors()
  context.fillStyle = colors.bg
  context.fillRect(0, 0, WIDTH, HEIGHT)
  let top = drawHeader(context, content, colors)
  top = drawStats(context, content, colors, top)
  top = drawRecords(context, content, colors, top)
  drawExercises(context, content, colors, top)
  drawFooter(context, colors)
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(t('finish.imageFailed')))), 'image/png'))
}
