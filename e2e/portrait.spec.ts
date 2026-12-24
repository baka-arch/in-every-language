import { test, expect } from '@playwright/test'
import { languages } from '../src/languages.js'

test.setTimeout(150000)
test('opening, interactive camera, glow and discovery', async ({
  page,
  isMobile,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-count', /\d+/, { timeout: 25000 })
  expect(
    Number(await canvas.getAttribute('data-count')),
  ).toBeGreaterThanOrEqual(8000)
  const name = isMobile ? 'phone' : 'desktop'
  const capture = async (label: string) => {
    await page.waitForTimeout(850)
    await page.screenshot({
      path: 'portrait/' + name + '-' + label + '.png',
      scale: 'css',
    })
  }
  await expect(page.getByText('Skip intro')).toBeVisible()
  await expect(page.getByText('Replay intro')).toBeVisible({ timeout: 40000 })
  await capture('portrait')
  const size = page.viewportSize()!,
    x = size.width / 2,
    y = Math.round(size.height * (isMobile ? 0.435 : 0.424))
  const zoom = async () => Number(await canvas.getAttribute('data-zoom'))
  const crop = () =>
    page.screenshot({ clip: { x: x - 48, y: y - 48, width: 96, height: 96 } })
  const before = await crop()
  if (isMobile) await page.touchscreen.tap(x, y)
  else await page.mouse.move(x, y)
  await page.waitForTimeout(220)
  expect((await crop()).equals(before)).toBeFalsy()
  if (isMobile) {
    const session = await page.context().newCDPSession(page)
    const pinch = async (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      d: number,
    ) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: d
          ? [
              { x: x - d, y },
              { x: x + d, y },
            ]
          : [],
      })
    await pinch('touchStart', 32)
    await pinch('touchMove', 75)
    await pinch('touchMove', 128)
    await pinch('touchEnd', 0)
  } else await page.mouse.wheel(0, -450)
  await expect.poll(zoom).toBeGreaterThan(2)
  await capture('detail')
  const old = await crop()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 90, y + 70, { steps: 4 })
  await page.mouse.up()
  await page.waitForTimeout(420)
  expect((await crop()).equals(old)).toBeFalsy()
  await page.getByLabel('Reset view').click()
  await expect.poll(zoom).toBe(1)
  if (isMobile) {
    const session = await page.context().newCDPSession(page)
    const start = Date.now() / 1000
    for (const offset of [0, 0.16]) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y }],
        timestamp: start + offset,
      })
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
        timestamp: start + offset + 0.05,
      })
    }
  } else await page.mouse.dblclick(x, y)
  await expect.poll(zoom, { timeout: 10000 }).toBeGreaterThan(10)
  await page.waitForTimeout(1300)
  const tooltip = page.getByRole('tooltip')
  for (let i = 0; i < 12; i++) {
    if (isMobile) await page.touchscreen.tap(x + i * 5, y + i * 7)
    else await page.mouse.move(x + i * 5, y + i * 7)
    await page.waitForTimeout(125)
    if (await tooltip.isVisible()) break
  }
  await expect(tooltip).toBeVisible()
  const original = await tooltip.locator('strong').innerText()
  const label = await tooltip.locator('small').innerText()
  expect(
    languages.some((a) => a.text === original && label.startsWith(a.language)),
  ).toBe(true)
  await expect(tooltip).toContainText('I love you')
  await capture('close')
  await page.getByLabel('How to explore').click()
  await page.getByText('Find a hidden note').click()
  await expect(tooltip).toContainText('LULU, one sideways glance')
  await page.getByLabel('Reset view').click()
  await expect(tooltip).toHaveCount(0)
  await page.getByText('Replay intro').click()
  await page.getByText('Skip intro').click()
  await expect.poll(zoom).toBe(1)
  expect(errors).toEqual([])
})
