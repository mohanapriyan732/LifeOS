import { expect, test } from '@playwright/test';

test.describe('dashboard and navigation', () => {
  test('loads real dashboard sections from the local API', async ({ page }) => {
    await page.goto('/');

    // Assert structure rather than personal values: this suite runs against the
    // live local database, whose name, currency and time zone are user-owned.
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Good');
    await expect(page.getByRole('heading', { name: "Today's tasks" })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Next seven days' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent notes' })).toBeVisible();
    await expect(page.getByText('Everything stored locally.')).toBeVisible();
    await expect(page.getByText('Could not load your dashboard')).toHaveCount(0);
  });

  test('navigates to settings and shows saved preferences', async ({ page }) => {
    await page.goto('/settings');

    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();

    const displayName = page.locator('#displayName');
    await expect(displayName).toBeVisible();
    expect((await displayName.inputValue()).trim().length).toBeGreaterThan(0);
    await expect(page.locator('#currency')).toHaveValue(/^[A-Z]{3}$/);
    await expect(page.getByText('Connected', { exact: true })).toBeVisible();
  });

  test('shows a friendly page for unknown routes', async ({ page }) => {
    await page.goto('/not-a-real-page');

    await expect(
      page.getByRole('heading', { name: 'This page does not exist' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Return to dashboard' })).toBeVisible();
  });
});

const MODULE_PAGES = [
  ['/tasks', 'Tasks'],
  ['/projects', 'Projects'],
  ['/goals', 'Goals'],
  ['/study', 'Study'],
  ['/finance', 'Finance'],
  ['/habits', 'Habits'],
  ['/calendar', 'Calendar'],
  ['/notes', 'Notes'],
];

for (const [path, heading] of MODULE_PAGES) {
  test(`${heading} module loads without an API error`, async ({ page }) => {
    await page.goto(path);

    await expect(
      page.getByRole('heading', { level: 1, name: heading, exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/Could not load/)).toHaveCount(0);
    await expect(page.getByText(/could not connect to your local workspace/i)).toHaveCount(0);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
}

test.describe('responsive navigation', () => {
  test('uses the sidebar on desktop', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Desktop-only assertion.');
    await page.goto('/');

    await expect(page.locator('aside')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open navigation' })).toBeHidden();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });

  test('opens and closes the mobile drawer with the keyboard', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile-only assertion.');
    await page.goto('/');

    await expect(page.locator('aside')).toBeHidden();
    await page.getByRole('button', { name: 'Open navigation' }).click();

    const drawer = page.getByRole('dialog', { name: 'Navigation menu' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Settings' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});

test('shows daily inspiration and keeps quote previews temporary', async ({ page }) => {
  await page.goto('/');

  const inspiration = page.getByRole('region', { name: 'Daily inspiration' });
  const quote = inspiration.getByTestId('daily-quote-text');
  await expect(inspiration).toBeVisible();
  await expect(quote).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Global search' })).toHaveCount(0);

  const dailyQuote = await quote.textContent();
  await inspiration.getByRole('button', { name: 'Show another quote' }).click();
  await expect(quote).not.toHaveText(dailyQuote);

  await page.reload();
  await expect(
    page.getByRole('region', { name: 'Daily inspiration' }).getByTestId('daily-quote-text'),
  ).toHaveText(dailyQuote);

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);
});
