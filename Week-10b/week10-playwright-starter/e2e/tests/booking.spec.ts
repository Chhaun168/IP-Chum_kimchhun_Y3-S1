import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

test.use({ storageState: STATE.student });

test('D1: a student books seats and sees them in My bookings', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 5 });

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('2');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page).toHaveURL(/\/my-bookings$/);
  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toContainText('2 seats');
});

test('D2: cancelling a booking asks first, then gives the seats back', async ({
  page,
  createEvent,
  organiserApi,
}) => {
  const event = await createEvent({ capacity: 5 });

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('3');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect(page).toHaveURL(/\/my-bookings$/);

  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toBeVisible();

  let dialogMessage = '';
  page.once('dialog', async (dialog) => {
    dialogMessage = dialog.message();
    await dialog.accept();
  });

  await row.getByRole('button', { name: 'Cancel' }).click();
  await expect(row).toBeHidden();
  expect(dialogMessage.length).toBeGreaterThan(0);

  const res = await organiserApi.get(`/events/${event.id}`);
  expect(res.ok()).toBeTruthy();
  const updated = await res.json();
  expect(updated.booked).toBe(0);
});

test('D3: asking for more seats than are left shows an error and books nothing', async ({
  page,
  createEvent,
}) => {
  const event = await createEvent({ capacity: 3 });

  const bookingPosts: string[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes(`/events/${event.id}/bookings`)) {
      bookingPosts.push(req.url());
    }
  });

  await page.goto(`/events/${event.id}`);
  const initialUrl = page.url();

  await page.getByLabel('Seats').fill('4');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByText('You can book at most 3 seats.')).toBeVisible();
  expect(page.url()).toBe(initialUrl);
  expect(bookingPosts).toEqual([]);
});

test('D4: booking the same event twice is refused', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 5 });

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect(page).toHaveURL(/\/my-bookings$/);

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByRole('alert')).toHaveText('You already booked this event');
});