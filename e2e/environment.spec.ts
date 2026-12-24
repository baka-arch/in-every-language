import { expect, test } from '@playwright/test'

// Checks the environment only; add website tests in separate files.

const scripts = [
  ['Latin', 'Noto Sans Variable', 'I love you'],
  ['Cyrillic', 'Noto Sans Variable', 'Я тебя люблю'],
  ['Devanagari', 'Noto Sans Devanagari Variable', 'मैं तुमसे प्यार करता हूँ'],
  ['Arabic', 'Noto Sans Arabic Variable', 'أحبك'],
  ['Bengali', 'Noto Sans Bengali Variable', 'আমি তোমাকে ভালোবাসি'],
  ['Tamil', 'Noto Sans Tamil Variable', 'நான் உன்னை காதலிக்கிறேன்'],
  ['Telugu', 'Noto Sans Telugu Variable', 'నేను నిన్ను ప్రేమిస్తున్నాను'],
  ['Thai', 'Noto Sans Thai Variable', 'ฉันรักเธอ'],
  ['Chinese', 'Noto Sans SC Variable', '我爱你'],
  ['Japanese', 'Noto Sans JP Variable', '愛してる'],
  ['Korean', 'Noto Sans KR Variable', '사랑해'],
] as const

test('app loads without errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/')
  await expect(page.locator('#root')).not.toBeEmpty()
  expect(errors).toEqual([])
})

test('every script has a self-hosted font', async ({ page, baseURL }) => {
  const fontOrigins = new Set<string>()
  page.on('request', (request) => {
    if (request.resourceType() === 'font')
      fontOrigins.add(new URL(request.url()).origin)
  })
  await page.goto('/')

  for (const [script, family, text] of scripts) {
    const result = await page.evaluate(
      async ([family, text]) => {
        const faces = await document.fonts.load(`32px "${family}"`, text)
        const ranges = faces.flatMap((face) =>
          face.unicodeRange.split(',').map((range) => {
            const [start, end] = range.trim().slice(2).split('-')
            // "U+9??" style wildcards expand to 900-9FF
            return [
              parseInt(start.replaceAll('?', '0'), 16),
              parseInt((end ?? start).replaceAll('?', 'F'), 16),
            ]
          }),
        )
        return {
          loaded: faces.length > 0 && faces.every((f) => f.status === 'loaded'),
          uncovered: [...text].filter((char) => {
            const code = char.codePointAt(0)!
            return !ranges.some(([start, end]) => code >= start && code <= end)
          }),
        }
      },
      [family, text] as const,
    )
    expect(result, script).toEqual({ loaded: true, uncovered: [] })
  }
  expect([...fontOrigins]).toEqual([new URL(baseURL!).origin])
})

test('Canvas 2D and WebGL2 are available', async ({ page }) => {
  await page.goto('/')
  const support = await page.evaluate(() => ({
    canvas2d: !!document.createElement('canvas').getContext('2d'),
    webgl2: !!document.createElement('canvas').getContext('webgl2'),
  }))
  expect(support).toEqual({ canvas2d: true, webgl2: true })
})
