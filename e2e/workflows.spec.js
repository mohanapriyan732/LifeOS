import { expect, test } from '@playwright/test';

// These tests write to the real local database, so they run one at a time.
// SQLite allows one writer; parallel writes make every request wait for a lock.
// The suite creates uniquely named records and deletes them before finishing.
// The mobile project ignores this file: Edge's mobile emulation on Windows
// reports a layout viewport taller than the visual viewport, so bottom-of-page
// clicks land on the wrong element. Layout checks still run on mobile in
// smoke.spec.js.
test.describe.configure({ mode: 'serial' });

test.describe('task workflow', () => {
  test('creates, completes and deletes a task through the UI', async ({ page }) => {
    const title = `E2E verification task ${Date.now()}`;

    await page.goto('/tasks');
    await page.getByRole('button', { name: 'New task' }).first().click();

    const formDialog = page.getByRole('dialog');
    await expect(formDialog.getByRole('heading', { name: 'New task' })).toBeVisible();
    await formDialog.getByLabel('Title').fill(title);
    await formDialog.getByRole('button', { name: 'Create task' }).click();

    await expect(page.getByText('Task created.')).toBeVisible();
    await expect(page.getByText(title)).toBeVisible();

    await page.getByRole('textbox', { name: 'Search tasks' }).fill(title);
    await expect(page.getByText(title)).toBeVisible();

    await page.getByRole('checkbox', { name: `Complete "${title}"` }).click();
    await expect(
      page.getByRole('checkbox', { name: `Mark "${title}" as not completed` }),
    ).toBeChecked();

    await page.getByRole('button', { name: `Delete ${title}` }).click();
    const confirmDialog = page.getByRole('dialog');
    await expect(confirmDialog.getByRole('heading', { name: 'Delete this task?' })).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('Task deleted.')).toBeVisible();
    await expect(page.getByText(title)).toHaveCount(0);
  });
});

test.describe('notes workflow', () => {
  test('creates, pins and deletes a note through the UI', async ({ page }) => {
    const title = `E2E verification note ${Date.now()}`;

    await page.goto('/notes');
    await page.getByRole('button', { name: 'New note' }).first().click();

    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Content').fill('Written by the Playwright verification run.');
    await page.getByRole('button', { name: 'Save note' }).click();

    await expect(page.getByText('Note created.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pin note' })).toBeVisible();

    await page.getByRole('button', { name: 'Pin note' }).click();
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(page.getByText('Note saved.')).toBeVisible();

    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    const confirmDialog = page.getByRole('dialog');
    await expect(confirmDialog.getByRole('heading', { name: 'Delete this note?' })).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('Note deleted.')).toBeVisible();
    await expect(page.getByText(title)).toHaveCount(0);
  });
});

test.describe('habits workflow', () => {
  test('creates a habit, marks today and deletes it', async ({ page }) => {
    const name = `E2E verification habit ${Date.now()}`;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    await page.goto('/habits');
    await page.getByRole('button', { name: 'New habit' }).first().click();

    const formDialog = page.getByRole('dialog');
    await expect(formDialog.getByRole('heading', { name: 'New habit' })).toBeVisible();
    await formDialog.getByLabel('Habit').fill(name);
    await formDialog.getByRole('button', { name: 'Create habit' }).click();

    await expect(page.getByText('Habit created.')).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toBeVisible();

    await page
      .getByRole('button', { name: new RegExp(`^Mark ${escaped} on `) })
      .last()
      .click();
    await expect(
      page.getByRole('button', { name: new RegExp(`^Unmark ${escaped} on `) }),
    ).toBeVisible();

    await page.getByRole('button', { name: `Delete ${name}` }).click();
    const confirmDialog = page.getByRole('dialog');
    await expect(confirmDialog.getByRole('heading', { name: 'Delete this habit?' })).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('Habit deleted.')).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);
  });
});
