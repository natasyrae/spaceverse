import { test, expect } from '@playwright/test';

test('member can sign in, inspect a room, create and cancel a persisted booking', async ({ page }) => {
  const start = new Date('2099-05-01T09:00:00');
  start.setMinutes(start.getMinutes() + (Date.now() % 1000));
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const localInput = (date: Date) => date.toISOString().slice(0, 16);
  await page.goto('/login');
  await page.getByLabel('Email').fill('demo@spaceverse.local');
  await page.getByLabel('Password').fill('password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await page.getByRole('button', { name: /The Forum/ }).click();
  await expect(page.getByRole('heading', { name: 'The Forum' })).toBeVisible();
  await expect(page.getByText('Drag to rotate')).toBeVisible();
  await page.getByLabel('Purpose').fill('Playwright booking verification');
  await page.getByLabel('Starts').fill(localInput(start));
  await page.getByLabel('Ends').fill(localInput(end));
  await page.getByLabel('Attendees').fill('2');
  await page.getByRole('button', { name: 'Confirm real booking' }).click();
  await expect(page.getByText('Booking confirmed and saved to PostgreSQL.')).toBeVisible();
  await expect(page.getByText('Playwright booking verification')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('Booking cancelled.')).toBeVisible();
});
