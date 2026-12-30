import { readFileSync } from 'node:fs'
import { expect, fakeFirebase, test } from './page.js'
import { parseInvitation } from '../src/parseInvitation.js'

const { labels, chapters } = parseInvitation(readFileSync(new URL('../content/invitation.md', import.meta.url), 'utf8'))
const WHY = 'I spent every spring at a film festival and never knew where to put what I felt.'

const field = (page, label) => page.getByLabel(labels[label], { exact: true })
const send = (page) => page.getByRole('button', { name: labels['form send'], exact: true }).click()
const news = (page) => page.locator('#why-enki').getByRole('status')

test('the button at the end of the film leads to the form', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.locator('.screen')).toContainText(chapters[0].title)
  for (let i = 1; i < chapters.length; i++) await page.getByRole('button', { name: labels.next, exact: true }).click()
  await page.getByRole('link', { name: labels['write button'] }).click()
  await expect(page.getByRole('heading', { name: labels['form title'] })).toBeInViewport()
  await page.screenshot({ path: testInfo.outputPath('form.png') })
  const screen = await page.locator('.count').textContent()
  await field(page, 'form name').press('ArrowLeft') // moves the cursor, not the film
  await expect(page.locator('.count')).toHaveText(screen)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'page scrolls sideways').toBeLessThanOrEqual(0)
})

test('the answers and the file reach us, also on a second try', async ({ page }, testInfo) => {
  const sent = await fakeFirebase(page, { firestore: [500, 200] })
  await page.goto('/')
  await field(page, 'form why').fill(WHY)
  await field(page, 'form link').fill('github.com/someone')
  await field(page, 'form name').fill('Deniz')
  await field(page, 'form email').fill('deniz@example.com')
  // Windows calls a zip application/x-zip-compressed.
  await field(page, 'form file').setInputFiles({ name: 'my work.zip', mimeType: 'application/x-zip-compressed', buffer: Buffer.from('zip') })
  await expect(page.locator('.attach')).toHaveText('my work.zip')
  await send(page)
  await expect(news(page)).toHaveText(labels['form failed'])
  await page.locator('#why-enki button').scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('failed.png') })
  await send(page)
  await expect(news(page)).toHaveText(labels['form sent'])
  await expect(field(page, 'form why')).toBeHidden()
  await page.waitForTimeout(4000) // the blob has landed and cheered
  await page.screenshot({ path: testInfo.outputPath('sent.png') })

  expect(sent.files, 'the file is uploaded once').toEqual([{ path: expect.stringMatching(/^applications\/[0-9a-f]{20}\/my work\.zip$/), type: 'application/zip' }])
  expect(sent.entries).toHaveLength(2)
  expect(sent.entries[1].name, 'a second try is the same entry').toBe(sent.entries[0].name)
  expect(sent.entries[1].name).toContain('/applications/')
  expect(sent.entries[1].fields).toEqual({
    why: { stringValue: WHY },
    link: { stringValue: 'github.com/someone' },
    name: { stringValue: 'Deniz' },
    email: { stringValue: 'deniz@example.com' },
    file: { stringValue: sent.files[0].path },
    trail: expect.anything(),
  })
})

test('only the paragraph and the email are needed', async ({ page }) => {
  const sent = await fakeFirebase(page)
  await page.goto('/')
  await field(page, 'form email').fill('deniz@example.com')
  await field(page, 'form why').fill('   ')
  await send(page)
  await expect(field(page, 'form why')).toHaveValue('')
  await field(page, 'form why').fill(WHY)
  await field(page, 'form email').fill('')
  await send(page)
  expect(sent.entries, 'nothing goes out while one is missing').toEqual([])
  await field(page, 'form email').fill('deniz@example.com')
  await send(page)
  await expect(news(page)).toHaveText(labels['form sent'])
  expect(sent.files).toEqual([])
  expect(sent.entries[0].fields).toEqual({ why: { stringValue: WHY }, email: { stringValue: 'deniz@example.com' }, trail: expect.anything() })
})

test('a wrong or too big file is turned away', async ({ page }) => {
  await page.goto('/')
  for (const file of [
    { name: 'film.mp4', mimeType: 'video/mp4', buffer: Buffer.from('film') },
    { name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
  ]) {
    await field(page, 'form file').setInputFiles(file)
    await expect(page.locator('#why-enki').getByRole('alert')).toHaveText(labels['form file problem'])
    await expect(field(page, 'form file')).toHaveValue('')
  }
  await field(page, 'form file').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') })
  await expect(page.locator('#why-enki').getByRole('alert')).toHaveText('')
})

test('whoever took a seat is thanked by their own blob, everybody else by one of ours', async ({ page }) => {
  await fakeFirebase(page, { firestore: [200, 200, 200] })
  const pixels = (c) => [...c.getContext('2d').getImageData(0, 0, 16, 16).data].join()
  const thanks = async () => {
    await field(page, 'form why').fill(WHY)
    await field(page, 'form email').fill('deniz@example.com')
    await send(page)
    await expect(news(page)).toHaveText(labels['form sent'])
    return news(page).locator('canvas').evaluate(pixels)
  }
  await page.goto('/')
  await page.getByRole('button', { name: labels['seat button'], exact: true }).click()
  const popup = page.getByRole('dialog')
  const mine = await popup.getByRole('application').evaluate(pixels)
  await popup.getByRole('button', { name: labels['seat button'] }).click()
  await expect(popup).toBeHidden()
  expect(await thanks()).toBe(mine)

  await page.reload()
  const ours = await thanks()
  expect(ours).toMatch(/[1-9]/)
  expect(ours).not.toBe(mine)
})
