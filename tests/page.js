import { expect, test as base } from '@playwright/test'

export { expect }

// Every page asks Firestore who sits in the hall. Here the hall has no visitors, unless a test puts some there.
export const test = base.extend({
  page: async ({ page }, use) => {
    await seatGuests(page, [])
    await use(page)
  },
})

// Answers in place of Firebase and keeps what was sent.
export async function fakeFirebase(page, { firestore = [200], storage = [200] } = {}) {
  const sent = { entries: [], files: [] }
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  await page.route(/documents:commit/, async (route) => {
    sent.entries.push(route.request().postDataJSON().writes[0].update)
    await route.fulfill({ status: firestore.shift(), json: {}, headers })
  })
  await page.route('https://firebasestorage.googleapis.com/**', async (route) => {
    const request = route.request()
    sent.files.push({ path: new URL(request.url()).searchParams.get('name'), type: request.headers()['content-type'] })
    await route.fulfill({ status: storage.shift(), json: {}, headers })
  })
  return sent
}

export async function seatGuests(page, guests) {
  const rows = guests.map(({ blob, palette, seat, line }) => ({
    document: {
      fields: {
        blob: { stringValue: blob }, palette: { stringValue: palette }, seat: { integerValue: String(seat) },
        ...(line && { line: { stringValue: line } }),
      },
    },
  }))
  await page.route(/documents:runQuery/, (route) => route.fulfill({
    json: rows.length ? rows : [{ readTime: '2026-01-01T00:00:00Z' }], headers: { 'access-control-allow-origin': '*' },
  }))
}
