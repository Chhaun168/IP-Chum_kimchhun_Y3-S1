import { test, expect } from '@playwright/test';

test.describe('browsing events logged out', () => {
  test('B1: the category filter shows only sport events', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Category').selectOption('sport');
    await expect(page.getByRole('link', { name: 'Football Friday' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Welcome Party' })).toBeHidden();
  });

  test('B2: a search with no match says so', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('searchbox', { name: 'Search' }).fill('zzzz-no-such-event-999');
    await expect(page.getByText('No events match your search.')).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
  });

  test('B3: a full event cannot be booked', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Football Friday' }).click();
    await expect(page.getByText('This event is full.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log in to book' })).toBeHidden();
  });

  test('B4: unknown pages and unknown events show a message', async ({ page }) => {
    await page.goto('/does-not-exist');
    await expect(page.getByText('Page not found')).toBeVisible();

    await page.goto('/events/99999');
    await expect(page.getByText('Event 99999 not found')).toBeVisible();
  });
});