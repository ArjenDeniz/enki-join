import { readFileSync } from 'node:fs'
import { parseInvitation } from '../src/parseInvitation.js'
import { expect, seatGuests, test } from './page.js'

const { labels, chapters } = parseInvitation(readFileSync(new URL('../content/invitation.md', import.meta.url), 'utf8'))
const OURS = [1, 9, 14, 17, 27, 30, 34, 41, 50, 55, 62, 69]
const OPEN = Array.from({ length: 72 }, (_, n) => n).filter((n) => !OURS.includes(n))

const button = (page, label) => page.getByRole('button', { name: labels[label], exact: true })
const popup = (page) => page.getByRole('dialog')
const grid = (page) => popup(page).getByRole('application')
const pixels = (page) => grid(page).evaluate((c) => [...c.getContext('2d').getImageData(0, 0, 16, 16).data].join())

async function fakeCommit(page, statuses) {
  const sent = []
  await page.route(/documents:commit/, async (route) => {
    sent.push(route.request().postDataJSON().writes[0].update)
    await route.fulfill({ status: statuses.shift(), json: {}, headers: { 'access-control-allow-origin': '*' } })
  })
  return sent
}
async function openPopup(page) {
  await page.goto('/')
  await expect(page.locator('.screen')).toContainText(chapters[0].title)
  await button(page, 'seat button').click()
  await expect(popup(page)).toBeVisible()
  await popup(page).evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished))) // it moves while it opens
}

test('a visitor paints a blob, takes a seat and stays seated', async ({ page }, testInfo) => {
  const sent = await fakeCommit(page, [500, 200])
  await openPopup(page)
  await page.screenshot({ path: testInfo.outputPath('popup.png') })
  const box = await popup(page).boundingBox()
  expect(box.y + box.height, 'fits without scrolling').toBeLessThanOrEqual(page.viewportSize().height)
  expect(await popup(page).evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(0)

  // A line across the top row, drawn in one quick move.
  const square = await grid(page).boundingBox()
  const at = (x, y) => [square.x + ((x + 0.5) / 16) * square.width, square.y + ((y + 0.5) / 16) * square.height]
  await popup(page).getByRole('button', { name: `${labels.colour} 4` }).click()
  await page.mouse.move(...at(0, 15))
  await page.mouse.down()
  await page.mouse.move(...at(15, 15))
  await page.mouse.up()
  await popup(page).getByRole('button', { name: labels.eraser }).click()
  await page.mouse.click(...at(3, 15))
  const before = await pixels(page)
  await popup(page).getByRole('button', { name: `${labels.palette} Candy` }).click()
  expect(await pixels(page), 'another palette recolours the blob').not.toBe(before)
  await popup(page).getByLabel(labels['seat line']).fill('  Saved you a seat.  ')
  await page.screenshot({ path: testInfo.outputPath('painted.png') })

  const sit = popup(page).getByRole('button', { name: labels['seat button'] })
  await sit.click()
  await expect(popup(page).getByRole('status')).toHaveText(labels['seat failed'])
  await sit.click()
  await expect(popup(page)).toBeHidden()
  await expect(page.locator('.bubble')).toHaveText('Saved you a seat.')
  await page.screenshot({ path: testInfo.outputPath('seated.png') })
  await expect(button(page, 'seat button')).toBeHidden()

  expect(sent).toHaveLength(2)
  expect(sent[1].name, 'a second try is the same entry').toBe(sent[0].name)
  const { blob, palette, seat, line } = sent[1].fields
  expect(blob.stringValue).toMatch(/^[0-6]{256}$/)
  expect(blob.stringValue.slice(240)).toBe('4440444444444444')
  expect(palette.stringValue).toBe('Candy')
  expect(OPEN).toContain(Number(seat.integerValue))
  expect(line.stringValue).toBe('Saved you a seat.')

  await page.reload()
  await expect(button(page, 'next')).toBeVisible()
  await expect(button(page, 'seat button')).toBeHidden()
})

test('the brush on the seat button keeps repainting its blob', async ({ page }, testInfo) => {
  await page.goto('/')
  const seat = button(page, 'seat button')
  const look = () => seat.locator('canvas').evaluate((c) => c.toDataURL())
  const before = await look()
  await seat.focus()
  await expect.poll(look).not.toBe(before)
  await seat.screenshot({ path: testInfo.outputPath('seat-button.png') })
})

test('the buttons below the film fit narrow phones', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone')
  await page.goto('/')
  for (const chapter of chapters) {
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 760 })
      await expect(button(page, 'seat button')).toBeVisible()
      const at = `${chapter.title} at ${width}`
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), at).toBe(width) // it refits after the resize
      expect(await page.locator('.controls').evaluate((c) => c.scrollWidth - c.clientWidth), at).toBeLessThanOrEqual(0)
    }
    if (chapter !== chapters.at(-1)) await button(page, 'next').click()
  }
})

