import { expect, test } from '@playwright/test'

test('the footer shows the year of the visit, not of the build', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-01T12:00:00'))
  await page.goto('/')
  await expect(page.locator('footer.legal')).toContainText('2027')
})
