import { expect, test as base } from '@playwright/test'

export { expect }

// Every page asks Firestore who sits in the hall. Here the hall has no visitors, unless a test puts some there.
export const test = base.extend({
  page: async ({ page }, use) => {
    await seatGuests(page, [])
    await use(page)
  },
})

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