test('every opening starts from another blob, and the film waits', async ({ page }) => {
  await openPopup(page)
  const seen = new Set()
  for (let i = 0; i < 6; i++) {
    seen.add(await pixels(page))
    await page.keyboard.press('Escape')
    await expect(popup(page)).toBeHidden()
    await button(page, 'seat button').click()
  }
  expect(seen.size).toBeGreaterThan(3)
  const words = await page.locator('.screen').textContent()
  await grid(page).focus()
  const before = await pixels(page)
  await popup(page).getByRole('button', { name: labels.eraser }).click()
  await grid(page).focus()
  await page.keyboard.press('ArrowRight') // moves in the grid, not the film
  await page.keyboard.press('Space')
  expect(await pixels(page), 'the keyboard paints too').not.toBe(before)
  await page.waitForTimeout(4000)
  await expect(page.locator('.screen')).toHaveText(words)
})

test('others see who sat down, also in a full hall', async ({ page }, testInfo) => {
  const names = ['Enki', 'Sunset', 'Garden', 'Candy']
  const blob = (n) => Array.from({ length: 256 }, (_, i) => {
    const x = i % 16, y = Math.floor(i / 16)
    if (Math.hypot(x - 7.5, y - 8.5) > 6.8) return 0
    return y === 7 && (x === 5 || x === 10) ? 5 : ((n + (y > 9)) % 4) + 1
  }).join('')
  // The first two want the same seat, so one has to move.
  const guests = OPEN.map((seat, n) => ({ blob: blob(n), palette: names[Math.floor(n / 4) % 4], seat: n === 1 ? OPEN[0] : seat, line: n ? `Guest ${n}` : undefined }))
  await seatGuests(page, guests)
  const sent = await fakeCommit(page, [200])
  await openPopup(page)
  await popup(page).getByRole('button', { name: labels['seat close'] }).click()
  await expect(page.locator('.blob')).toHaveCount(72)
  await button(page, 'pause').click()
  await page.getByRole('button', { name: `${labels.blob} 13`, exact: true }).click({ force: true })
  await expect(page.locator('.bubble')).toHaveText(labels['quiet blob'])
  await page.screenshot({ path: testInfo.outputPath('full-hall.png') })
  await button(page, 'play').click()
  await page.waitForTimeout(1500) // the lights go down
  await page.screenshot({ path: testInfo.outputPath('full-hall-dark.png') })

  // The oldest makes room.
  await button(page, 'seat button').click()
  await popup(page).getByRole('button', { name: labels['seat button'] }).click()
  await expect(popup(page)).toBeHidden()
  await expect(page.locator('.blob')).toHaveCount(72)
  expect(Number(sent[0].fields.seat.integerValue)).toBe(OPEN[1])
})

test('the pop-up fits a phone held sideways', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone')
  await page.setViewportSize({ width: 760, height: 340 })
  await openPopup(page)
  await page.screenshot({ path: testInfo.outputPath('sideways.png') })
  expect(await popup(page).evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(0)
})
