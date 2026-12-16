import { test, expect } from '@playwright/test';
import { STATE } from '../test-env';

test('D5: an organiser creates an event and a student books it', async ({ browser }) => {
  const organiserContext = await browser.newContext({ storageState: STATE.organiser });
  const studentContext = await browser.newContext({ storageState: STATE.student });

  try {
    const organiser = await organiserContext.newPage();
    const student = await studentContext.newPage();

    const title = `E2E Organiser Event ${Date.now()}`;
    const startsAt = `${new Date().getFullYear() + 1}-03-15T18:00`;

    await organiser.goto('/events/new');
    await organiser.getByLabel('Title').fill(title);
    await organiser.getByLabel(/category/i).selectOption('workshop');
    await organiser.getByLabel(/starts at/i).fill(startsAt);
    await organiser.getByLabel('Location').fill('Main Hall');
    await organiser.getByLabel('Capacity').fill('2');
    await organiser.getByLabel('Description').fill('Booked by student in D5.');
    await organiser.getByRole('button', { name: 'Create event' }).click();

    await expect(organiser).toHaveURL(/\/events\/\d+$/);
    const eventUrl = organiser.url();

    await student.goto('/');
    await student.getByRole('link', { name: title }).click();
    await student.getByLabel('Seats').fill('2');
    await student.getByRole('button', { name: 'Book' }).click();
    await expect(student).toHaveURL(/\/my-bookings$/);

    await organiser.goto(eventUrl);
    await organiser.reload();
    await expect(organiser.getByText('This event is full.')).toBeVisible();
  } finally {
    await organiserContext.close();
    await studentContext.close();
  }
});