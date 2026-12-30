import { readFileSync } from 'node:fs'
import { expect, fakeFirebase, test } from './page.js'
import { parseInvitation } from '../src/parseInvitation.js'

const { labels } = parseInvitation(readFileSync(new URL('../content/invitation.md', import.meta.url), 'utf8'))
const IDEA = 'The band picks a song from the crowd.'

const button = (page, label) => page.getByRole('button', { name: labels[label], exact: true })
const said = (name, value) => labels[`trail ${name}`].replace(/\{\w+\}/, value)
// A line in the card: its time, then what happened.
const line = (text) => new RegExp(`^\\d\\d:\\d\\d${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)

async function lookAround(page) {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await button(page, 'clap').click()
  await button(page, 'clap').click()
  await button(page, 'projector').click()
  await button(page, 'next').click()
  await button(page, 'game button').click()
  await page.getByLabel(labels['game question']).fill(IDEA)
  await button(page, 'lay idea').click()
  await expect(page.locator('.laid')).toHaveText('1 / 3')
  await page.keyboard.press('Escape')
}
const DONE = [
  said('arrived'), `${said('clap')} ×2`, said('projector'), said('chapter', 2),
  said('game'), said('idea', IDEA), said('game closed'),
]

test('what the visitor does shows in the trail and goes with the note', async ({ page }, testInfo) => {
  const sent = await fakeFirebase(page)
  await lookAround(page)
  await expect(page.locator('.trail li')).toHaveText(DONE.map(line))
  await expect(page.locator('.trail .note')).toHaveText(labels['trail note'])
  await page.locator('.trail').scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('trail.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'page scrolls sideways').toBeLessThanOrEqual(0)

  await page.getByLabel(labels['form why'], { exact: true }).fill('Because the hall is full of blobs.')
  await page.getByLabel(labels['form email'], { exact: true }).fill('deniz@example.com')
  await button(page, 'form send').click()
  await expect(page.locator('#why-enki').getByRole('status')).toHaveText(labels['form sent'])
  await expect(page.locator('.trail li').last()).toHaveText(line(said('sent')))
  await expect(page.locator('.trail .note')).toHaveText(labels['trail note sent'])

  const texts = (list) => list.arrayValue.values.map((v) => v.stringValue)
  const [time, ...lines] = texts(sent.entries[0].fields.trail)
  expect(time).toMatch(/^Time here: \d+ min \d+ s$/)
  expect(lines.map((l) => l.replace(/^\d\d:\d\d /, ''))).toEqual(DONE)
  expect(texts(sent.entries[0].fields.ideas)).toEqual([IDEA])
})

test('the trail and the ideas are still there on the next visit', async ({ page }) => {
  await lookAround(page)
  await page.reload()
  await expect(page.locator('.trail li')).toHaveText([...DONE, said('back', '\\d+ seconds? ago')].map((text, i) => i < DONE.length ? line(text) : new RegExp(`^00:00${text}$`)))
  await button(page, 'game button').click()
  await expect(page.locator('.laid')).toHaveText('1 / 3')
})

test('a long trail keeps its newest 200 lines and says so', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('ekip-trail')) return
    const lines = Array.from({ length: 200 }, (_, n) => ({ at: n, text: `Step ${n}`, times: 1 }))
    localStorage.setItem('ekip-trail', JSON.stringify({ lines, cut: false, spent: 400, seen: Date.now() - 2 * 86400000 }))
  })
  await page.goto('/')
  await expect(page.locator('.trail li')).toHaveCount(201)
  await expect(page.locator('.trail li').first()).toHaveText(labels['trail cut'])
  await expect(page.locator('.trail li').nth(1)).toHaveText('00:01Step 1')
  await expect(page.locator('.trail li').last()).toHaveText(`00:00${said('back', '2 days ago')}`)
  await expect(page.locator('.trail .time')).toContainText('6 min')
})
