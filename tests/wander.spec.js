import { readFileSync } from 'node:fs'
import { expect, test } from './page.js'
import { parseInvitation } from '../src/parseInvitation.js'

const { labels } = parseInvitation(readFileSync(new URL('../content/invitation.md', import.meta.url), 'utf8'))
const OURS = 12
const WALK = 14000

const seated = (page) => page.getByRole('button', { name: labels.blob })

// The page runs on a clock that the test moves, so nobody has to wait for the walk.
async function watchToTheEnd(page) {
  await page.clock.install()
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.clock.runFor(4000)
  const screen = page.locator('.screen')
  await expect(async () => {
    await screen.click({ position: { x: 10, y: 10 } })
    await page.clock.runFor(100)
    await expect(screen).toHaveText(labels['closing line'], { timeout: 100 })
  }).toPass({ timeout: 20000 })
}

// How much of the canvas is painted: all of it, right around the game button, and on the button itself.
const painted = (page) => page.evaluate(() => {
  const canvas = document.querySelector('.wanderer')
  const box = canvas.getBoundingClientRect(), goal = document.querySelector('.page > .play').getBoundingClientRect()
  const { data, width } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
  const k = box.width / width
  const seen = { all: 0, near: 0, onButton: 0 }
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) continue
    const n = (i - 3) / 4, x = box.left + (n % width) * k, y = box.top + Math.floor(n / width) * k
    const within = (m) => x > goal.left - m && x < goal.right + m && y > goal.top - m && y < goal.bottom + m
    seen.all++
    if (within(22 * k)) seen.near++
    if (within(-4)) seen.onButton++
  }
  return seen
})
async function expectAtTheButton(page) {
  const { near, onButton } = await painted(page)
  expect(near, 'the blob is at the button').toBeGreaterThan(140)
  expect(onButton, 'the button stays readable').toBe(0)
}
async function expectAtHome(page) {
  await expect(seated(page)).toHaveCount(OURS)
  expect((await painted(page)).all, 'the trail is gone').toBe(0)
}

test('at the end one blob bounces to the game button, and home again for a replay', async ({ page }, testInfo) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await watchToTheEnd(page)
  await page.clock.runFor(6000)
  await expect(seated(page)).toHaveCount(OURS - 1)
  await page.screenshot({ path: testInfo.outputPath('leaving.png') })
  await page.clock.runFor(WALK)
  await expectAtTheButton(page)
  await page.screenshot({ path: testInfo.outputPath('arrived.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'page scrolls sideways').toBeLessThanOrEqual(0)

  await page.getByRole('button', { name: labels.play, exact: true }).click()
  await page.clock.runFor(2500)
  await page.screenshot({ path: testInfo.outputPath('returning.png') })
  await expect(seated(page)).toHaveCount(OURS - 1)
  await page.clock.runFor(WALK)
  await expectAtHome(page)
  expect(errors).toEqual([])
})

test('a replay in the middle of the way turns the blob around', async ({ page }) => {
  await watchToTheEnd(page)
  await page.clock.runFor(5000)
  await expect(seated(page)).toHaveCount(OURS - 1)
  await page.getByRole('button', { name: labels.play, exact: true }).click()
  await page.clock.runFor(5000)
  await expectAtHome(page)
})

test('the blob goes home after the game', async ({ page }) => {
  await watchToTheEnd(page)
  await page.clock.runFor(WALK)
  await page.getByRole('button', { name: labels['game button'] }).click()
  await expect(page.locator('.wanderer')).toBeHidden()
  await page.clock.runFor(WALK)
  await page.getByRole('button', { name: labels['game close'] }).click()
  await page.clock.runFor(500)
  await expect(seated(page)).toHaveCount(OURS - 1)
  await page.clock.runFor(WALK)
  await expectAtHome(page)
})

test('with reduced motion the blob is simply there', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await watchToTheEnd(page)
  await expectAtTheButton(page)
})
