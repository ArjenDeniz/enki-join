import { readFileSync } from 'node:fs'
import { expect, test } from './page.js'
import { parseInvitation } from '../src/parseInvitation.js'

const { labels, chapters } = parseInvitation(readFileSync(new URL('../content/invitation.md', import.meta.url), 'utf8'))
const IDEAS = ['The band picks a song from the crowd.', 'Letters to the director, answered on stage.', 'A map of who came from where, drawn in the foyer.']

// Answers in place of Firestore and keeps what was sent.
async function fakeFirestore(page, statuses) {
  const sent = []
  await page.route(/documents:commit/, async (route) => {
    sent.push(route.request().postDataJSON().writes[0])
    await route.fulfill({ status: statuses.shift(), json: {}, headers: { 'access-control-allow-origin': '*' } })
  })
  return sent
}
const button = (page, label) => page.getByRole('button', { name: labels[label], exact: true })

async function openGame(page) {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await button(page, 'game button').click()
}
async function layIdeas(page, ideas) {
  for (const idea of ideas) {
    await page.getByLabel(labels['game question']).fill(idea)
    // A plank that is still falling keeps the next one waiting, so try until the field is empty.
    await expect(async () => {
      await button(page, 'lay idea').click()
      await expect(page.getByLabel(labels['game question'])).toHaveValue('', { timeout: 200 })
    }).toPass()
  }
}

test('three ideas build the bridge and reach us', async ({ page }, testInfo) => {
  const sent = await fakeFirestore(page, [500, 200])
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const hall = await page.locator('.hall').boundingBox()
  await button(page, 'game button').click()
  if (testInfo.project.name === 'laptop') {
    const stage = await page.locator('.stage').boundingBox()
    expect(stage, 'the game takes the place of the hall').toEqual(hall)
  }
  await page.screenshot({ path: testInfo.outputPath('game.png') })

  await button(page, 'lay idea').click()
  await expect(page.locator('.laid'), 'an empty idea lays no plank').toHaveText('0 / 3')
  await layIdeas(page, IDEAS.slice(0, 1))
  await expect(page.locator('.bubble')).toHaveText(IDEAS[0])
  await page.screenshot({ path: testInfo.outputPath('one-idea.png') })
  await layIdeas(page, IDEAS.slice(1))

  await button(page, 'send ideas').click()
  await expect(page.locator('main').getByRole('status')).toContainText(labels['ideas failed'])
  await page.screenshot({ path: testInfo.outputPath('failed.png') })
  await button(page, 'send ideas').click()
  await expect(page.locator('main').getByRole('status')).toHaveText(labels['ideas sent'])
  await page.waitForTimeout(5000) // the audience walks over
  await page.screenshot({ path: testInfo.outputPath('sent.png') })

  expect(sent).toHaveLength(2)
  expect(sent[1].update.name, 'a second try is the same entry').toBe(sent[0].update.name)
  expect(sent[1].update.fields.ideas.arrayValue.values.map((v) => v.stringValue)).toEqual(IDEAS)
  await button(page, 'build again').click()
  await expect(page.locator('.laid')).toHaveText('0 / 3')
})

test('closing the game goes back to the film and keeps the ideas', async ({ page }, testInfo) => {
  await openGame(page)
  await layIdeas(page, IDEAS.slice(0, 1))
  await page.getByLabel(labels['game question']).press('ArrowRight') // moves the cursor, not the film
  await page.keyboard.press('Escape')
  await expect(button(page, 'game button')).toBeFocused()
  await expect(page.locator('.screen')).toContainText(chapters[0].title)
  for (let i = 1; i < chapters.length; i++) await button(page, 'next').click()
  await expect(page.getByRole('link', { name: labels['write button'] })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('last-chapter.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'page scrolls sideways').toBeLessThanOrEqual(0)
  await button(page, 'game button').click()
  await expect(page.locator('.laid')).toHaveText('1 / 3')
})

test('a phone held upright is asked to turn, and turned the whole game fits', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone')
  await openGame(page)
  await expect(page.getByText(labels['turn phone'])).toBeVisible()
  await page.setViewportSize({ width: 760, height: 340 })
  await expect(page.getByText(labels['turn phone'])).toBeHidden()
  for (const part of ['.stage', 'main .card']) {
    const box = await page.locator(part).boundingBox()
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(340)
  }
  await page.screenshot({ path: testInfo.outputPath('sideways.png') })
})
