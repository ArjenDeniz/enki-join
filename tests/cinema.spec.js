import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { parseInvitation } from '../src/parseInvitation.js'

const { labels, chapters } = parseInvitation(readFileSync(new URL('../content/invitation.md', import.meta.url), 'utf8'))
const steps = chapters.reduce((n, c) => n + c.sentences.length + 1, 0)

test('the site opens with a 3-2-1 countdown, then the film starts', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    window.shown = []
    new MutationObserver(() => {
      const text = document.querySelector('.screen .words')?.textContent
      if (text && text !== window.shown.at(-1)) window.shown.push(text)
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: testInfo.outputPath('countdown.png') })
  await expect(page.locator('.screen')).toContainText(chapters[0].title)
  expect(await page.evaluate(() => window.shown.slice(0, 4))).toEqual(['3', '2', '1', chapters[0].title])
  await page.getByRole('button', { name: labels.pause, exact: true }).click()
  await page.getByRole('button', { name: labels['exit lamp'] }).click()
  await expect(page.getByRole('status')).toHaveText(labels.shush)
  await page.screenshot({ path: testInfo.outputPath('lights-up.png') })
})

test('the camera, the clap, the wave and the exit lamp make a sound', async ({ page }) => {
  await page.addInitScript(() => {
    window.played = []
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      return play.call(this).then(() => window.played.push(this.src.match(/(\w+)-[^/]+\.mp3$/)[1]))
    }
  })
  await page.goto('/')
  await expect(page.locator('.screen')).toContainText(chapters[0].title)
  await page.evaluate(() => { window.played = [] })
  for (const [label, sound] of [['clap', 'clap'], ['wave', 'wave'], ['projector', 'projector'], ['exit lamp', 'shush']]) {
    await page.getByRole('button', { name: labels[label], exact: true }).click()
    await expect.poll(() => page.evaluate(() => window.played.at(-1))).toBe(sound)
  }
})

test('the film plays to the end and its text stays on the screen', async ({ page }, testInfo) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: testInfo.outputPath('opening.png') })

  // Looks at every frame, because text can spill out for a moment while it fades.
  await page.evaluate(() => {
    window.frames_seen = 0
    window.spilled = []
    const look = () => {
      const screen = document.querySelector('.screen').getBoundingClientRect()
      for (const words of document.querySelectorAll('.screen .words')) {
        if (!words.offsetHeight) continue
        const range = document.createRange()
        range.selectNodeContents(words)
        const text = range.getBoundingClientRect()
        window.frames_seen++
        if (text.top < screen.top - 1 || text.bottom > screen.bottom + 1 || text.left < screen.left - 1 || text.right > screen.right + 1) window.spilled.push(words.textContent)
      }
      requestAnimationFrame(look)
    }
    look()
  })

  const screen = page.locator('.screen')
  await expect(screen).toContainText(chapters[0].title) // clicks do nothing during the countdown
  for (let i = 0; i < steps && (await screen.textContent()) !== labels['closing line']; i++) {
    await screen.click({ position: { x: 10, y: 10 } })
    await page.waitForTimeout(500) // one full fade
  }
  await expect(screen).toHaveText(labels['closing line'])
  await expect(page.getByRole('link', { name: labels['email button'] })).toHaveAttribute('href', `mailto:${labels.email}`)
  await page.screenshot({ path: testInfo.outputPath('ending.png') })

  await page.getByRole('button', { name: labels.play, exact: true }).click()
  await expect(screen, 'playing it again counts down first').toHaveText('3')
  await expect(screen).toContainText(chapters[0].title)

  expect(await page.evaluate(() => window.frames_seen)).toBeGreaterThan(steps)
  expect(await page.evaluate(() => [...new Set(window.spilled)]), 'text left the screen').toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'page scrolls sideways').toBeLessThanOrEqual(0)
  expect(errors).toEqual([])
})
